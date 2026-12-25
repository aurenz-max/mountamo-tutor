"""Lumina's stored pictures: checked once, kept, and reused by every activity.
A picture has up to three forms: `photo` (a scene that fills its frame), `cutout` (the thing alone, to count, drag or set on a
canvas) and `drawing` (an SVG drawn by us).

A picture is found by the word it shows, and by emoji where a word means two things ("bat"). Only an exact word or a listed
other name finds one: a near match would put a wrong picture in front of a child who is being asked what it shows. One word may
have several pictures, and the one shown least comes first, so a week about excavators is not one excavator seen ten times.

It reads several folders, each with its own `index.json`: what ships with the app, and MADE_DIR, where pictures made on demand
are kept (`picture_maker.py`). MADE_DIR is outside the checkout, so the dev server and the Windows app on one computer share it.
File names carry a hash of the file, so a browser may keep one forever. Design: docs/PICTURE_LIBRARY.md
"""
import json
import logging
import os
import random
import re
import threading
from itertools import zip_longest
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, Sequence, Set

logger = logging.getLogger(__name__)

ASSETS = Path(__file__).resolve().parents[2] / "assets"
LIBRARY_DIR, DRAWN_DIR = ASSETS / "pictures", ASSETS / "pictures-drawn"
MADE_DIR = Path(os.environ.get("LUMINA_PICTURES_DIR") or Path.home() / ".lumina" / "pictures")

# Lower case only: a word with a capital may be a name, and names are never written down or sent out from here.
COMMON_WORDS = re.compile(r"[a-z][a-z'-]*(?: [a-z'-]+){0,3}")
_ARTICLE = re.compile(r"^(?:a|an|the)\s+")


def plain_word(word: str) -> str:
    return _ARTICLE.sub("", " ".join(str(word).lower().split()))


def plain_emoji(emoji: Optional[str]) -> str:
    """Without the variation selector, which some keyboards add and some do not."""
    return (emoji or "").replace("\ufe0f", "").strip()


