"""One shared copy of the pictures made on demand, in a Google Cloud Storage bucket, so the home computer and the online backend
never pay twice for the same picture. Off unless LUMINA_PICTURES_BUCKET is set. The folder on disk stays the working copy: when
the bucket cannot be reached, lessons go on with what the folder has and the next sync catches up.

  files/<hash>.webp    a picture. Its entry for `index.json` is in the file's own metadata, so one listing is the whole catalog
                       and two computers never write the same list.
  scenes/<key>.jpg     a picture drawn for a lesson (my-tutoring-app service/pictures/drawPicture.ts). The key is a hash of what was
                       asked for, so the same request gets the same picture. What was asked is not written down.
  orders/<day>/<id>    one per order: what it cost and which words were refused, so the daily limit holds for all computers together.

To take a picture away everywhere, mark it and do not delete it, because a computer that still has it would put it back:
  gcloud storage objects update gs://BUCKET/files/HASH.webp --update-custom-metadata=removed=yes
The same works for scenes/KEY.jpg. The next lesson that asks for a removed scene has a new one drawn.
"""
import asyncio
import json
import logging
import os
import re
import threading
import time
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, Optional, Sequence

from .picture_library import PictureLibrary, index_lock, picture_library, read_index, write_whole

logger = logging.getLogger(__name__)

FILE_NAME = re.compile(r"[0-9a-f]{16}\.(?:webp|svg)")
SCENE_KEY = re.compile(r"[0-9a-f]{64}")
SYNC_EVERY, SECONDS = 600, 15
# A child waits for a scene, so a slow bucket is given up on sooner.
SCENE_SECONDS = 5
REMEMBER_DAYS = 7
# On Cloud Run: the disk starts empty and is really memory, and the CPU is taken away once a request has been answered.
HOSTED = bool(os.environ.get("K_SERVICE"))


def main_file(p: Dict[str, Any]) -> str:
    """The file that carries the entry."""
    return next(iter(p["forms"].values()))["file"]


