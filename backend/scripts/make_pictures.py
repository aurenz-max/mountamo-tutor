"""Makes pictures for the shipped library from specs written by hand. The app makes its own when a lesson needs one (`picture_maker.py`).

  python scripts/make_pictures.py scripts/picture_specs/machines.json     make the specs the library does not have yet
  python scripts/make_pictures.py FILE --redraw dump-truck,apple          make these again

It stops at --max-usd. What fails goes to scripts/picture-rejects/ with the reason. How to write a spec: docs/PICTURE_LIBRARY.md
"""
import argparse
import asyncio
import json
import logging
import os
import sys
from pathlib import Path
from typing import Any, Dict, List

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.services.picture_library import LIBRARY_DIR, write_whole  # noqa: E402
from app.services.picture_maker import Batch, Maker, estimate, read_index, words_of  # noqa: E402

REJECTS = Path(__file__).resolve().parent / "picture-rejects"


def refresh_words(specs: List[Dict[str, Any]]) -> None:
    """Pictures already kept take their words and clue from the spec again; nothing is made."""
    index, by_id = read_index(LIBRARY_DIR), {s["id"]: s for s in specs}
    index["pictures"] = [{**words_of(by_id[p["id"]]), **{k: p[k] for k in ("forms", "named", "source")}} if p["id"] in by_id else p for p in index["pictures"]]
    write_whole(LIBRARY_DIR / "index.json", index)


async def make(specs: List[Dict[str, Any]], max_usd: float) -> None:
    # A cloud session's network adds the key itself, so a placeholder is enough there.
    maker = Maker(os.environ.get("OPENAI_API_KEY") or "sk-added-by-the-network")
    batch = Batch(maker, LIBRARY_DIR, max_usd, REJECTS)
    left = await batch.make(specs)
    await maker.http.aclose()
    print(f"{len(batch.kept)} kept, {len(left)} left over ({', '.join(s['id'] for s in left) or 'none'}), ${maker.usd:.3f}")


def main() -> None:
    args = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    args.add_argument("specs", type=Path)
    args.add_argument("--redraw", default="", help="ids, comma separated")
    args.add_argument("--max-usd", type=float, default=1.0)
    a = args.parse_args()
    logging.basicConfig(level=logging.INFO, format="  %(message)s")
    logging.getLogger("httpx").setLevel(logging.WARNING)
    specs = json.loads(a.specs.read_text(encoding="utf-8"))
    refresh_words(specs)
    redraw = set(filter(None, a.redraw.split(",")))
    have = {p["id"] for p in read_index(LIBRARY_DIR)["pictures"]}
    todo = [s for s in specs if (s["id"] in redraw if redraw else s["id"] not in have)]
    print(f"{len(todo)} to make, about ${estimate(todo):.2f} if each passes the first time")
    asyncio.run(make(todo, a.max_usd))


if __name__ == "__main__":
    main()
