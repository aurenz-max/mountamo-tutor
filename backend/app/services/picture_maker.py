"""Makes a picture the library does not have: writes its spec, makes it, checks it against that spec, and keeps it if it passes.

There is no house style. A spec says what one particular thing is, what is happening, and which parts must be right, and the
check goes through those parts one by one. Two kinds of spec:
  "photo"   one picture of its own: a scene, and the same machine or animal cut out of it when "cutout" is true
  "object"  a small everyday thing cut out, made six to a sheet, which costs a sixth as much
`workshop.order` is the on-demand way in and stays under a daily limit. `scripts/make_pictures.py` makes specs written by hand.
How to write a spec: docs/PICTURE_LIBRARY.md
"""
import asyncio
import base64
import hashlib
import io
import json
import logging
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Sequence, Tuple

import httpx
import numpy as np
from PIL import Image

from .openai_text import BASE_URL, OpenAIError, RETRIES, _can_retry, _failure
from .picture_cloud import HOSTED, PictureCloud, picture_cloud
from .picture_library import COMMON_WORDS, PictureLibrary, index_lock, picture_library, plain_emoji, plain_word, read_index, write_whole

logger = logging.getLogger(__name__)

# Sunburst drew the finer excavator of the two for under a cent more, in one comparison; Flare is enough for cutting out and for small objects (2026-12-22).
PHOTO_MODEL, FAST_MODEL, TEXT_MODEL = "gpt-image-2.6-sunburst", "gpt-image-2.6-flare", "gpt-6-luna"
# USD per 1M tokens: https://developers.openai.com/api/docs/pricing on 2026-12-22.
TEXT_IN, IMAGE_IN, IMAGE_OUT, TEXT_MODEL_IN, TEXT_MODEL_OUT = 5.0, 8.0, 30.0, 0.10, 0.50
COLUMNS, ROWS, CELL = 3, 2, 512
PHOTO_WIDTH, CUTOUT_EDGE, OBJECT_EDGE = 1080, 720, 384

PHOTO = (
    "A real photograph, not an illustration or a 3D render, taken by a working photographer with a 50 mm lens held about a metre above the ground. "
    "The whole subject is in the frame and sharp; the far background is slightly soft. Plain daylight under thin cloud: natural colour and "
    "believable shadows, with no golden glow, lens flare, HDR or dramatic sky. Things are in daily use, with the dust, wear and dirt that use "
    "leaves in the places it leaves them. {people} No writing, logos, numbers or number plates anywhere: "
    "where a name would be there is plain paint."
)
OBJECTS = (
    "Real photographs, not illustrations or 3D renders: soft daylight from the upper left, true colours, real material and small signs of use. "
    "Nothing glossy or perfect. Transparent background: no surface, no shadow, no halo. No writing or logos. No faces."
)
CUTOUT = (
    "Cut {subject} out of this photograph with everything about it unchanged: the same view, parts, wear and light. Include any load it is holding. "
    "The rest is transparent: no ground, sky, scenery or shadow, nothing lying on the ground, no outline or halo. Complete any small part "
    "hidden by ground or grass. All of it is inside the frame with a small even margin."
)
PLACES = ["top left", "top middle", "top right", "bottom left", "bottom middle", "bottom right"]


def photo_prompt(s: Dict[str, Any]) -> str:
    # Said of every picture, the word "machine" put tractors behind the penguin and under the moon.
    vehicle = s.get("lesson", {}).get("category") == "vehicle"
    people = "No people, except a driver or operator small inside it." if vehicle else "No people, and nothing else in the scene to look at."
    return (f"Subject: {s['subject']}. {s['moment']}\nSeen from: {s['view']}\nParts that must be right: {'; '.join(s['parts'])}.\n"
            f"Setting: {s['setting']}\n{PHOTO.format(people=people)}")


def sheet_prompt(specs: List[Dict[str, Any]]) -> str:
    cells = "\n".join(f"{PLACES[i]}: {s['subject']} ({'; '.join(s['parts'])})" for i, s in enumerate(specs))
    empty = "" if len(specs) == len(PLACES) else f"\nLeave the other places empty: {', '.join(PLACES[len(specs):])}."
    return (f"A sheet of exactly {len(specs)} separate real photographs of single objects, cut out, in an even grid of 3 columns and 2 rows, "
            f"with wide empty gaps so that none touch.\n{cells}{empty}\n{OBJECTS}")


