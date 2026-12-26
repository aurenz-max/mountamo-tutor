"""The shared bucket: two computers end up with the same pictures, pay once, and carry on without it."""
import asyncio
import json
from types import SimpleNamespace

import pytest

from app.services.picture_cloud import PictureCloud
from app.services.picture_library import PictureLibrary, write_whole
from app.services.picture_maker import Workshop


class Bucket:
    """Enough of a storage bucket, in memory."""
    def __init__(self):
        self.stored, self.down = {}, False

    def _up(self):
        if self.down:
            raise ConnectionError("offline")

    def list_blobs(self, prefix, start_offset="", **_):
        self._up()
        return [SimpleNamespace(name=n, metadata=m) for n, (_, m) in sorted(self.stored.items()) if n.startswith(prefix) and n >= start_offset]

    def blob(self, name):
        blob = SimpleNamespace(metadata=None)

        def put(data):
            self._up()
            self.stored[name] = (data, blob.metadata)
        blob.upload_from_filename = lambda path, **_: put(open(path, "rb").read())
        blob.upload_from_string = lambda data, **_: put(data)
        blob.download_as_bytes = lambda **_: self._up() or self.stored[name][0]
        return blob

    def get_blob(self, name, **_):
        self._up()
        if name not in self.stored:
            return None
        data, about = self.stored[name]
        return SimpleNamespace(metadata=about, download_as_bytes=lambda **_: data)


def computer(tmp_path, name, bucket):
    library = PictureLibrary((tmp_path / name,), tmp_path / name)
    return SimpleNamespace(library=library, cloud=PictureCloud(library, bucket), folder=tmp_path / name)


def add(pc, id_, *files):
    pc.folder.mkdir(exist_ok=True)
    index = pc.folder / "index.json"
    pictures = json.loads(index.read_text(encoding="utf-8"))["pictures"] if index.exists() else []
    for f in files:
        (pc.folder / f).write_bytes(f.encode())
    word = id_.rsplit("-", 1)[0]
    write_whole(index, {"pictures": [*pictures, {"id": id_, "words": [word], "emoji": ["🐐"], "forms": {form: {"file": f, "width": 9, "height": 6} for form, f in zip(("photo", "cutout"), files)}}]})


A, B, C = (c * 16 + ".webp" for c in "abc")


@pytest.fixture
def pcs(tmp_path):
    bucket = Bucket()
    return bucket, computer(tmp_path, "home", bucket), computer(tmp_path, "online", bucket)


def test_both_end_up_with_both_pictures_even_when_the_ids_clash(pcs):
    bucket, home, online = pcs
    add(home, "goat-1", A, B)
    add(online, "goat-1", C)
    assert home.cloud.sync() and online.cloud.sync() and home.cloud.sync()
    for pc in (home, online):
        assert sorted(p["id"] for p in pc.library.all_of("goat", "🐐")) == ["goat-1", "goat-2"]
        assert all(pc.library.file(f).read_bytes() == f.encode() for f in (A, B, C))
    before = dict(bucket.stored)
    assert home.cloud.sync() and bucket.stored == before


def test_a_hosted_backend_lists_everything_and_fetches_a_file_when_asked(pcs):
    _, home, online = pcs
    add(home, "goat-1", A)
    home.cloud.sync()
    online.cloud.fetch_all = False
    online.cloud.sync()
    assert online.library.find("goat") and not (online.folder / A).exists()
    assert online.cloud.fetch(A).read_bytes() == A.encode()
    assert online.cloud.fetch("../index.json") is None and online.cloud.fetch(B) is None


def test_a_removed_picture_goes_everywhere_and_stays_gone(pcs):
    bucket, home, online = pcs
    add(home, "goat-1", A)
    home.cloud.sync(), online.cloud.sync()
    data, about = bucket.stored[f"files/{A}"]
    bucket.stored[f"files/{A}"] = (data, {**about, "removed": "yes"})
    for pc in (home, online, home):
        assert pc.cloud.sync() and pc.library.find("goat") is None


def test_the_limit_and_the_refusals_are_shared(pcs):
    _, home, online = pcs
    day = __import__("app.services.picture_maker", fromlist=["_today"])._today()
    home.cloud.note_order(day, 1.5, ["happy"])
    online.cloud.sync()
    shop = Workshop(online.library, online.cloud)
    shop._settings = lambda: ("key", 2.0)
    assert shop.left_today() == 0.5 and online.library.state()["refused"] == {"happy": day}


