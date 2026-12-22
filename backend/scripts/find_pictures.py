"""Looks through the picture library, drawings and photos.

  python scripts/find_pictures.py                                       list everything (free)
  python scripts/find_pictures.py digging                               search by words (free)
  python scripts/find_pictures.py --lesson "Building a house" --need "something that digs" --need "a tool for nails"
                                                                        let OpenAI choose, or say nothing fits (under 0.1 cents)
  --form drawing|moving|cutout|photo                                    only pictures that have this form
"""
import argparse
import asyncio
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.services.picture_choice import FORMS, picture_choice  # noqa: E402


def show(p) -> str:
    return f"{p['id']:20} {'/'.join(p['forms']):16} {', '.join(p['words'])}: {p['subject']}"


def main() -> None:
    args = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    args.add_argument("text", nargs="*")
    args.add_argument("--form", choices=FORMS)
    args.add_argument("--lesson", default="")
    args.add_argument("--need", action="append", default=[])
    a = args.parse_args()
    forms = (a.form,) if a.form else ()
    if a.need:
        # A cloud session's network adds the key itself, so a placeholder is enough there.
        key = os.environ.get("OPENAI_API_KEY") or "sk-added-by-the-network"
        for need, p in zip(a.need, asyncio.run(picture_choice.choose(key, a.lesson, a.need, forms))):
            print(f"{need}\n    {show(p) if p else 'nothing fits'}")
        return
    found = picture_choice.search(" ".join(a.text), forms, limit=500, only_hits=bool(a.text))
    print("\n".join(map(show, found)) or "nothing found")


if __name__ == "__main__":
    main()
