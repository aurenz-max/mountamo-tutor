"""Makes pictures for the library from specs, checks each against its own spec, and keeps the ones that pass.

  python scripts/make_pictures.py scripts/picture_specs/machines.json     make the specs the library does not have yet
  python scripts/make_pictures.py FILE --redraw dump-truck,apple          make these again
  python scripts/make_pictures.py --wanted                                list words the app asked for and did not find (free)

There is no house style. A spec says what one particular thing is, what is happening, and which parts must be right, and the
check goes through those parts one by one. Two kinds of spec:
  "photo"   one picture of its own: a scene, and the same machine or animal cut out of it when "cutout" is true
  "object"  a small everyday thing cut out, made six to a sheet, which costs a sixth as much
It stops at --max-usd. What fails goes to scripts/picture-rejects/ with the reason. How to write a spec: docs/PICTURE_LIBRARY.md
"""
import argparse
import asyncio
import base64
import hashlib
import io
import json
import os
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import httpx
import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.services.openai_text import BASE_URL, OpenAIError, RETRIES, _can_retry, _failure  # noqa: E402
from app.services.picture_library import LIBRARY_DIR, WANTED_FILE, plain_word  # noqa: E402

# Sunburst drew the finer excavator of the two for under a cent more, in one comparison; Flare is enough for cutting out and for small objects (2026-12-22).
PHOTO_MODEL, FAST_MODEL, CHECK_MODEL = "gpt-image-2.6-sunburst", "gpt-image-2.6-flare", "gpt-6-luna"
# USD per 1M tokens: https://developers.openai.com/api/docs/pricing on 2026-12-22.
TEXT_IN, IMAGE_IN, IMAGE_OUT, CHECK_IN, CHECK_OUT = 5.0, 8.0, 30.0, 0.10, 0.50
COLUMNS, ROWS, CELL = 3, 2, 512
PHOTO_WIDTH, CUTOUT_EDGE, OBJECT_EDGE = 1080, 720, 384
REJECTS = Path(__file__).resolve().parent / "picture-rejects"