def write_whole(path: Path, value: Any) -> None:
    """Written beside and moved into place, so a reader never sees half a file."""
    path.parent.mkdir(parents=True, exist_ok=True)
    beside = path.with_suffix(".tmp")
    beside.write_text(json.dumps(value, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    beside.replace(path)


def read_index(folder: Path) -> Dict[str, Any]:
    path = folder / "index.json"
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else {"pictures": []}


# Held while an index is read, changed and written, so two that change it together lose nothing.
index_lock = threading.Lock()


def called_by(picture: Dict[str, Any], word: str) -> bool:
    """Whether the thing is called by this word, going by the name the check gave it unprompted. A kind of the thing still
    counts ("Golden retriever" for dog). Another of its own names ("Drinking glass" for cup) or a longer word ("Popcorn" for
    pop) does not."""
    named = plain_word(picture.get("named", picture["words"][0]))
    if f" {word} " in f" {named} ":
        return True
    main, *others = map(plain_word, picture["words"])
    return (word == main and not any(f" {w} " in f" {named} " for w in others)
            and not any(w.startswith(word) for w in named.split()))


def is_drawn(p: Dict[str, Any]) -> bool:
    return "drawing" in p["forms"]


class PictureLibrary:
    def __init__(self, folders: Sequence[Path] = (LIBRARY_DIR, DRAWN_DIR, MADE_DIR), made: Path = MADE_DIR):
        self.folders, self.made, self.state_file = folders, made, made / "state.json"
        self._stamps: Optional[List[Optional[int]]] = None
        self._by_word: Dict[str, List[Dict[str, Any]]] = {}
        self._files: Dict[str, Path] = {}
        self._lock = threading.RLock()

    def _load(self) -> None:
        """Reads the lists again when one changed, so new pictures show without a restart."""
        with self._lock:
            indexes = [f / "index.json" for f in self.folders]
            stamps = [i.stat().st_mtime_ns if i.exists() else None for i in indexes]
            if stamps == self._stamps:
                return
            by_word: Dict[str, List[Dict[str, Any]]] = {}
            files: Dict[str, Path] = {}
            for index in (i for i, stamp in zip(indexes, stamps) if stamp):
                for p in json.loads(index.read_text(encoding="utf-8"))["pictures"]:
                    files.update({form["file"]: index.parent / form["file"] for form in p["forms"].values()})
                    if p.get("scene"):
                        continue  # made for an activity that names it, such as a child whose face is still blank
                    for word in {plain_word(w) for w in p["words"]}:
                        by_word.setdefault(word, []).append(p)
            self._by_word, self._files, self._stamps = by_word, files, stamps

    def all_of(self, word: str, emoji: Optional[str] = None, exact: bool = False, drawn: Optional[bool] = None) -> List[Dict[str, Any]]:
        """Every picture of the thing, the least shown first. `exact` is for a lesson on the
        sounds of this very word: only pictures a child would call by it, so "cup" is never a drinking glass. `drawn` keeps to
        drawings, or to photographs."""
        self._load()
        matches, sign = self._by_word.get(plain_word(word), []), plain_emoji(emoji)
        if any(p.get("two_meanings") for p in matches):
            # Two things share the word, so the emoji has to say which. Without it there is no safe answer.
            matches = [p for p in matches if sign and sign in map(plain_emoji, p.get("emoji", []))]
        if exact:
            matches = [p for p in matches if called_by(p, plain_word(word))]
        matches = [p for p in matches if drawn is None or is_drawn(p) == drawn]
        shown = self.state().get("shown", {}) if len(matches) > 1 else {}
        return sorted(matches, key=lambda p: shown.get(p["id"], 0))

    def everything(self) -> List[Dict[str, Any]]:
        self._load()
        return list({p["id"]: p for ps in self._by_word.values() for p in ps}.values())

    def find(self, word: str, emoji: Optional[str] = None, exact: bool = False, drawn: Optional[bool] = None) -> Optional[Dict[str, Any]]:
        return next(iter(self.all_of(word, emoji, exact, drawn)), None)

    def drawn_suits(self, asks: Sequence[Dict[str, Any]]) -> bool:
        """Whether these words, shown together, should be drawings. A drawing among photographs would be a hint, so it is all or none:
        only when every word has a drawing, and then turn about with photographs when every word has one of those too."""
        drawings, photos = ([self.find(a["word"], a.get("emoji"), a.get("exact", False), d) for a in asks] for d in (True, False))
        if not asks or not all(drawings):
            return False
        shown = self.state().get("shown", {})
        return not all(photos) or sum(shown.get(p["id"], 0) for p in drawings) <= sum(shown.get(p["id"], 0) for p in photos)

    def for_wrong_cards(self, unlike: Sequence[Dict[str, Any]], count: int, drawn: bool = False) -> List[Dict[str, Any]]:
        """Other things a lesson can ask about, one picture each, spread over kinds of thing. All drawings or all photographs."""
        self._load()
        taken = {plain_word(w) for p in unlike for w in p["words"]}
        by_kind: Dict[str, List[Dict[str, Any]]] = {}
        seen = set()
        for word in random.sample(sorted(self._by_word), len(self._by_word)):
            p = next((p for p in self._by_word[word] if is_drawn(p) == drawn), None)
            if p and p.get("lesson") and p["words"][0] not in seen and not p.get("two_meanings") and not taken & {plain_word(w) for w in p["words"]}:
                seen.add(p["words"][0])
                by_kind.setdefault(p["lesson"]["category"], []).append(p)
        rows = zip_longest(*by_kind.values())
        return [p for row in rows for p in row if p][:count]

    def file(self, name: str) -> Optional[Path]:
        """Only files on the lists are served, so a made-up name cannot reach another folder."""
        self._load()
        return self._files.get(name)

    def file_names(self) -> Set[str]:
        self._load()
        return set(self._files)

    # ── What is remembered: times shown, words nobody could draw, money spent. Never who asked. ──

    def state(self) -> Dict[str, Any]:
        with self._lock:
            try:
                return json.loads(self.state_file.read_text(encoding="utf-8")) if self.state_file.exists() else {}
            except (OSError, ValueError) as e:
                logger.warning("[pictures] could not read %s: %s", self.state_file, e)
                return {}

    def remember(self, change: Callable[[Dict[str, Any]], None]) -> None:
        with self._lock:
            state = self.state()
            change(state)
            try:
                write_whole(self.state_file, state)
            except OSError as e:
                logger.warning("[pictures] could not write %s: %s", self.state_file, e)

    def showed(self, pictures: Sequence[Dict[str, Any]]) -> None:
        def count(state: Dict[str, Any]) -> None:
            shown = state.setdefault("shown", {})
            for p in pictures:
                shown[p["id"]] = shown.get(p["id"], 0) + 1
        if pictures:
            self.remember(count)


picture_library = PictureLibrary()
