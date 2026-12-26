"""Shows each drawing to an OpenAI model that is not told what it is, and keeps the name it gives (`named` in the list).

  python scripts/check_drawings.py            the drawings with no name yet
  python scripts/check_drawings.py apple      these again
Draw them first (my-tutoring-app/scripts/drawing-make.mjs), which leaves the PNGs this reads, at the size a child sees them. Costs under 0.1 cents each.
"""
import asyncio
import json
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.services.openai_text import openai_generate  # noqa: E402
from app.services.picture_library import plain_word  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
INDEX, PREVIEWS = ROOT / "backend/assets/pictures-drawn/index.json", ROOT / "my-tutoring-app/qa/drawings/previews"
TEXT = {"type": "string"}
SCHEMA = {"type": "object", "required": ["name", "other_names", "wrong"], "properties": {
    "name": TEXT, "other_names": {"type": "array", "items": TEXT},
    "wrong": {**TEXT, "description": "A part that is missing, misplaced, floating or could not work in real life. Empty if none."}}}


THING = "What is the one thing drawn here? Name it as exactly as you can in one to four words, and if it holds food or a drink, say what (soup in a bowl). Then up to four other names people use for it. "
# "The one thing" of a baker is the rolling pin, so a person is asked for differently. It still says nothing of what is expected.
PERSON = "This drawing is about a person, or a part of one. In one to four words, what does it show: who it is, their job, what they are doing, or how they feel, whichever stands out most? Then up to four other answers a person could give, of different kinds. "

# A froglet is named "a frog drawn wrongly" by someone who does not know it is half way there. This says neither the animal nor the stage.
STAGE = "This drawing shows an animal at one stage of its life, from egg to grown-up. In one to four words, which animal and which stage is it? Then up to four other names people use for that stage. "


async def look(p) -> bool:
    picture = (PREVIEWS / f"{p['id'].removesuffix('-drawing')}-small.png").read_bytes()
    answer = await openai_generate(os.environ.get("OPENAI_API_KEY") or "sk-added-by-the-network", "standard", [{"role": "user", "parts": [
        {"inline_data": {"mime_type": "image/png", "data": picture}},
        {"text": {"person": PERSON, "life stage": STAGE}.get(p["kind"], THING) +
                 "Then look at how it is built, as someone who knows the real thing."}]}], {"response_schema": SCHEMA})
    said = json.loads(answer.text)
    names = [f" {plain_word(n)} " for n in [said["name"], *said["other_names"]]]
    right = any(f" {plain_word(w)} " in n for w in p["words"] for n in names)
    print(f"{'ok ' if right else 'NO '} {p['id']}: \"{said['name']}\"" + (f"\n     look at: {said['wrong']}" if said["wrong"].strip() else ""))
    p["named"] = said["name"] if right else None
    return right


async def main() -> int:
    index = json.loads(INDEX.read_text(encoding="utf-8"))
    ids = sys.argv[1:]
    todo = [p for p in index["pictures"] if (p["id"].removesuffix("-drawing") in ids if ids else not p.get("named"))]
    results = await asyncio.gather(*map(look, todo))
    INDEX.write_text(json.dumps(index, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return 0 if all(results) else 1


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