def test_what_another_computer_made_is_not_bought_again(pcs):
    _, home, online = pcs
    add(home, "goat-1", A)
    home.cloud.sync()
    shop = Workshop(online.library, online.cloud)
    shop._settings = lambda: ("key", 2.0)

    async def order():
        assert shop.order([{"word": "goat", "emoji": "🐐"}]) == ["goat"]
        await shop.wait(["goat"], 20)
    asyncio.run(order())  # would call OpenAI if it went on to make one
    assert online.library.find("goat") and shop.making == {} and "spent" in online.library.state()
    assert online.library.state()["spent"] == {day: 0.0 for day in online.library.state()["spent"]}


def test_without_the_bucket_the_folder_still_works(pcs):
    bucket, home, _ = pcs
    add(home, "goat-1", A)
    bucket.down = True
    assert home.cloud.sync() is False and home.library.find("goat")
    bucket.down = False
    assert home.cloud.sync() and f"files/{A}" in bucket.stored


# ── Pictures drawn for a lesson ──

KEY, JPEG = "a" * 64, b"\xff\xd8\xff scene"


def test_a_scene_is_kept_and_another_computer_gets_it(pcs):
    bucket, home, online = pcs
    assert home.cloud.scene(KEY) is None
    assert home.cloud.keep_scene(KEY, JPEG)
    assert f"scenes/{KEY}.jpg" in bucket.stored
    assert online.cloud.scene(KEY) == JPEG
    bucket.down = True
    assert online.cloud.scene(KEY) == JPEG
    assert home.cloud.scene("../index") is None and not home.cloud.keep_scene("../index", JPEG)


def test_a_scene_kept_while_the_bucket_was_away_is_sent_later(pcs):
    bucket, home, online = pcs
    bucket.down = True
    assert home.cloud.keep_scene(KEY, JPEG) and home.cloud.scene(KEY) == JPEG
    assert online.cloud.scene(KEY) is None
    bucket.down = False
    assert home.cloud.sync() and online.cloud.scene(KEY) == JPEG


def test_a_removed_scene_is_drawn_again(pcs):
    bucket, home, online = pcs
    home.cloud.keep_scene(KEY, JPEG)
    bucket.stored[f"scenes/{KEY}.jpg"] = (JPEG, {"removed": "yes"})
    assert home.cloud.sync() and home.cloud.scene(KEY) is None and online.cloud.scene(KEY) is None
    home.cloud.keep_scene(KEY, JPEG + b"2")
    assert online.cloud.scene(KEY) == JPEG + b"2"


def test_only_the_generation_server_may_ask_and_only_for_a_jpeg(pcs, monkeypatch):
    import base64, hashlib, hmac, time
    from fastapi import FastAPI
    from fastapi.testclient import TestClient
    from app.api.endpoints import pictures

    _, home, _ = pcs
    monkeypatch.setenv("LUMINA_GENERATION_SIGNING_KEY", "k" * 32)
    monkeypatch.setattr(pictures, "picture_cloud", home.cloud)
    app = FastAPI()
    app.include_router(pictures.router, prefix="/api/pictures")
    client = TestClient(app)

    def ask(path, value, key="k" * 32):
        path, body, now = f"/api/pictures/scene/{path}", json.dumps(value), str(int(time.time()))
        sign = hmac.new(key.encode(), f"{path}\n{now}\nBearer t\n{body}".encode(), hashlib.sha256).hexdigest()
        return client.post(path, content=body, headers={"Content-Type": "application/json", "Authorization": "Bearer t", "x-lumina-time": now, "x-lumina-signature": sign})

    jpeg = base64.b64encode(JPEG).decode()
    assert ask("find", {"key": KEY}).json() == {"jpeg": None}
    assert ask("keep", {"key": KEY, "jpeg": jpeg}, key="x" * 32).status_code == 403
    assert ask("keep", {"key": KEY, "jpeg": base64.b64encode(b"<svg>").decode()}).status_code == 422
    assert ask("keep", {"key": KEY, "jpeg": jpeg}).json() == {"kept": True}
    assert ask("find", {"key": KEY}).json() == {"jpeg": jpeg}
