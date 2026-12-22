"""Finding stored pictures. Pictures are catalog data, so reading needs no account; only a signed-in app's misses are noted."""
from typing import List, Optional

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from ...core.middleware import require_auth
from ...services.picture_library import picture_library

router = APIRouter()


class PictureAsk(BaseModel):
    word: str = Field(max_length=60)
    emoji: Optional[str] = Field(default=None, max_length=24)


class PictureAsks(BaseModel):
    items: List[PictureAsk] = Field(max_length=60)


@router.post("/find")
def find_pictures(asks: PictureAsks, later: BackgroundTasks, user: dict = Depends(require_auth)):
    """One answer per item, in the same order; null where the library has no picture."""
    found = [picture_library.find(i.word, i.emoji) for i in asks.items]
    missing = [i.model_dump() for i, p in zip(asks.items, found) if p is None]
    if missing:
        later.add_task(picture_library.want, missing)
    return {"pictures": [p and {"id": p["id"], **{
        form: {"path": f"/api/pictures/file/{f['file']}", "width": f["width"], "height": f["height"]} for form, f in p["forms"].items()
    }} for p in found]}


@router.get("/file/{name}")
def picture_file(name: str):
    path = picture_library.file(name)
    if path is None or not path.exists():
        raise HTTPException(status_code=404, detail="No such picture")
    return FileResponse(path, media_type="image/webp", headers={"Cache-Control": "public, max-age=31536000, immutable"})