# ── Cutting the sheet ────────────────────────────────────────────────────────

def components(solid: np.ndarray) -> List[np.ndarray]:
    """The connected parts of a small mask, as lists of (row, column)."""
    seen, parts = ~solid, []
    for start in zip(*np.nonzero(solid)):
        if seen[start]:
            continue
        seen[start], stack, part = True, [start], []
        while stack:
            r, c = stack.pop()
            part.append((r, c))
            for dr in (-1, 0, 1):
                for dc in (-1, 0, 1):
                    y, x = r + dr, c + dc
                    if 0 <= y < solid.shape[0] and 0 <= x < solid.shape[1] and not seen[y, x]:
                        seen[y, x] = True
                        stack.append((y, x))
        parts.append(np.array(part))
    return parts


def cut(sheet: Image.Image, count: int) -> List[Optional[Image.Image]]:
    """Each picture on its own. A part belongs to the place its middle is in, so a tail that crosses the grid line stays whole.
    None where a place is empty or two pictures touch."""
    small = 4
    alpha = np.asarray(sheet.getchannel("A"))
    h, w = alpha.shape[0] // small * small, alpha.shape[1] // small * small
    mask = alpha[:h, :w].reshape(h // small, small, w // small, small).max(axis=(1, 3)) > 40
    cell_h, cell_w = mask.shape[0] / ROWS, mask.shape[1] / COLUMNS
    owned = [np.zeros_like(mask) for _ in range(ROWS * COLUMNS)]
    spoiled = set()
    for part in components(mask):
        if len(part) < 6:
            continue
        (top, left), (bottom, right) = part.min(axis=0), part.max(axis=0)
        place = int((top + bottom) / 2 // cell_h) * COLUMNS + int((left + right) / 2 // cell_w)
        owned[place][part[:, 0], part[:, 1]] = True
        if bottom - top > cell_h * 1.15 or right - left > cell_w * 1.15:
            spoiled.update({place, int(top // cell_h) * COLUMNS + int(left // cell_w), int(bottom // cell_h) * COLUMNS + int(right // cell_w)})
    out: List[Optional[Image.Image]] = []
    for place in range(count):
        if place in spoiled or not owned[place].any():
            out.append(None)
            continue
        grown = owned[place].copy()  # one step wider, so the soft edge of the outline is kept
        for axis in (0, 1):
            for step in (-1, 1):
                grown |= np.roll(owned[place], step, axis)
        keep = np.kron(grown, np.ones((small, small), dtype=bool))
        pixels = np.asarray(sheet)[:h, :w].copy()
        pixels[~keep] = 0
        one = Image.fromarray(pixels, "RGBA")
        box = one.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox()
        one = one.crop(box)
        one.thumbnail((OBJECT_EDGE, OBJECT_EDGE), Image.LANCZOS)
        out.append(one)
    return out


# ── OpenAI ───────────────────────────────────────────────────────────────────

class Maker:
    def __init__(self, key: str):
        self.key, self.usd = key, 0.0
        self.http = httpx.AsyncClient(timeout=300)

    async def post(self, path: str, **body: Any) -> Dict[str, Any]:
        for attempt in range(RETRIES + 1):
            res = await self.http.post(f"{BASE_URL}{path}", headers={"Authorization": f"Bearer {self.key}"}, **body)
            if res.is_success:
                return res.json()
            error = _failure(res)
            if not _can_retry(error) or attempt == RETRIES:
                raise error
            await asyncio.sleep(2 ** attempt)
        raise AssertionError("unreachable")

    def picture(self, r: Dict[str, Any]) -> Image.Image:
        used = r["usage"]
        pictures_in = used.get("input_tokens_details", {}).get("image_tokens", 0)
        self.usd += ((used["input_tokens"] - pictures_in) * TEXT_IN + pictures_in * IMAGE_IN + used["output_tokens"] * IMAGE_OUT) / 1e6
        return Image.open(io.BytesIO(base64.b64decode(r["data"][0]["b64_json"])))

    async def photo(self, spec: Dict[str, Any]) -> Image.Image:
        return self.picture(await self.post("/images/generations", json={
            "model": PHOTO_MODEL, "prompt": photo_prompt(spec), "size": "1536x1024", "quality": "high", "output_format": "png"})).convert("RGB")

    async def cut_out(self, spec: Dict[str, Any], photo: Image.Image) -> Image.Image:
        data = io.BytesIO()
        photo.save(data, "PNG")
        made = self.picture(await self.post("/images/edits", files={"image[]": ("photo.png", data.getvalue(), "image/png")}, data={
            "model": FAST_MODEL, "prompt": CUTOUT.format(subject=spec.get("cutout_of") or f"the {spec['words'][0]}"), "size": "1536x1024",
            "quality": "medium", "background": "transparent", "output_format": "png"})).convert("RGBA")
        return made.crop(made.getchannel("A").point(lambda a: 255 if a > 24 else 0).getbbox())

    async def sheet(self, specs: List[Dict[str, Any]]) -> Image.Image:
        return self.picture(await self.post("/images/generations", json={
            "model": FAST_MODEL, "prompt": sheet_prompt(specs), "size": f"{COLUMNS * CELL}x{ROWS * CELL}", "quality": "medium",
            "background": "transparent", "output_format": "png"})).convert("RGBA")

    async def ask(self, text: str, schema: Dict[str, Any], picture: Optional[Image.Image] = None) -> Dict[str, Any]:
        content: List[Dict[str, Any]] = [{"type": "input_text", "text": text}]
        if picture is not None:
            view = picture
            if picture.mode == "RGBA":
                view = Image.new("RGB", (picture.width + 40, picture.height + 40), (226, 232, 240))
                view.paste(picture, (20, 20), picture)
            data = io.BytesIO()
            view.convert("RGB").save(data, "JPEG", quality=92)
            content.insert(0, {"type": "input_image", "image_url": "data:image/jpeg;base64," + base64.b64encode(data.getvalue()).decode(), "detail": "high"})
        r = await self.post("/responses", json={
            "model": TEXT_MODEL, "store": False, "reasoning": {"effort": "medium"}, "input": [{"role": "user", "content": content}],
            "text": {"format": {"type": "json_schema", "name": "answer", "strict": True, "schema": _object(schema)}}})
        self.usd += (r["usage"]["input_tokens"] * TEXT_MODEL_IN + r["usage"]["output_tokens"] * TEXT_MODEL_OUT) / 1e6
        return json.loads("".join(c["text"] for o in r["output"] if o["type"] == "message" for c in o["content"] if c["type"] == "output_text"))

    async def check(self, spec: Dict[str, Any], picture: Image.Image) -> Tuple[str, List[str]]:
        """(what it was named, the problems). The first look is not told the word, because a checker that knows the answer sees it."""
        text, yes = {"type": "string"}, {"type": "boolean"}
        blind, parts = await asyncio.gather(
            self.ask(("This is cut out and set on a plain background. " if picture.mode == "RGBA" else "")
                     + "What is the main thing in this picture? Name it as exactly as you can in one to three words, then give up to four other names "
                     "people use for it. Then look hard at how the picture was made.",
                     {"name": text, "other_names": {"type": "array", "items": text},
                      "looks_photographed": {**yes, "description": "False for a drawing, cartoon, toy, plastic-looking or 3D-rendered picture."},
                      "writing": {**text, "description": "Letters, words or numbers that can be read, copied out. Empty if none can be read."},
                      "face_on_object": {**yes, "description": "A machine, plant, food or object has drawn eyes or a mouth. Real people and animals do not count."},
                      "person": {**yes, "description": "A person or part of one is in the picture. A driver or operator inside a machine does not count."},
                      "impossible": {**text, "description": "A part that could not work or join that way in real life, an extra or missing limb or wheel, or the main thing cut off by the frame. Scenery and loose material may run out of the frame, and so may something long, such as a train. Empty if none."}},
                     picture),
            self.ask(f"This should be a true picture of: {spec['subject']}. {spec.get('moment', '')}\nGo through these parts one by one, in order. For each, say "
                     "what you actually see there, then mark it right, wrong, or hidden (out of sight from this side). Do not assume a part is there.\n"
                     + "\n".join(f"{i + 1}. {p}" for i, p in enumerate(spec["parts"])),
                     {"parts": {"type": "array", "items": _object({"seen": text, "mark": {"type": "string", "enum": ["right", "wrong", "hidden"]}})}}, picture))
        problems = []
        if not blind["looks_photographed"]:
            problems.append("it does not look like a photograph")
        if blind["writing"].strip():
            problems.append(f"writing: {blind['writing']}")
        if blind["face_on_object"]:
            problems.append("an object has a face")
        if blind["person"]:
            problems.append("a person is in it")
        if blind["impossible"].strip():
            problems.append(blind["impossible"])
        marks = parts["parts"]
        if len(marks) != len(spec["parts"]):
            problems.append("the check did not cover every part")
        problems += [f"{p}: {m['seen']}" for p, m in zip(spec["parts"], marks) if m["mark"] == "wrong"]
        hidden = [p for p, m in zip(spec["parts"], marks) if m["mark"] == "hidden"]
        if len(hidden) * 2 > len(spec["parts"]):
            problems.append(f"too much of it is out of sight: {'; '.join(hidden)}")
        if not named_right(spec, [blind["name"], *blind["other_names"]]):
            problems.append(f'it was taken for "{blind["name"]}"')
        return blind["name"], problems


def _object(fields: Dict[str, Any]) -> Dict[str, Any]:
    return {"type": "object", "properties": fields, "required": list(fields), "additionalProperties": False}


def named_right(spec: Dict[str, Any], names: List[str]) -> bool:
    """One of the names says one of the spec's words, so "red dump truck" counts for "dump truck" and "truck" does not."""
    said = [f" {plain_word(n)} " for n in names]
    return any(f" {plain_word(w)} " in s or f" {plain_word(w)}s " in s for w in [*spec["words"], *spec.get("also_named", [])] for s in said)


# ── Keeping ──────────────────────────────────────────────────────────────────

def words_of(spec: Dict[str, Any]) -> Dict[str, Any]:
    """What the index keeps of a spec."""
    return {k: spec[k] for k in ("id", "words", "emoji", "subject", "two_meanings", "lesson") if k in spec}


def keep(folder: Path, spec: Dict[str, Any], forms: Dict[str, Image.Image], named: str) -> None:
    with index_lock:
        _keep(folder, spec, forms, named)


def _keep(folder: Path, spec: Dict[str, Any], forms: Dict[str, Image.Image], named: str) -> None:
    folder.mkdir(parents=True, exist_ok=True)
    kept = {}
    for form, picture in forms.items():
        picture.thumbnail({"photo": (PHOTO_WIDTH, PHOTO_WIDTH), "cutout": (CUTOUT_EDGE, CUTOUT_EDGE)}[form], Image.LANCZOS)
        data = io.BytesIO()
        picture.save(data, "WEBP", quality=82, method=6)
        name = f"{hashlib.sha256(data.getvalue()).hexdigest()[:16]}.webp"
        (folder / name).write_bytes(data.getvalue())
        kept[form] = {"file": name, "width": picture.width, "height": picture.height}
    index = read_index(folder)
    old = [p for p in index["pictures"] if p["id"] == spec["id"]]
    index["pictures"] = sorted([p for p in index["pictures"] if p["id"] != spec["id"]] + [{
        **words_of(spec), "forms": kept, "named": named, "source": {"kind": "made", "model": PHOTO_MODEL if spec["look"] == "photo" else FAST_MODEL,
                                                                    "on": datetime.now(timezone.utc).date().isoformat()}}], key=lambda p: p["id"])
    write_whole(folder / "index.json", index)
    used = {f["file"] for p in index["pictures"] for f in p["forms"].values()}
    for p in old:
        for f in p["forms"].values():
            if f["file"] not in used:
                (folder / f["file"]).unlink(missing_ok=True)


# ── From specs to kept pictures ──────────────────────────────────────────────

def jobs(specs: List[Dict[str, Any]]) -> List[List[Dict[str, Any]]]:
    """Photos alone, objects six to a sheet."""
    objects = [s for s in specs if s["look"] == "object"]
    return [[s] for s in specs if s["look"] == "photo"] + [objects[i:i + len(PLACES)] for i in range(0, len(objects), len(PLACES))]


def estimate(specs: List[Dict[str, Any]]) -> float:
    return sum(0.045 + (0.047 if s.get("cutout") else 0) for s in specs if s["look"] == "photo") + 0.037 * sum(j[0]["look"] == "object" for j in jobs(specs))


class Batch:
    """One set of specs on its way into a folder. A spec gets `tries` goes, and none starts once `max_usd` is spent."""

    def __init__(self, maker: Maker, folder: Path, max_usd: float, rejects: Optional[Path] = None):
        self.maker, self.folder, self.max_usd, self.rejects = maker, folder, max_usd, rejects
        self.kept: List[str] = []
        self.good_photos: Dict[str, Tuple[Image.Image, str]] = {}  # so a bad cut-out does not cost a new photo

    async def make(self, specs: List[Dict[str, Any]], tries: int = 2) -> List[Dict[str, Any]]:
        """The specs that still have no picture."""
        left, at_once = specs, asyncio.Semaphore(2 if HOSTED else 4)  # the hosted backend has little memory

        async def run(group: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
            async with at_once:
                return group if self.maker.usd + estimate(group) > self.max_usd else await self._job(group)
        for _ in range(tries):
            if left:
                left = [s for group in await asyncio.gather(*(run(j) for j in jobs(left))) for s in group]
        return left

    async def _job(self, group: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        try:
            if group[0]["look"] == "photo":
                return [] if await self._photo(group[0]) else group
            pictures = cut(await self.maker.sheet(group), len(group))
        except (OpenAIError, httpx.HTTPError, ValueError) as e:
            logger.warning("[pictures] could not make %s: %s", ", ".join(s["id"] for s in group), e)
            return group
        results = await asyncio.gather(*(self._thing(s, p) for s, p in zip(group, pictures)), return_exceptions=True)
        for s, r in zip(group, results):
            if isinstance(r, BaseException):
                logger.warning("[pictures] could not check %s: %s", s["id"], r)
        return [s for s, r in zip(group, results) if r is not True]

    async def _photo(self, spec: Dict[str, Any]) -> bool:
        if spec["id"] in self.good_photos:
            taken, named = self.good_photos[spec["id"]]
        else:
            taken = await self.maker.photo(spec)
            named = await self._passes(spec, "photo", taken)
            if named is not None:
                self.good_photos[spec["id"]] = (taken, named)
        forms = {"photo": taken.copy()}
        if named is not None and spec.get("cutout"):  # only from a photo that passed
            forms["cutout"] = await self.maker.cut_out(spec, taken)
            named = await self._passes({**spec, "parts": spec.get("cutout_parts", spec["parts"])}, "cutout", forms["cutout"])
        return self._finish(spec, forms, named)

    async def _thing(self, spec: Dict[str, Any], picture: Optional[Image.Image]) -> bool:
        if picture is None:
            logger.info("[pictures] no %s: missing from the sheet, or touching its neighbour", spec["id"])
            return False
        return self._finish(spec, {"cutout": picture}, await self._passes(spec, "cutout", picture))

    async def _passes(self, spec: Dict[str, Any], form: str, picture: Image.Image) -> Optional[str]:
        """What it was named, or None with the reasons logged and the picture put aside."""
        named, problems = await self.maker.check(spec, picture)
        if problems:  # the check misreads a good picture now and then, and looking again costs a fiftieth of making it again
            named, again = await self.maker.check(spec, picture)
            problems = problems if again else []
        if not problems:
            return named
        if self.rejects:
            self.rejects.mkdir(parents=True, exist_ok=True)
            picture.save(self.rejects / f"{spec['id']}-{form}.png")
        logger.info("[pictures] no %s (%s): %s", spec["id"], form, " | ".join(problems))
        return None

    def _finish(self, spec: Dict[str, Any], forms: Dict[str, Image.Image], named: Optional[str]) -> bool:
        if named is None:
            return False
        keep(self.folder, spec, forms, named)
        self.kept.append(spec["id"])
        logger.info('[pictures] kept %s (named "%s")', spec["id"], named)
        return True


# ── Writing a spec ───────────────────────────────────────────────────────────

KINDS = ["animal", "food", "drink", "clothing", "vehicle", "home", "toy", "nature", "weather", "tool", "music", "sport", "school", "place"]
_text: Dict[str, Any] = {"type": "string"}
_texts: Dict[str, Any] = {"type": "array", "items": _text}
SPEC_FIELDS: Dict[str, Any] = {
    "refuse": {**_text, "description": "Why no photograph should be made, or empty."},
    "look": {"type": "string", "enum": ["photo", "object"]},
    "subject": {**_text, "description": "The exact type, size, colour and material of one particular thing."},
    "moment": {**_text, "description": "One real thing happening, which shows what it is or what it is for."},
    "view": {**_text, "description": "Which side the camera sees it from, with the whole thing in the frame."},
    "parts": {**_texts, "description": "3 to 7 facts someone who knows the thing would check, each one visible from that view."},
    "setting": {**_text, "description": "A plain place where it really is."},
    "other_names": {**_texts, "description": "Other names a child could fairly give exactly this thing. Never a wider group, and never a kind of it. Often empty."},
    "also_named": {**_texts, "description": "Words an expert might use for it instead."},
    "two_meanings": {"type": "boolean", "description": "The word also names a different thing a child knows, as bat does."},
    "category": {"type": "string", "enum": KINDS},
    "clue": {**_text, "description": "4 to 10 words a five-year-old knows: what it does or where it is found, true of this and not of things like it (a horse: you can ride on its back). Never the word, part of it, or its sounds."},
    "stand_in": {**_text, "description": "The one emoji nearest to it."},
}
SPEC_RULES = """Write the spec for one photograph of the thing below, for children of three to eight.
A spec that only names the thing gives a generic picture. Say which one it is and what it is doing. For a dump truck:
  subject: a heavy three-axle road dump truck with a red cab and a bare grey steel box
  moment: It is tipping its load: the box is raised high at the front and gravel is sliding out of the back into a growing pile.
  view: its left rear quarter, the whole truck in the frame
  parts: a cab with a long hood in front of it; one front axle, and two rear axles close together; an open-topped steel box, raised at the front and hinged at the back of the frame; a tailgate hinged at its top edge, swung open at the bottom
  setting: A road-building site of flat packed dirt.
Rules:
- Every fact must be true of the real thing. Leave out a part you are not sure of, or that is out of sight from that view.
- The thing asked for must be plainly the main thing, and what a child would name first. Nothing else in the picture competes with it.
- look is "object" for a small everyday thing that could be held in the hands, shown alone; then moment and setting are empty. Otherwise "photo".
- No people anywhere, and no mention of a child; only a machine may have its operator inside. No brands, logos, writing, numbers, flags or known characters. Nothing frightening, hurt or dead.
- Refuse a person or a job, a feeling, an action, an idea, a brand or character, a named person or place, and anything unfit for children.
- Refuse what must be exact, because code draws those: clocks, coins, rulers, shapes, letters, numbers, maps, graphs.
- An emoji only helps to tell two meanings of a word apart. If it shows something else, go by the word.
- With no emoji, take the meaning a young child would, and still say when there are two.
"""


async def write_specs(maker: Maker, wants: Sequence[Dict[str, Any]], library: PictureLibrary) -> Tuple[List[Dict[str, Any]], List[Dict[str, str]]]:
    """(the specs, the words refused: {word, why, kind}). kind "unclear" is a word with two meanings and no emoji to choose,
    which the same word with an emoji may still get; "refused" is one no picture should be made of."""
    async def write(w: Dict[str, Any]) -> Dict[str, Any]:
        have = [p["subject"] for p in library.all_of(w["word"], w.get("emoji"))]
        another = f'\nWe have: {"; ".join(have)}. Choose a clearly different one of the same thing: another colour, side, place and moment, and another type only if a child would name it as easily.' if have else ""
        return await maker.ask(f'{SPEC_RULES}\nThe thing: {w["word"]} {w.get("emoji") or ""}{another}', SPEC_FIELDS)
    written = await asyncio.gather(*map(write, wants))  # one call each, because a child may be waiting and together they take three times as long
    specs: List[Dict[str, Any]] = []
    refused: List[Dict[str, str]] = []
    for w, s in zip(wants, written):
        if s["refuse"].strip() or not s["parts"]:
            refused.append({"word": w["word"], "why": s["refuse"].strip()[:200] or "the writer named no parts to check", "kind": "refused"})
            continue
        # A word with two meanings and no emoji to choose between them could never be found again safely.
        if s["two_meanings"] and not w.get("emoji"):
            refused.append({"word": w["word"], "why": "two meanings and no emoji to choose", "kind": "unclear"})
            continue
        word = plain_word(w["word"])
        taken = {p["id"] for folder in library.folders for p in read_index(folder)["pictures"]} | {x["id"] for x in specs}
        # A clue is about the thing and not about one picture of it, so another picture keeps the first one's words.
        first = next((p for p in library.all_of(word, w.get("emoji")) if p.get("lesson") and plain_word(p["words"][0]) == word), None)
        base = word.replace(" ", "-").replace("'", "")
        # Never one of the ids a hand-written spec may use, which has no number.
        number = next(n for n in range(1, 1000) if f"{base}-{n}" not in taken)
        specs.append({"id": f"{base}-{number}", "words": first["words"] if first else [word, *(n for n in map(plain_word, s["other_names"]) if n != word)],
                      "emoji": [plain_emoji(w["emoji"])] if w.get("emoji") else [], **({"two_meanings": True} if s["two_meanings"] else {}),
                      **{k: s[k] for k in ("look", "subject", "moment", "view", "parts", "setting", "also_named")},
                      "lesson": first["lesson"] if first else {k: s[k] for k in ("category", "clue", "stand_in")}})
    return specs, refused


# ── On demand ────────────────────────────────────────────────────────────────

ENOUGH = 4  # different pictures of one thing
ASK_AGAIN_DAYS = 7
# Why words were refused, newest last, kept in the library's state.json (beside the pictures, so it outlives a restart).
REFUSALS_KEPT = 200


def asked_lately(state: Dict[str, Any], word: str, emoji: Optional[str]) -> bool:
    """Not to be asked for now: refused within the week, or unclear today and asked again with no emoji to settle it."""
    return state.get("refused", {}).get(word, "") >= _today(-ASK_AGAIN_DAYS) or (not emoji and state.get("unclear", {}).get(word, "") >= _today())


class Workshop:
    """Makes what lessons ask for and the library lacks, each word once at a time and under a daily limit."""

    def __init__(self, library: PictureLibrary = picture_library, cloud: PictureCloud = picture_cloud):
        self.library, self.cloud = library, cloud
        self.making: Dict[str, "asyncio.Task[None]"] = {}

    @staticmethod
    def _settings() -> Tuple[str, float]:
        from ..core.config import settings
        return settings.OPENAI_API_KEY, settings.LUMINA_PICTURES_DAILY_USD

    def left_today(self) -> float:
        """The larger of what this computer and the shared record say was spent, because either may have missed the other."""
        here = self.library.state().get("spent", {}).get(_today(), 0.0)
        return self._settings()[1] - max(here, self.cloud.spent(_today()))

    def could_make(self, wants: Sequence[Dict[str, Any]]) -> Dict[str, Dict[str, Any]]:
        """By word, those that may be ordered now: not a possible name, not refused lately, not under way, and with money left."""
        key = self._settings()[0]
        state = self.library.state()
        fresh = {}
        for w in wants:
            word = plain_word(w["word"])
            # Checked on the word as given: a capital may be a name.
            if COMMON_WORDS.fullmatch(w["word"] or "") and len(word) <= 40 and word not in self.making and not asked_lately(state, word, w.get("emoji")):
                fresh[word] = {"word": word, "emoji": w.get("emoji")}
        return fresh if fresh and key and self.left_today() > 0.05 else {}

    def order(self, wants: Sequence[Dict[str, Any]]) -> List[str]:
        """Starts making a picture for each word that may have one. Returns the words now being made. Must run on the event loop."""
        fresh = self.could_make(wants)
        if fresh:
            # In a thread of its own: cutting and saving pictures would hold up the live tutor's sound.
            task = asyncio.create_task(asyncio.to_thread(asyncio.run, self._make(self._settings()[0], list(fresh.values()))))
            for word in fresh:
                self.making[word] = task
        return [w["word"] for w in wants if plain_word(w["word"]) in self.making]

    async def _make(self, key: str, wants: List[Dict[str, Any]]) -> None:
        maker = Maker(key)
        no: List[Dict[str, str]] = []
        had = {w["word"]: len(self.library.all_of(w["word"], w["emoji"])) for w in wants}
        try:
            # Another computer may have made it already, or spent the day's money.
            if self.cloud.sync():
                state = self.library.state()
                wants = [w for w in wants if len(self.library.all_of(w["word"], w["emoji"])) == had[w["word"]] and not asked_lately(state, w["word"], w["emoji"])]
                if not wants or self.left_today() <= 0.05:
                    return
            specs, no = await write_specs(maker, wants, self.library)
            left = await Batch(maker, self.library.made, self.left_today()).make(specs)
            if maker.usd < self.left_today():  # not for want of money
                no = no + [{"word": s["words"][0], "why": "no picture passed its check", "kind": "refused"} for s in left]
        except (OpenAIError, httpx.HTTPError, ValueError, KeyError) as e:
            logger.warning("[pictures] could not make %s: %s", ", ".join(w["word"] for w in wants), e)
        finally:
            await maker.http.aclose()

            def note(state: Dict[str, Any]) -> None:
                spent = state.setdefault("spent", {})
                spent[_today()] = round(spent.get(_today(), 0.0) + maker.usd, 4)
                state.setdefault("refused", {}).update({plain_word(n["word"]): _today() for n in no if n["kind"] == "refused"})
                state.setdefault("unclear", {}).update({plain_word(n["word"]): _today() for n in no if n["kind"] == "unclear"})
                state["refusals"] = (state.get("refusals", []) + [{"day": _today(), **n} for n in no])[-REFUSALS_KEPT:]
            self.library.remember(note)
            for n in no:
                logger.info('[pictures] refused "%s" (%s): %s', n["word"], n["kind"], n["why"])
            # The shared record locks a word on every computer, so only a real refusal goes there.
            self.cloud.note_order(_today(), maker.usd, [plain_word(n["word"]) for n in no if n["kind"] == "refused"])
            if maker.usd:
                self.cloud.sync()
            for word in had:
                self.making.pop(word, None)
            logger.info("[pictures] $%.3f for %s", maker.usd, ", ".join(w["word"] for w in wants) or "nothing: already made elsewhere")

    async def wait(self, words: Sequence[str], seconds: float) -> None:
        tasks = {self.making[plain_word(w)] for w in words if plain_word(w) in self.making}
        if tasks:
            await asyncio.wait(tasks, timeout=seconds)

    async def things_for(self, topic: str, count: int) -> List[Dict[str, str]]:
        """The few things a lesson on this topic should show, or none when it is not about things that can be photographed."""
        key = self._settings()[0]
        if not key:
            return []
        maker = Maker(key)
        try:
            said = await maker.ask(
                f"A picture lesson for children of three to eight: {topic}\nName up to {count} things the lesson is really about, that a child should "
                "learn to name from a photograph. Use the plain name a child is taught, one or two words, lower case, singular: \"dump truck\", \"cow\". "
                "Each must be a real thing that can be photographed, different from the others at a glance. If the topic names one thing, give that thing "
                "first and then things found with it: for excavators, a bulldozer and a dump truck, not kinds of excavator. If it names a group, give well-known "
                "members of it: for trucks, a dump truck and a fire truck, and never plain \"truck\". No people, jobs, feelings, actions, shapes, letters or numbers. If the topic is a skill and not "
                "about any things, give none.", {"things": {"type": "array", "items": _object({"word": _text, "emoji": {**_text, "description": "The emoji nearest to it."}})}})
            return [t for t in {t["word"]: t for t in said["things"]}.values() if COMMON_WORDS.fullmatch(t["word"])][:count]
        except (OpenAIError, httpx.HTTPError, ValueError, KeyError) as e:
            logger.warning("[pictures] could not read a topic: %s", e)
            return []
        finally:
            await maker.http.aclose()
            if maker.usd:
                self.library.remember(lambda s: s.setdefault("spent", {}).update({_today(): round(s["spent"].get(_today(), 0.0) + maker.usd, 4)}))
                await asyncio.to_thread(self.cloud.note_order, _today(), maker.usd, [])


def _today(days: int = 0) -> str:
    return (datetime.now(timezone.utc).date() + timedelta(days=days)).isoformat()


workshop = Workshop()
