# backend/app/api/endpoints/daily_activities.py
"""
Daily Activities API Endpoints — Algorithmic Firestore-Native Engine

Replaces the BigQuery/AI/CosmosDB daily planner with a deterministic
session router that reads live state from Firestore (PRD Section 5).

The flat /daily-plan queue is computed on-demand. The structured
/daily-plan/{id}/session plan is get-or-create: generated once per day,
persisted at students/{id}/dailySessionPlans/{date}, and re-read on every
visit so student progress survives navigation.
"""

from fastapi import APIRouter, HTTPException, Path, Query, Depends, BackgroundTasks
from pydantic import BaseModel, Field
from typing import Annotated, List, Literal, Optional
from datetime import date, datetime
import logging

from ...core.config import settings
from ...core.middleware import get_user_context
from ...services.planning_service import PlanningService
from ...dependencies import get_planning_service
from ...models.planning import DailyPlanResponse
from ...models.lesson_plan import DailySessionPlan

logger = logging.getLogger(__name__)
router = APIRouter()


# ============================================================================
# DAILY PLAN (computed on-demand from live Firestore state)
# ============================================================================

@router.get("/daily-plan/{student_id}", response_model=DailyPlanResponse)
async def get_daily_plan(
    student_id: int,
    user_context: dict = Depends(get_user_context),
    service: PlanningService = Depends(get_planning_service),
):
    """
    Get today's prioritised session queue for a student.

    Returns a list of review sessions and new skill sessions, ordered by
    priority.  Reviews come first (tight-loop recovery items at the top),
    followed by new skills allocated proportionally to weekly pacing targets.

    This is computed live from Firestore — not cached or stored.
    """
    try:
        logger.info(f"GET /daily-activities/daily-plan/{student_id}")
        plan = await service.get_daily_plan(student_id)
        return plan

    except Exception as e:
        logger.error(f"Error computing daily plan for student {student_id}: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to compute daily plan: {str(e)}",
        )