PHOTO = (
    "A real photograph, not an illustration or a 3D render, taken by a working photographer with a 50 mm lens from a child's standing height. "
    "The whole subject is in the frame and sharp; the far background is slightly soft. Plain daylight under thin cloud: natural colour and "
    "believable shadows, with no golden glow, lens flare, HDR or dramatic sky. Things are in daily use, with the dust, wear and dirt that use "
    "leaves in the places it leaves them. Nobody is posing or looking at the camera. No writing, logos, numbers or number plates anywhere: "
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
    return (f"Subject: {s['subject']}. {s['moment']}\nSeen from: {s['view']}\nParts that must be right: {'; '.join(s['parts'])}.\n"
            f"Setting: {s['setting']}\n{PHOTO}")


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
    def __init__(self, max_usd: float):
        # A cloud session's network adds the key itself, so a placeholder is enough there.
        self.key, self.max_usd, self.usd = os.environ.get("OPENAI_API_KEY") or "sk-added-by-the-network", max_usd, 0.0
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

    async def ask(self, text: str, schema: Dict[str, Any], picture: Image.Image) -> Dict[str, Any]:
        view = picture
        if picture.mode == "RGBA":
            view = Image.new("RGB", (picture.width + 40, picture.height + 40), (226, 232, 240))
            view.paste(picture, (20, 20), picture)
        data = io.BytesIO()
        view.convert("RGB").save(data, "JPEG", quality=92)
        r = await self.post("/responses", json={
            "model": CHECK_MODEL, "store": False, "reasoning": {"effort": "medium"},
            "input": [{"role": "user", "content": [
                {"type": "input_image", "image_url": "data:image/jpeg;base64," + base64.b64encode(data.getvalue()).decode(), "detail": "high"},
                {"type": "input_text", "text": text}]}],
            "text": {"format": {"type": "json_schema", "name": "answer", "strict": True, "schema": _object(schema)}}})
        self.usd += (r["usage"]["input_tokens"] * CHECK_IN + r["usage"]["output_tokens"] * CHECK_OUT) / 1e6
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

def read_index() -> Dict[str, Any]:
    path = LIBRARY_DIR / "index.json"
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else {"pictures": []}


def keep(index: Dict[str, Any], spec: Dict[str, Any], forms: Dict[str, Image.Image], named: str) -> None:
    LIBRARY_DIR.mkdir(parents=True, exist_ok=True)
    kept = {}
    for form, picture in forms.items():
        picture.thumbnail({"photo": (PHOTO_WIDTH, PHOTO_WIDTH), "cutout": (CUTOUT_EDGE, CUTOUT_EDGE)}[form], Image.LANCZOS)
        data = io.BytesIO()
        picture.save(data, "WEBP", quality=82, method=6)
        name = f"{hashlib.sha256(data.getvalue()).hexdigest()[:16]}.webp"
        (LIBRARY_DIR / name).write_bytes(data.getvalue())
        kept[form] = {"file": name, "width": picture.width, "height": picture.height}
    old = [p for p in index["pictures"] if p["id"] == spec["id"]]
    index["pictures"] = sorted([p for p in index["pictures"] if p["id"] != spec["id"]] + [{
        **{k: spec[k] for k in ("id", "words", "emoji", "subject")}, **({"two_meanings": True} if spec.get("two_meanings") else {}),
        "forms": kept, "named": named, "source": {"kind": "made", "model": PHOTO_MODEL if spec["look"] == "photo" else FAST_MODEL,
                                                   "on": datetime.now(timezone.utc).date().isoformat()}}], key=lambda p: p["id"])
    (LIBRARY_DIR / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    used = {f["file"] for p in index["pictures"] for f in p["forms"].values()}
    for p in old:
        for f in p["forms"].values():
            if f["file"] not in used:
                (LIBRARY_DIR / f["file"]).unlink(missing_ok=True)


def jobs(specs: List[Dict[str, Any]]) -> List[List[Dict[str, Any]]]:
    """Photos alone, objects six to a sheet."""
    objects = [s for s in specs if s["look"] == "object"]
    return [[s] for s in specs if s["look"] == "photo"] + [objects[i:i + len(PLACES)] for i in range(0, len(objects), len(PLACES))]


def estimate(specs: List[Dict[str, Any]]) -> float:
    return sum(0.045 + (0.047 if s.get("cutout") else 0) for s in specs if s["look"] == "photo") + 0.037 * sum(j[0]["look"] == "object" for j in jobs(specs))


async def make(specs: List[Dict[str, Any]], max_usd: float, tries: int = 2) -> int:
    maker, index, left, kept = Maker(max_usd), read_index(), specs, 0
    REJECTS.mkdir(exist_ok=True)
    good_photos: Dict[str, Tuple[Image.Image, str]] = {}  # so a bad cut-out does not cost a new photo

    async def passes(spec: Dict[str, Any], form: str, picture: Image.Image) -> Optional[str]:
        """What it was named, or None with the reasons printed and the picture put aside."""
        named, problems = await maker.check(spec, picture)
        if problems:  # the check misreads a good picture now and then, and looking again costs a fiftieth of making it again
            named, again = await maker.check(spec, picture)
            problems = problems if again else []
        if not problems:
            return named
        picture.save(REJECTS / f"{spec['id']}-{form}.png")
        print(f"  no   {spec['id']} ({form})\n         " + "\n         ".join(problems))
        return None

    async def photo(spec: Dict[str, Any]) -> bool:
        if spec["id"] in good_photos:
            taken, named = good_photos[spec["id"]]
        else:
            taken = await maker.photo(spec)
            named = await passes(spec, "photo", taken)
            if named is not None:
                good_photos[spec["id"]] = (taken, named)
        forms = {"photo": taken.copy()}
        if named is not None and spec.get("cutout"):  # only from a photo that passed
            forms["cutout"] = await maker.cut_out(spec, taken)
            named = await passes({**spec, "parts": spec.get("cutout_parts", spec["parts"])}, "cutout", forms["cutout"])
        return finish(spec, forms, named)

    async def thing(spec: Dict[str, Any], picture: Optional[Image.Image]) -> bool:
        if picture is None:
            print(f"  no   {spec['id']}: missing from the sheet, or touching its neighbour")
            return False
        return finish(spec, {"cutout": picture}, await passes(spec, "cutout", picture))

    def finish(spec: Dict[str, Any], forms: Dict[str, Image.Image], named: Optional[str]) -> bool:
        nonlocal kept
        if named is None:
            return False
        keep(index, spec, forms, named)
        kept += 1
        print(f'  kept {spec["id"]} (named "{named}")')
        return True

    async def run(group: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """The specs of this job that have no picture yet."""
        try:
            if group[0]["look"] == "photo":
                return [] if await photo(group[0]) else group
            pictures = cut(await maker.sheet(group), len(group))
        except (OpenAIError, httpx.HTTPError, ValueError) as e:
            print(f"  failed {', '.join(s['id'] for s in group)}: {e}")
            return group
        results = await asyncio.gather(*(thing(s, p) for s, p in zip(group, pictures)), return_exceptions=True)
        for s, r in zip(group, results):
            if isinstance(r, BaseException):
                print(f"  no   {s['id']}: could not be checked: {r}")
        return [s for s, r in zip(group, results) if r is not True]

    for _ in range(tries):
        todo, left = jobs(left), []
        for i in range(0, len(todo), 4):
            if maker.usd >= max_usd:
                left += [s for g in todo[i:] for s in g]
                print(f"Stopped at the limit of ${max_usd}")
                break
            for failed in await asyncio.gather(*(run(g) for g in todo[i:i + 4])):
                left += failed
        if not left or maker.usd >= max_usd:
            break
    await maker.http.aclose()
    print(f"{kept} kept, {len(left)} left over ({', '.join(s['id'] for s in left) or 'none'}), ${maker.usd:.3f}")
    return len(left)


def main() -> None:
    args = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    args.add_argument("specs", nargs="?", type=Path)
    args.add_argument("--redraw", default="", help="ids, comma separated")
    args.add_argument("--wanted", action="store_true")
    args.add_argument("--max-usd", type=float, default=1.0)
    a = args.parse_args()
    if a.wanted:
        wanted = json.loads(WANTED_FILE.read_text(encoding="utf-8")) if WANTED_FILE.exists() else {}
        for word, row in sorted(wanted.items(), key=lambda x: -x[1]["count"]):
            print(f"{row['count']:5}  {word}  {' '.join(row['emoji'])}")
        return
    if not a.specs:
        args.error("give a specs file, or --wanted")
    specs = json.loads(a.specs.read_text(encoding="utf-8"))
    redraw = set(filter(None, a.redraw.split(",")))
    have = {p["id"] for p in read_index()["pictures"]}
    todo = [s for s in specs if (s["id"] in redraw if redraw else s["id"] not in have)]
    print(f"{len(todo)} to make, about ${estimate(todo):.2f} if each passes the first time")
    asyncio.run(make(todo, a.max_usd))


if __name__ == "__main__":
    main()
