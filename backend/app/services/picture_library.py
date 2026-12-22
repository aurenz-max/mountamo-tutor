"""Lumina's stored pictures: one checked picture per thing, kept once and reused by every activity.
A picture has up to two forms: `photo` (a scene that fills its frame) and `cutout` (the thing alone, to count, drag or set on a canvas).

A picture is found by the word it shows, and by emoji where a word means two things ("bat"). Only an exact word or a listed
other name finds one: a near match would put a wrong picture in front of a child who is being asked what it shows. A word
with no picture gives None and the activity keeps its emoji, so nothing here ever makes a child wait.

`assets/pictures/index.json` lists the pictures and `scripts/make_pictures.py` is the only writer. File names carry a hash
of the file, so a browser may keep one forever and a redrawn picture gets a new address. Design: docs/PICTURE_LIBRARY.md
"""
import json
import logging
import os
import re
import threading
from pathlib import Path
from typing import Any, Dict, List, Optional

logger = logging.getLogger(__name__)

LIBRARY_DIR = Path(__file__).resolve().parents[2] / "assets" / "pictures"
WANTED_FILE = Path(os.environ.get("LUMINA_LOG_DIR") or Path(__file__).resolve().parents[2] / "logs") / "pictures-wanted.json"
MAX_WANTED = 2000

# Lower case only: a word with a capital may be a name, and names are never written down here.
_COMMON_WORDS = re.compile(r"[a-z][a-z'-]*(?: [a-z'-]+){0,3}")
_ARTICLE = re.compile(r"^(?:a|an|the)\s+")


def plain_word(word: str) -> str:
    return _ARTICLE.sub("", " ".join(str(word).lower().split()))


def plain_emoji(emoji: Optional[str]) -> str:
    """Without the variation selector, which some keyboards add and some do not."""
    return (emoji or "").replace("\ufe0f", "").strip()


class PictureLibrary:
    def __init__(self, folder: Path = LIBRARY_DIR, wanted_file: Path = WANTED_FILE):
        self.folder, self.wanted_file = folder, wanted_file
        self._stamp: Optional[int] = None
        self._by_word: Dict[str, List[Dict[str, Any]]] = {}
        self._files: Dict[str, Dict[str, Any]] = {}
        self._lock = threading.Lock()

    def _load(self) -> None:
        """Reads the list again when it changed, so new pictures show without a restart."""
        index = self.folder / "index.json"
        stamp = index.stat().st_mtime_ns if index.exists() else None
        if stamp == self._stamp:
            return
        by_word: Dict[str, List[Dict[str, Any]]] = {}
        files: Dict[str, Dict[str, Any]] = {}
        for p in json.loads(index.read_text(encoding="utf-8"))["pictures"] if stamp else []:
            files.update({form["file"]: p for form in p["forms"].values()})
            for word in p["words"]:
                by_word.setdefault(plain_word(word), []).append(p)
        self._by_word, self._files, self._stamp = by_word, files, stamp

    def find(self, word: str, emoji: Optional[str] = None) -> Optional[Dict[str, Any]]:
        self._load()
        matches = self._by_word.get(plain_word(word), [])
        sign = plain_emoji(emoji)
        if len(matches) == 1 and not matches[0].get("two_meanings"):
            return matches[0]
        # Two things share the word, so the emoji has to say which. Without it there is no safe answer.
        return next((p for p in matches if sign and sign in map(plain_emoji, p.get("emoji", []))), None)

    def file(self, name: str) -> Optional[Path]:
        """Only files on the list are served, so a made-up name cannot reach another folder."""
        self._load()
        return self.folder / name if name in self._files else None

    def want(self, items: List[Dict[str, Optional[str]]]) -> None:
        """Counts words that had no picture, for the next batch. It holds words and emoji, and nothing about who asked."""
        words = [(i["word"], plain_emoji(i.get("emoji"))) for i in items if _COMMON_WORDS.fullmatch(i["word"] or "") and len(i["word"]) <= 40]
        if not words:
            return
        with self._lock:
            try:
                wanted = json.loads(self.wanted_file.read_text(encoding="utf-8")) if self.wanted_file.exists() else {}
                for word, emoji in words:
                    key = plain_word(word)
                    if key not in wanted and len(wanted) >= MAX_WANTED:
                        continue
                    row = wanted.setdefault(key, {"count": 0, "emoji": []})
                    row["count"] += 1
                    if emoji and emoji not in row["emoji"]:
                        row["emoji"] = (row["emoji"] + [emoji])[:4]
                self.wanted_file.parent.mkdir(parents=True, exist_ok=True)
                self.wanted_file.write_text(json.dumps(wanted, ensure_ascii=False, indent=1), encoding="utf-8")
            except (OSError, ValueError) as e:
                logger.warning("[pictures] could not note missing words: %s", e)


picture_library = PictureLibrary()
