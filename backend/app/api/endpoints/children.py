# backend/app/api/endpoints/children.py
"""
The children of one login. A parent signs in once and picks who is playing; each child has a student record of their
own, so what one child plays never moves the other's next day.

The first child is the login's own student, the record every login already has. The others are added here. The app sends
the child who is playing as `X-Lumina-Child`, and `get_user_context` (core/middleware.py) answers as that child.
"""
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, field_validator
from typing import Any, Dict, Literal, Optional
import logging

from ...core.middleware import get_cosmos_db_service, get_user_context
from ...db.cosmos_db import CosmosDBService
from ...db.firestore_service import FirestoreService
from ...dependencies import get_firestore_service

logger = logging.getLogger(__name__)
router = APIRouter()

MAX_CHILDREN = 8


class ChildDetails(BaseModel):
    name: str = Field(..., max_length=40)
    # The level the play days start from (`PlayTier` in lumina/service/manifest/preschool-play/playCanvases.ts).
    play_start: Optional[Literal["age-3", "age-4", "ready-for-k", "kindergarten"]] = None
    # What print a grown-up says this child can read (`Reads` in lumina/service/learner/profile.ts). It wins over the grade
    # and the child's records. None: Lumina works it out from those.
    reads: Optional[Literal["not yet", "letters", "some words", "reads"]] = None

    @field_validator("name")
    @classmethod
    def _named(cls, v: str) -> str:
        v = " ".join(v.split())
        if not v:
            raise ValueError("a child needs a name")
        return v


def _child(mapping: Dict[str, Any]) -> Dict[str, Any]:
    return {"student_id": mapping["student_id"], "name": mapping["display_name"], "play_start": mapping.get("play_start"), "reads": mapping.get("reads"), "own": False}


@router.get("")
async def list_children(
    user_context: dict = Depends(get_user_context),
    cosmos: CosmosDBService = Depends(get_cosmos_db_service),
    firestore: FirestoreService = Depends(get_firestore_service),
):
    """The login's own child first (its name is null until a parent gives one), then the ones added."""
    own_id = user_context["own_student_id"]
    try:
        own = await firestore.get_play_child(own_id)
        added = await cosmos.list_child_mappings(user_context["firebase_uid"])
    except Exception as e:
        logger.error(f"Error listing children: {e}")
        raise HTTPException(status_code=500, detail="Could not load the children")
    return {"children": [
        {"student_id": own_id, "name": own.get("name"), "play_start": own.get("play_start"), "reads": own.get("reads"), "own": True},
        *map(_child, added),
    ]}


@router.post("")
async def add_child(
    body: ChildDetails,
    user_context: dict = Depends(get_user_context),
    cosmos: CosmosDBService = Depends(get_cosmos_db_service),
    firestore: FirestoreService = Depends(get_firestore_service),
):
    uid = user_context["firebase_uid"]
    try:
        # The login's own child counts too.
        if len(await cosmos.list_child_mappings(uid)) + 1 >= MAX_CHILDREN:
            raise HTTPException(status_code=409, detail=f"One login can hold {MAX_CHILDREN} children")
        child = await cosmos.create_child_mapping(uid, body.name, body.play_start, body.reads)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error adding a child: {e}")
        raise HTTPException(status_code=500, detail="Could not add the child")
    # Without a grade the planner serves Grade 1. It logs its own failure, and the child is added either way.
    await firestore.set_student_grade_level(child["student_id"], "K")
    return _child(child)


@router.put("/{student_id}")
async def update_child(
    student_id: int,
    body: ChildDetails,
    user_context: dict = Depends(get_user_context),
    cosmos: CosmosDBService = Depends(get_cosmos_db_service),
    firestore: FirestoreService = Depends(get_firestore_service),
):
    try:
        if student_id == user_context["own_student_id"]:
            await firestore.set_play_child(student_id, body.name, body.play_start, body.reads)
            return {"student_id": student_id, "name": body.name, "play_start": body.play_start, "reads": body.reads, "own": True}
        child = await cosmos.get_child_mapping(user_context["firebase_uid"], student_id)
        if not child:
            raise HTTPException(status_code=403, detail=f"Access denied to student {student_id}")
        return _child(await cosmos.update_child_mapping(child, body.name, body.play_start, body.reads))
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating child {student_id}: {e}")
        raise HTTPException(status_code=500, detail="Could not save the child")