class PictureCloud:
    def __init__(self, library: PictureLibrary = picture_library, bucket: Any = None):
        self.library, self._bucket = library, bucket
        self._tried = float("-inf")
        self._syncing = threading.Lock()
        self._spent: Dict[str, float] = {}
        # Hosted, a file is fetched when a page asks for it.
        self.fetch_all = not HOSTED

    def bucket(self) -> Any:
        """The bucket, or None when none is set."""
        if self._bucket is None:
            from ..core.config import settings
            if not settings.LUMINA_PICTURES_BUCKET:
                return None
            from google.cloud import storage
            from google.oauth2 import service_account
            key = settings.firebase_admin_credentials_full_path
            who = service_account.Credentials.from_service_account_file(key) if os.path.exists(key) else None
            self._bucket = storage.Client(project=settings.GCP_PROJECT_ID, credentials=who).bucket(settings.LUMINA_PICTURES_BUCKET)
        return self._bucket

    async def refresh(self) -> None:
        """Syncs when it is some time since the last try: beside the request, or hosted, within it."""
        if time.monotonic() - self._tried > SYNC_EVERY:
            self._tried = time.monotonic()
            if HOSTED:
                await asyncio.to_thread(self.sync)
            else:
                threading.Thread(target=self.sync, name="picture-sync", daemon=True).start()

    def sync(self) -> bool:
        """Brings in what other computers made and sends what this one made. False when there is no bucket or it cannot be reached."""
        with self._syncing:
            self._tried = time.monotonic()
            try:
                bucket = self.bucket()
                if bucket is None:
                    return False
                there = {b.name.split("/", 1)[1]: b.metadata or {} for b in bucket.list_blobs(prefix="files/", timeout=SECONDS, retry=None)}
                self._bring_in(there)
                self._send(bucket, there)
                if not HOSTED:
                    self._sync_scenes(bucket)
                self._read_orders(bucket)
                return True
            except Exception as e:  # sign-in, network and permission errors come from four libraries; none may stop a lesson
                logger.warning("[pictures] bucket not in step: %s: %s", type(e).__name__, str(e)[:300])
                return False

    def _bring_in(self, there: Dict[str, Dict[str, str]]) -> None:
        removed = {name for name, about in there.items() if about.get("removed")}
        here = self.library.file_names()
        new = [json.loads(about["picture"]) for name, about in there.items() if "picture" in about and name not in here | removed]
        if self.fetch_all:
            with ThreadPoolExecutor(8) as pool:
                got = dict(zip((names := [f["file"] for p in new for f in p["forms"].values()]), pool.map(self.fetch, names)))
            new = [p for p in new if all(got[f["file"]] for f in p["forms"].values())]
        with index_lock:
            index = read_index(self.library.made)
            kept = [p for p in index["pictures"] if main_file(p) not in removed]
            if not new and len(kept) == len(index["pictures"]):
                return
            have = {main_file(p) for p in kept}
            taken = {p["id"] for folder in self.library.folders if folder != self.library.made for p in read_index(folder)["pictures"]} | {p["id"] for p in kept}
            for p in new:
                if main_file(p) in have:
                    continue
                # Two computers may both have made a "goat-1".
                base = re.sub(r"-\d+$", "", p["id"])
                p["id"] = next(i for i in (p["id"], *(f"{base}-{n}" for n in range(1, 10_000))) if i not in taken)
                taken.add(p["id"])
                kept.append(p)
            write_whole(self.library.made / "index.json", {**index, "pictures": sorted(kept, key=lambda p: p["id"])})

    def _send(self, bucket: Any, there: Dict[str, Dict[str, str]]) -> None:
        for p in read_index(self.library.made)["pictures"]:
            if main_file(p) in there:
                continue
            # The one with the entry goes last, so a picture is never listed before all of it is there.
            for f in reversed(list(p["forms"].values())):
                blob = bucket.blob(f"files/{f['file']}")
                blob.cache_control = "private, max-age=31536000, immutable"
                if f["file"] == main_file(p):
                    blob.metadata = {"picture": json.dumps(p)}
                blob.upload_from_filename(str(self.library.made / f["file"]), content_type="image/svg+xml" if f["file"].endswith(".svg") else "image/webp", timeout=60)

    def fetch(self, name: str) -> Optional[Path]:
        """The file from the bucket, kept on disk. Only names shaped like ours are asked for."""
        path = self.library.made / name
        if not FILE_NAME.fullmatch(name):
            return None
        if path.exists():
            return path
        try:
            bucket = self.bucket()
            if bucket is None:
                return None
            data = bucket.blob(f"files/{name}").download_as_bytes(timeout=SECONDS)
            path.parent.mkdir(parents=True, exist_ok=True)
            beside = path.with_suffix(f".{uuid.uuid4().hex}.tmp")
            beside.write_bytes(data)
            beside.replace(path)
            return path
        except Exception as e:
            logger.warning("[pictures] could not fetch %s: %s", name, type(e).__name__)
            return None

    # ── Pictures drawn for a lesson ──

    @property
    def _scenes(self) -> Path:
        return self.library.made / "scenes"

    def scene(self, key: str) -> Optional[bytes]:
        """The picture drawn for this request before, on this computer or another."""
        if not SCENE_KEY.fullmatch(key):
            return None
        path = self._scenes / f"{key}.jpg"
        if path.exists():
            return path.read_bytes()
        try:
            bucket = self.bucket()
            blob = bucket and bucket.get_blob(f"scenes/{key}.jpg", timeout=SCENE_SECONDS, retry=None)
            if not blob or (blob.metadata or {}).get("removed"):
                return None
            data = blob.download_as_bytes(timeout=SCENE_SECONDS, retry=None)
        except Exception as e:
            logger.warning("[pictures] could not look for a scene: %s", type(e).__name__)
            return None
        self._scene_to_disk(key, data)
        return data

    def keep_scene(self, key: str, data: bytes) -> bool:
        """Kept on this computer, and in the bucket when there is one. What the bucket misses now, the next sync sends."""
        if not SCENE_KEY.fullmatch(key):
            return False
        kept = self._scene_to_disk(key, data)
        try:
            bucket = self.bucket()
            if bucket is not None:
                self._send_scene(bucket, key, data)
                kept = True
        except Exception as e:
            logger.warning("[pictures] a scene did not reach the bucket: %s", type(e).__name__)
        return kept

    def _scene_to_disk(self, key: str, data: bytes) -> bool:
        if HOSTED:  # its disk is its memory
            return False
        try:
            self._scenes.mkdir(parents=True, exist_ok=True)
            beside = self._scenes / f"{key}.{uuid.uuid4().hex}.tmp"
            beside.write_bytes(data)
            beside.replace(self._scenes / f"{key}.jpg")
            return True
        except OSError as e:
            logger.warning("[pictures] could not keep a scene on disk: %s", type(e).__name__)
            return False

    def _send_scene(self, bucket: Any, key: str, data: bytes) -> None:
        blob = bucket.blob(f"scenes/{key}.jpg")
        blob.cache_control = "private, max-age=31536000, immutable"
        blob.upload_from_string(data, content_type="image/jpeg", timeout=SCENE_SECONDS)

    def _sync_scenes(self, bucket: Any) -> None:
        """Sends the scenes the bucket missed and drops the removed ones. Others' scenes come one at a time, when asked for."""
        here = {p.stem: p for p in self._scenes.glob("*.jpg")}
        if not here:
            return
        there = {b.name.split("/", 1)[1][:-4]: b.metadata or {} for b in bucket.list_blobs(prefix="scenes/", timeout=SECONDS, retry=None)}
        for key, path in here.items():
            if there.get(key, {}).get("removed"):
                path.unlink(missing_ok=True)
            elif key not in there:
                self._send_scene(bucket, key, path.read_bytes())

    # ── The daily limit and the refused words, shared ──

    def spent(self, day: str) -> float:
        return self._spent.get(day, 0.0)

    def note_order(self, day: str, usd: float, refused: Sequence[str]) -> None:
        if not usd and not refused:
            return
        try:
            bucket = self.bucket()
            if bucket is not None:
                blob = bucket.blob(f"orders/{day}/{uuid.uuid4().hex}")
                blob.metadata = {"usd": f"{usd:.4f}", "refused": json.dumps(list(refused))}
                blob.upload_from_string("", timeout=SECONDS)
                self._spent[day] = self.spent(day) + usd
        except Exception as e:
            logger.warning("[pictures] could not note an order: %s", type(e).__name__)

    def _read_orders(self, bucket: Any) -> None:
        since = (datetime.now(timezone.utc).date() - timedelta(days=REMEMBER_DAYS)).isoformat()
        spent: Dict[str, float] = {}
        refused: Dict[str, str] = {}
        for b in bucket.list_blobs(prefix="orders/", start_offset=f"orders/{since}", timeout=SECONDS, retry=None):
            day, about = b.name.split("/")[1], b.metadata or {}
            spent[day] = spent.get(day, 0.0) + float(about.get("usd", 0))
            refused.update({word: day for word in json.loads(about.get("refused", "[]"))})  # listed oldest first
        self._spent = spent
        known = self.library.state().get("refused", {})
        if any(known.get(w, "") < day for w, day in refused.items()):
            self.library.remember(lambda s: s.setdefault("refused", {}).update({w: d for w, d in refused.items() if s["refused"].get(w, "") < d}))


picture_cloud = PictureCloud()
