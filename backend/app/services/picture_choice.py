"""Finds and chooses stored pictures for a lesson, drawings and photos alike.

`search` is free: it ranks the catalog by the words it shares with a request. `choose` lets a small OpenAI model read the best
of those and pick one for each thing the lesson needs, or say that nothing fits. The model only ever sees and names pictures
that are in the catalog, and code checks every answer against it.

`picture_library.find` stays the way to look up one exact word. This is for a request in a lesson writer's words ("something
that digs"), where a person would look through the shelf. A request says what the lesson shows. It never carries anything about
the child: no name, age, history or answers. Design: docs/PICTURE_LIBRARY.md
"""
import json
import math
import re
from pathlib import Path
from typing import Any, Dict, List, Optional, Sequence

from .openai_text import openai_generate

ASSETS = Path(__file__).resolve().parents[2] / "assets"
FOLDERS = (ASSETS / "pictures-drawn", ASSETS / "pictures")
MAX_SHOWN = 60
FORMS = ("photo", "cutout", "drawing", "moving")

_WORD = re.compile(r"[a-z0-9]+")
_COMMON = set("a an and are as at be by for from has have in into is it its made of on one or something that the thing things this to up with what which who used use".split())
# How much a shared word counts, by the field it is found in.
_WEIGHT = {"words": 6, "shows": 3, "kind": 2, "subject": 2, "about": 1, "parts": 1}


def _terms(text: Any) -> List[str]:
    said = " ".join(text) if isinstance(text, (list, tuple)) else str(text or "")
    return [w[:-1] if len(w) > 3 and w.endswith("s") and not w.endswith("ss") else w for w in _WORD.findall(said.lower()) if w not in _COMMON]


class PictureChoice:
    def __init__(self, folders: Sequence[Path] = FOLDERS):
        self.folders, self._stamp, self._pictures = folders, None, []

    def catalog(self) -> List[Dict[str, Any]]:
        """Every picture, read again when a list changed. An id used in two folders gets its folder in front."""
        files = [f / "index.json" for f in self.folders if (f / "index.json").exists()]
        stamp = [f.stat().st_mtime_ns for f in files]
        if stamp != self._stamp:
            pictures: Dict[str, Dict[str, Any]] = {}
            for f in files:
                for p in json.loads(f.read_text(encoding="utf-8"))["pictures"]:
                    pictures[p["id"] if p["id"] not in pictures else f"{f.parent.name}/{p['id']}"] = p
            self._pictures = [{**p, "ref": ref} for ref, p in pictures.items()]
            self._stamp = stamp
        return self._pictures

    def search(self, text: str, form: Optional[str] = None, limit: int = 12, only_hits: bool = True) -> List[Dict[str, Any]]:
        """The pictures that share the most telling words with a request, best first."""
        pictures = [p for p in self.catalog() if not form or form in p["forms"]]
        fields = [{k: set(_terms(p.get(k))) for k in _WEIGHT} for p in pictures]
        seen_in: Dict[str, int] = {}
        for f in fields:
            for t in set().union(*f.values()):
                seen_in[t] = seen_in.get(t, 0) + 1
        asked = set(_terms(text))
        ranked = []
        for p, f in zip(pictures, fields):
            score = sum(max((w for k, w in _WEIGHT.items() if t in f[k]), default=0) * math.log(1 + len(pictures) / seen_in[t]) for t in asked if t in seen_in)
            ranked.append((score, p))
        ranked.sort(key=lambda r: -r[0])
        return [p for s, p in ranked if s > 0 or not only_hits][:limit]

    def _shelf(self, needs: List[str], lesson: str, form: Optional[str]) -> List[Dict[str, Any]]:
        """What the model reads: all of a small catalog, or the best matches for each need from a large one."""
        everything = self.search("", form, limit=MAX_SHOWN + 1, only_hits=False)
        if len(everything) <= MAX_SHOWN:
            return everything
        each = max(4, MAX_SHOWN // (len(needs) + 1))
        found = {p["ref"]: p for need in needs for p in self.search(need, form, each)}
        found.update({p["ref"]: p for p in self.search(lesson, form, each)})
        return list(found.values())[:MAX_SHOWN]

    async def choose(self, key: str, lesson: str, needs: List[str], form: Optional[str] = None) -> List[Optional[Dict[str, Any]]]:
        """One picture for each need, in order, or None where nothing fits. No picture is used twice. `form` keeps a set of cards
        to one kind: a single photo among drawings would be a hint."""
        if form and form not in FORMS:
            raise ValueError(f"no such form: {form}")
        shelf = self._shelf(needs, lesson, form) if needs else []
        if not shelf:
            return [None] * len(needs)
        by_ref = {p["ref"]: p for p in shelf}
        lines = "\n".join(f"{r}: {p['words'][0]}. {p['subject']}." + (f" {p['about']}" if p.get("about") else "") + (f" Moving form: {p['moves']}." if form == "moving" and p.get("moves") else "")
                          for r, p in by_ref.items())
        answer = await openai_generate(key, "lite", (
            f"A lesson for young children: {lesson}\n\nPictures in the library:\n{lines}\n\nThe lesson needs these pictures:\n"
            + "\n".join(f"{i + 1}. {n}" for i, n in enumerate(needs))
            + "\n\nFor each need, in order, first say what the picture has to show, then name the picture that truly shows it, or none. "
              "A child will take the picture as what the thing is, so a near miss is wrong: a cow is not a horse, an apple is not a fruit bowl. "
              "When the need gives a description, a picture of anything that fits the description is right. Never name a picture twice."
        ), {"temperature": 0, "response_schema": {"type": "object", "required": ["choices"], "properties": {"choices": {
            "type": "array", "min_items": len(needs), "max_items": len(needs), "items": {"type": "object", "required": ["must_show", "picture"], "properties": {
                "must_show": {"type": "string", "description": "At most ten words"}, "picture": {"type": "string", "enum": [*by_ref, "none"]}}}}}}})
        try:
            named = [c["picture"] for c in json.loads(answer.text or "{}").get("choices", [])]
        except (ValueError, KeyError, TypeError):
            named = []
        out: List[Optional[Dict[str, Any]]] = []
        for ref in (named + ["none"] * len(needs))[:len(needs)]:
            picture = by_ref.get(ref)
            out.append(None if picture is None or picture in out else picture)
        return out


picture_choice = PictureChoice()