@router.get("/daily-plan/{student_id}/activities")
async def get_daily_activities(
    student_id: int,
    user_context: dict = Depends(get_user_context),
    service: PlanningService = Depends(get_planning_service),
):
    """
    Get activities list from the daily plan.

    Returns the same data as the daily plan endpoint but in a flat
    activities-focused format for backward compatibility with the frontend.
    """
    try:
        plan = await service.get_daily_plan(student_id)

        return {
            "student_id": student_id,
            "date": plan.date,
            "activities": plan.sessions,
            "summary": {
                "total_sessions": len(plan.sessions),
                "review_slots": plan.review_slots,
                "new_slots": plan.new_slots,
                "capacity": plan.capacity,
            },
            "week_progress": {
                subj: prog.model_dump()
                for subj, prog in plan.week_progress.items()
            },
            "warnings": plan.warnings,
        }

    except Exception as e:
        logger.error(f"Error getting activities for student {student_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ============================================================================
# STRUCTURED SESSION PLAN — PRD Daily Learning Experience §3
# ============================================================================

@router.get("/daily-plan/{student_id}/session", response_model=DailySessionPlan)
async def get_daily_session_plan(
    student_id: int,
    refresh: bool = Query(False, description="Regenerate today's plan (completed blocks are carried forward)"),
    plan_date: Optional[str] = Query(None, description="The student's local date (YYYY-MM-DD); within one day of UTC, else UTC is used"),
    user_context: dict = Depends(get_user_context),
    service: PlanningService = Depends(get_planning_service),
):
    """
    Get-or-create today's structured session plan as 4–5 lesson blocks.

    The plan is generated once per day and persisted, so revisiting this
    endpoint returns the same blocks with completion state intact. Pass
    ?refresh=true to regenerate — finished blocks are carried forward.

    PRD §3.3 — Queue assembly with review cap (50% of budget for reviews).
    PRD §3.4 — Session shape: interleaved subjects, front-loaded new content.
    """
    try:
        logger.info(
            f"GET /daily-activities/daily-plan/{student_id}/session (refresh={refresh}, plan_date={plan_date})"
        )
        plan = await service.get_daily_session_plan(
            student_id, force_refresh=refresh, plan_date=plan_date
        )
        return plan
    except Exception as e:
        logger.error(f"Error building session plan for student {student_id}: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to build session plan: {str(e)}",
        )


@router.post("/daily-plan/{student_id}/session/blocks/{block_id}/start")
async def start_session_block(
    student_id: int,
    block_id: str,
    plan_date: Optional[str] = Query(None, description="Plan date (YYYY-MM-DD); defaults to today (UTC)"),
    user_context: dict = Depends(get_user_context),
    service: PlanningService = Depends(get_planning_service),
):
    """
    Stamp a block-start timestamp on the day's time ledger.

    Append-only: relaunching an abandoned block records another start, so
    the ledger distinguishes first exposure from the run that finished.
    Together with completed_at this yields OBSERVED block durations — the
    telemetry that eventually replaces the invented per-type estimates.
    """
    try:
        ok = await service.mark_session_block_started(
            student_id, block_id, plan_date=plan_date
        )
        if not ok:
            raise HTTPException(
                status_code=500, detail="Failed to persist block start"
            )
        return {"success": True, "student_id": student_id, "block_id": block_id}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error starting block {block_id} for student {student_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/daily-plan/{student_id}/session/blocks/{block_id}/complete")
async def complete_session_block(
    student_id: int,
    block_id: str,
    plan_date: Optional[str] = Query(None, description="Plan date (YYYY-MM-DD); defaults to today (UTC)"),
    user_context: dict = Depends(get_user_context),
    service: PlanningService = Depends(get_planning_service),
):
    """
    Mark a session-plan lesson block as completed.

    Writes the block id onto the day's persisted plan doc so progress
    survives navigation, reloads, and device switches. Idempotent.
    Mastery/competency updates flow through the existing eval path — this
    records plan-level progress only.
    """
    try:
        ok = await service.mark_session_block_complete(
            student_id, block_id, plan_date=plan_date
        )
        if not ok:
            raise HTTPException(
                status_code=500, detail="Failed to persist block completion"
            )
        return {"success": True, "student_id": student_id, "block_id": block_id}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error completing block {block_id} for student {student_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ============================================================================
# PLAY DAYS: preschool play days a child has opened and finished.
# Progress through a list of lessons, not evidence: the canvases inside a day
# submit their own results through the normal eval path.
# ============================================================================

class PlayDayEvent(BaseModel):
    event: Literal["started", "finished"]
    date: date  # the child's local calendar day


class PlayCanvasResult(BaseModel):
    """How one play canvas went: the next play day picks the canvas's run from it (playSets.ts)."""
    date: date  # the child's local calendar day
    set: Optional[Literal["easy", "normal", "stretch"]] = None
    of: int = Field(..., ge=0, le=10)
    solved: int = Field(..., ge=0, le=10)
    first_try: int = Field(..., ge=0, le=10)


def _check_play_access(user_context: dict, student_id: int) -> None:
    if user_context["student_id"] != student_id and not getattr(settings, "ALLOW_ANY_STUDENT_ANALYTICS", False):
        raise HTTPException(status_code=403, detail=f"Access denied to student {student_id}")


@router.get("/play-days/{student_id}")
async def get_play_days(
    student_id: int,
    user_context: dict = Depends(get_user_context),
    service: PlanningService = Depends(get_planning_service),
):
    """{days: {day_id: {started_on?, finished_on?}}, canvases: {canvas_id: {on, set?, of, solved, firstTry}}}"""
    _check_play_access(user_context, student_id)
    try:
        progress = await service.firestore.get_play_progress(student_id)
        return {"student_id": student_id, "days": progress.get("days") or {}, "canvases": progress.get("canvases") or {}}
    except Exception as e:
        logger.error(f"Error reading play days for student {student_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/play-days/{student_id}/{day_id}")
async def record_play_day(
    student_id: int,
    body: PlayDayEvent,
    day_id: str = Path(..., pattern=r"^play-[a-z0-9-]{1,60}$"),
    user_context: dict = Depends(get_user_context),
    service: PlanningService = Depends(get_planning_service),
):
    """Record that a play day was opened or finished. Idempotent."""
    _check_play_access(user_context, student_id)
    try:
        await service.firestore.record_play_day(student_id, day_id, body.event, body.date.isoformat())
        return {"success": True}
    except Exception as e:
        logger.error(f"Error saving play day {day_id} for student {student_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/play-days/{student_id}/canvases/{canvas_id}")
async def record_play_canvas(
    student_id: int,
    body: PlayCanvasResult,
    canvas_id: str = Path(..., pattern=r"^[a-z0-9-]{1,60}$"),
    user_context: dict = Depends(get_user_context),
    service: PlanningService = Depends(get_planning_service),
):
    """Record the latest result of one play canvas. The newest play replaces the last."""
    _check_play_access(user_context, student_id)
    try:
        await service.firestore.record_play_canvas(student_id, canvas_id, {
            "on": body.date.isoformat(), "set": body.set,
            "of": body.of, "solved": min(body.solved, body.of), "firstTry": min(body.first_try, body.solved, body.of),
        })
        return {"success": True}
    except Exception as e:
        logger.error(f"Error saving play canvas {canvas_id} for student {student_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


class PlayCardLine(BaseModel):
    problem: str = Field(..., max_length=60)
    say: str = Field(..., max_length=200)
    ready: Optional[bool] = None  # the child missed that problem, so the tutor had the line to say


class PlayNoteGameCard(BaseModel):
    """What the child agent wrote for one game (lumina/service/childAgent/playCard.ts)."""
    watch: str = Field("", max_length=240)
    from_: Literal["results", "plan"] = Field(..., alias="from")
    lines: List[PlayCardLine] = Field(default_factory=list, max_length=10)


class PlayNoteGame(BaseModel):
    """One game of a play session (`PlayNoteGame` in lumina/service/manifest/preschool-play/playNotes.ts)."""
    id: str = Field(..., pattern=r"^[a-z0-9-]{1,60}$")
    of: int = Field(..., ge=0, le=10)
    solved: int = Field(..., ge=0, le=10)
    clean: int = Field(..., ge=0, le=10)
    moves: int = Field(..., ge=0, le=100_000)
    needed: int = Field(..., ge=0, le=1000)
    wrong: int = Field(..., ge=0, le=100_000)
    picks: List[Annotated[str, Field(max_length=120)]] = Field(default_factory=list, max_length=5)
    tells: bool
    seconds: int = Field(..., ge=0, le=86_400)
    finished: bool
    card: Optional[PlayNoteGameCard] = None


class PlayNote(BaseModel):
    play: str = Field(..., pattern=r"^[a-z0-9-]{1,90}$")
    title: str = Field(..., max_length=120)
    on: date  # the child's local calendar day
    startedAt: datetime
    games: List[PlayNoteGame] = Field(..., max_length=12)
    finished: bool
    reaction: Optional[Literal["loved", "too-easy", "too-hard"]] = None
    ahead: Optional[str] = Field(None, max_length=240)


@router.get("/play-notes/{student_id}")
async def get_play_notes(
    student_id: int,
    limit: int = Query(20, ge=1, le=100),
    user_context: dict = Depends(get_user_context),
    service: PlanningService = Depends(get_planning_service),
):
    """The child's latest play notes, newest first."""
    _check_play_access(user_context, student_id)
    try:
        return {"student_id": student_id, "notes": await service.firestore.get_play_notes(student_id, limit)}
    except Exception as e:
        logger.error(f"Error reading play notes for student {student_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/play-notes/{student_id}/{note_id}")
async def save_play_note(
    student_id: int,
    body: PlayNote,
    note_id: str = Path(..., pattern=r"^[a-z0-9-]{1,40}$"),
    user_context: dict = Depends(get_user_context),
    service: PlanningService = Depends(get_planning_service),
):
    """Save one play session's note. The newest version replaces the last."""
    _check_play_access(user_context, student_id)
    try:
        note = body.model_dump(mode="json", by_alias=True)
        # A note written before the child agent has no card: it is kept as it was sent.
        note["games"] = [{k: v for k, v in g.items() if not (k == "card" and v is None)} for g in note["games"]]
        if note.get("ahead") is None:
            note.pop("ahead", None)
        # Sorted as text, so it is kept in one form whatever clock wrote it.
        note["startedAt"] = body.startedAt.isoformat().replace("+00:00", "Z")
        await service.firestore.save_play_note(student_id, note_id, {**note, "id": note_id})
        return {"success": True}
    except Exception as e:
        logger.error(f"Error saving play note {note_id} for student {student_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ============================================================================
# ACTIVITY COMPLETION
#
# Session completions are now handled via the existing competency update flow:
#   POST /competency/update → CompetencyService → MasteryLifecycleEngine hook
#
# The endpoints below are kept for explicit plan-level completion tracking.
# ============================================================================

@router.post("/daily-plan/{student_id}/activities/{activity_id}/complete")
async def mark_activity_completed(
    student_id: int,
    activity_id: str,
    user_context: dict = Depends(get_user_context),
):
    """
    Mark a daily-plan activity as completed.

    The actual competency and review-engine updates happen through the
    existing POST /competency/update flow.  This endpoint is for frontend
    UI state tracking.
    """
    try:
        logger.info(f"Activity {activity_id} completed by student {student_id}")

        return {
            "success": True,
            "activity_id": activity_id,
            "student_id": student_id,
            "message": "Activity marked as completed.",
        }

    except Exception as e:
        logger.error(f"Error completing activity {activity_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/daily-plan/{student_id}/complete")
async def complete_daily_plan(
    student_id: int,
    user_context: dict = Depends(get_user_context),
):
    """Mark the entire daily plan as completed."""
    try:
        logger.info(f"Daily plan completed by student {student_id}")
        return {
            "success": True,
            "student_id": student_id,
            "message": "Daily plan completed!",
        }
    except Exception as e:
        logger.error(f"Error completing daily plan: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ============================================================================
# HEALTH CHECK
# ============================================================================

@router.get("/daily-activities/health")
async def daily_activities_health():
    """Health check for the algorithmic daily activities service."""
    return {
        "status": "healthy",
        "service": "daily_activities",
        "engine": "algorithmic_firestore_native",
        "features": {
            "review_queue": True,
            "capacity_allocation": True,
            "knowledge_graph_selection": True,
            "completion_factor_model": True,
            "bigquery_dependency": False,
            "ai_recommendations": False,
            "cosmos_db_persistence": False,
            "session_plan_persistence": True,
        },
        "version": "2.0.0",
        "timestamp": datetime.now().isoformat(),
    }
