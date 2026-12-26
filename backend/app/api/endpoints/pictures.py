"""Finding stored pictures, and making the ones a lesson needs and the library lacks.
Pictures are catalog data, so a file needs no account; asking for words does, because a missing one costs money to make."""
import asyncio
import base64
import binascii
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from ...core.config import settings
from ...core.generation_auth import require_generation_server
from ...core.middleware import require_auth
from ...services.picture_choice import picture_choice
from ...services.picture_cloud import HOSTED, picture_cloud
from ...services.picture_library import is_drawn, picture_library
from ...services.picture_maker import ENOUGH, plain_word, workshop

router = APIRouter()


class PictureAsk(BaseModel):
    word: str = Field(max_length=60)
    emoji: Optional[str] = Field(default=None, max_length=24)
    exact: bool = False


class PictureAsks(BaseModel):
    items: List[PictureAsk] = Field(max_length=60)


class LessonAsk(BaseModel):
    topic: str = Field(max_length=400)
    count: int = Field(default=4, ge=1, le=6)
    wait_seconds: float = Field(default=0, ge=0, le=90)


class SceneAsk(BaseModel):
    key: str = Field(pattern=r"^[0-9a-f]{64}$")


class SceneKeep(SceneAsk):
    jpeg: str = Field(max_length=6_000_000)


def _shown(p: dict) -> dict:
    return {"id": p["id"], **{form: {"path": f"/api/pictures/file/{f['file']}", "width": f["width"], "height": f["height"]}
                              for form, f in p["forms"].items()}}


def _for_item(p: dict) -> dict:
    return {"word": p["words"][0], "alsoCalled": p["words"][1:], "category": p["lesson"]["category"], "clue": p["lesson"]["clue"],
            "emoji": p["lesson"]["stand_in"], "picture": _shown(p)}


def _photo_wanted(word: str, emoji: Optional[str], exact: bool = False) -> bool:
    """Whether to pay for a photograph: not when we have drawn the thing. Otherwise when there is none yet, or every one was
    shown before and there is room for another."""
    have = picture_library.all_of(word, emoji, exact)
    if any(map(is_drawn, have)):
        return False
    shown = picture_library.state().get("shown", {})
    return len(picture_library.all_of(word, emoji)) < ENOUGH and all(shown.get(p["id"], 0) > 0 for p in have)


@router.post("/find")
async def find_pictures(asks: PictureAsks, user: dict = Depends(require_auth)):
    """One answer per item, in the same order: the least shown picture of it, or null. `making` says which nulls are worth asking
    for again. `wanted` says which words to send to `/make`; nothing is made here, because this answer cannot wait."""
    await picture_cloud.refresh()
    items = [i.model_dump() for i in asks.items]
    drawn = picture_library.drawn_suits(items)
    # A word with only a drawing still gets it when the others have photographs: the activity decides by set, and may show it alone.
    wanted = [] if drawn else [i for i in items if _photo_wanted(**i)]
    found = [picture_library.find(**i, drawn=drawn) or picture_library.find(**i) for i in items]
    picture_library.showed([p for p in found if p])
    to_make = {plain_word(i["word"]) for i in wanted} & workshop.could_make(wanted).keys()
    return {"pictures": [p and _shown(p) for p in found], "wanted": [plain_word(i.word) in to_make for i in asks.items],
            "making": [p is None and (plain_word(i.word) in to_make or plain_word(i.word) in workshop.making) for i, p in zip(asks.items, found)]}


@router.post("/make")
async def make_pictures(asks: PictureAsks, user: dict = Depends(require_auth)):
    """Makes what `/find` said was wanted, and answers when it is done. The page does not wait for it. The request stays open
    because a hosted backend gets no CPU for work that goes on after an answer."""
    made = workshop.order([i.model_dump() for i in asks.items if _photo_wanted(i.word, i.emoji, i.exact)])
    await workshop.wait(made, 280)
    return {"asked": len(made)}


@router.post("/for-lesson")
async def pictures_for_lesson(ask: LessonAsk, user: dict = Depends(require_auth)):
    """The few things a topic is about, each with a stored picture. Missing ones are made; those not ready in time are left out,
    and the next lesson finds them."""
    await picture_cloud.refresh()
    things = await workshop.things_for(ask.topic, ask.count)
    drawn = picture_library.drawn_suits(things)
    pictures = {t["word"]: p for t in things if (p := picture_library.find(**t, drawn=drawn))}
    if not drawn:
        # Something on the shelf may be the same thing under another name, and then nothing has to be made.
        missing = [t["word"] for t in things if t["word"] not in pictures]
        for word, p in zip(missing, await picture_choice.choose(settings.OPENAI_API_KEY, ask.topic, missing, ("photo", "cutout"))):
            if p and p not in pictures.values():
                pictures[word] = p
        # The first thing is what the lesson is about, so it gets a photograph to go with the others even when we have drawn it.
        to_make = [t for i, t in enumerate(things) if (i == 0 and t["word"] not in pictures)
                   or (_photo_wanted(**t) and (picture_library.find(**t, drawn=False) or t["word"] not in pictures))]
        if HOSTED:  # another look at a thing we have would be cut off once this has answered
            to_make = [t for t in to_make if t["word"] not in pictures]
        workshop.order(to_make)
        await workshop.wait([t["word"] for t in things if t["word"] not in pictures], ask.wait_seconds)
        pictures.update({t["word"]: p for t in things if t["word"] not in pictures and (p := picture_library.find(**t, drawn=False))})
    shown = list({p["id"]: p for t in things if (p := pictures.get(t["word"])) and p.get("lesson")}.values())
    picture_library.showed(shown)
    return {"words": [_for_item(p) for p in shown], "others": [_for_item(p) for p in picture_library.for_wrong_cards(shown, 12, drawn)]}


# Only the generation server may ask or keep: a page that could write here could put any picture in front of every child.
@router.post("/scene/find", dependencies=[Depends(require_generation_server)])
async def find_scene(ask: SceneAsk):
    data = await asyncio.to_thread(picture_cloud.scene, ask.key)
    return {"jpeg": data and base64.b64encode(data).decode()}


@router.post("/scene/keep", dependencies=[Depends(require_generation_server)])
async def keep_scene(scene: SceneKeep):
    try:
        data = base64.b64decode(scene.jpeg, validate=True)
    except binascii.Error:
        data = b""
    if not data.startswith(b"\xff\xd8\xff"):
        raise HTTPException(status_code=422, detail="Not a JPEG")
    kept = await asyncio.to_thread(picture_cloud.keep_scene, scene.key, data)
    if not HOSTED:
        await picture_cloud.refresh()
    return {"kept": kept}


@router.get("/file/{name}")
def picture_file(name: str):
    path = picture_library.file(name)
    if path is None or not path.exists():
        path = picture_cloud.fetch(name)  # another computer, or another copy of a hosted backend, may have made it
    if path is None:
        raise HTTPException(status_code=404, detail="No such picture")
    svg = path.suffix == ".svg"
    return FileResponse(path, media_type="image/svg+xml" if svg else "image/webp", headers={
        "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff",
        # An SVG opened on its own is a page, so it may not run anything.
        **({"Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox"} if svg else {})})
