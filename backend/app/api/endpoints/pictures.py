"""Finding stored pictures, and making the ones a lesson needs and the library lacks.
Pictures are catalog data, so a file needs no account; asking for words does, because a missing one costs money to make."""
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from ...core.middleware import require_auth
from ...services.picture_library import picture_library
from ...services.picture_maker import ENOUGH, workshop

router = APIRouter()


class PictureAsk(BaseModel):
    word: str = Field(max_length=60)
    emoji: Optional[str] = Field(default=None, max_length=24)


class PictureAsks(BaseModel):
    items: List[PictureAsk] = Field(max_length=60)


class LessonAsk(BaseModel):
    topic: str = Field(max_length=400)
    count: int = Field(default=4, ge=1, le=6)
    wait_seconds: float = Field(default=0, ge=0, le=90)


def _shown(p: dict) -> dict:
    return {"id": p["id"], **{form: {"path": f"/api/pictures/file/{f['file']}", "width": f["width"], "height": f["height"]}
                              for form, f in p["forms"].items()}}


def _for_item(p: dict) -> dict:
    return {"word": p["words"][0], "alsoCalled": p["words"][1:], "category": p["lesson"]["category"], "clue": p["lesson"]["clue"],
            "emoji": p["lesson"]["stand_in"], "picture": _shown(p)}


def _more_wanted(word: str, emoji: Optional[str]) -> bool:
    """None yet, or every one we have was shown before and there is room for another."""
    have = picture_library.all_of(word, emoji)
    shown = picture_library.state().get("shown", {})
    return len(have) < ENOUGH and all(shown.get(p["id"], 0) > 0 for p in have)


@router.post("/find")
async def find_pictures(asks: PictureAsks, user: dict = Depends(require_auth)):
    """One answer per item, in the same order: the least shown picture of it, or null. What is missing is made now and kept,
    and `making` says which nulls are worth asking for again."""
    wanted = [i.model_dump() for i in asks.items if _more_wanted(i.word, i.emoji)]
    found = [picture_library.find(i.word, i.emoji) for i in asks.items]
    picture_library.showed([p for p in found if p])
    making = set(workshop.order(wanted))
    return {"pictures": [p and _shown(p) for p in found], "making": [p is None and i.word in making for i, p in zip(asks.items, found)]}


@router.post("/for-lesson")
async def pictures_for_lesson(ask: LessonAsk, user: dict = Depends(require_auth)):
    """The few things a topic is about, each with a stored picture. Missing ones are made; those not ready in time are left out,
    and the next lesson finds them."""
    things = await workshop.things_for(ask.topic, ask.count)
    workshop.order([t for t in things if _more_wanted(**t)])
    await workshop.wait([t["word"] for t in things if not picture_library.find(**t)], ask.wait_seconds)
    pictures = {p["id"]: p for p in (picture_library.find(**t) for t in things) if p and p.get("lesson")}.values()
    picture_library.showed(list(pictures))
    return {"words": [_for_item(p) for p in pictures], "others": [_for_item(p) for p in picture_library.for_wrong_cards(list(pictures), 12)]}


@router.get("/file/{name}")
def picture_file(name: str):
    path = picture_library.file(name)
    if path is None or not path.exists():
        raise HTTPException(status_code=404, detail="No such picture")
    svg = path.suffix == ".svg"
    return FileResponse(path, media_type="image/svg+xml" if svg else "image/webp", headers={
        "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff",
        # An SVG opened on its own is a page, so it may not run anything.
        **({"Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox"} if svg else {})})
