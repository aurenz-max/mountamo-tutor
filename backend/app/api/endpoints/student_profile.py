# backend/app/api/endpoints/student_profile.py
"""
Student profile endpoints — per-student context for content generation.

POST /generation-context is the personalization keystone: given a lesson's
learning objectives (from the curator brief), it resolves each objective to a
curriculum subskill via the existing scoped embedding retrieval (abstain-capable,
never forced), then returns the student's IRT/mastery state for the resolved
nodes in a compact, prompt-embeddable shape.

Design rules (CLAUDE.md / project feedback):
- Retrieval, not generation: objectives map to subskills through
  CurriculumRetrievalMatcher. An abstain means "personalize at grade level
  only" for that objective — never a forced guess.
- Pure IRT: the response surfaces model quantities as-is (theta, P(correct),
  gates, competency). No hand-tuned urgency or priority formulas.
- Fail-soft: any error returns {"available": false}. Callers treat that as
  "generate without personalization" — this endpoint must never block a lesson.
- Words vs numbers: the `studentProfile` persona (name, interests, streak,
  last session) feeds prompt FRAMING only. Difficulty/scope/phase decisions
  stay with the per-objective IRT state — never with the persona.
"""

import asyncio
import json
import logging
from datetime import datetime
from typing import Any, Dict, List, Literal, Optional

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, Field

from ...core.middleware import get_user_context
from ...dependencies import (
    get_competency_service,
    get_curriculum_mapping_service,
    get_firestore_service,
)
from ...services.calibration_engine import CalibrationEngine, p_correct
from ...config.discrimination_priors import DEFAULT_DISCRIMINATION_PRIOR
from ...core.generation_auth import require_generation_server, sign_learning_observations
from ...services.attempt_notes import AttemptNoteIn, note_home, note_record, packet_notes
from ...services.component_mastery import packet_components
from ...services.learning_observations import (
    LearningObservationIn, ObservationPhaseIn, ResponseObservationIn, delivery_packet, hypothesis_key,
    is_server_delivered, project_misconception_observation, project_response_observation, resolve_scope)

logger = logging.getLogger(__name__)

router = APIRouter()

# Learning observations reach generation as a packet the backend signs once,
# inside the generation-context response at lesson launch; the generation
# server verifies it and makes no call back here. The one signed
# generation-server route left is receipt issuance, a write with authority,
# which requires BOTH the learner identity and the service signature. The
# backend keeps no primitive table: which primitives take part is declared by
# the frontend catalog and relayed on capture, and every rule after that is a
# property of the stored record.


@router.get("/misconception-status")
async def misconception_status(primitive_type: str = Query(..., min_length=1, max_length=120, pattern=r"^[a-z0-9-]+$"),
                               skill_id: str = Query(..., min_length=1, max_length=200),
                               user_context: dict = Depends(get_user_context)):
    """Own-student status of one skill-scoped hypothesis for the dev tester; never diagnosis or answer metadata."""
    store = get_firestore_service()
    snapshot = store._misconceptions_subcollection(user_context["student_id"]).document(hypothesis_key(primitive_type, skill_id)).get()
    record = snapshot.to_dict() if snapshot.exists else {}
    stamped = record.get("scope_context")
    # Compatible = the stamped scope is still the live publication, so a retest can bind to it.
    compatible = bool(stamped and await resolve_scope(store, stamped) == stamped)
    return {"status": record.get("status", "not-recorded"),
            "revision": record.get("revision"),
            "lastDetectedAt": record.get("last_detected_at"),
            "resolvedAt": record.get("resolved_at"),
            "resolvedAttemptId": record.get("resolved_attempt_id"),
            "scopeCompatible": compatible}


@router.post("/misconception-opportunities", dependencies=[Depends(require_generation_server)])
async def issue_misconception_opportunities(request: Dict[str, Any], user_context: dict = Depends(get_user_context)):
    store = get_firestore_service()
    scope = await resolve_scope(store, request.get("scope", {}))
    if scope != request.get("scope"):
        return {"opportunity_set_id": None}
    receipt = await store.issue_misconception_opportunity(user_context["student_id"], request)
    return {"opportunity_set_id": receipt}

# Canonical curriculum subject IDs (matches CURRICULUM_SUBJECT_IDS on the frontend)
_CANONICAL_SUBJECTS = {"MATHEMATICS", "LANGUAGE_ARTS", "SCIENCE", "SOCIAL_STUDIES"}

# The curator brief emits freeform subject names ("Mathematics", "Earth Science");
# normalize to the canonical IDs the retrieval matcher scopes by.
_SUBJECT_ALIASES: Dict[str, str] = {
    "math": "MATHEMATICS",
    "mathematics": "MATHEMATICS",
    "language arts": "LANGUAGE_ARTS",
    "language_arts": "LANGUAGE_ARTS",
    "english": "LANGUAGE_ARTS",
    "ela": "LANGUAGE_ARTS",
    "literacy": "LANGUAGE_ARTS",
    "reading": "LANGUAGE_ARTS",
    "writing": "LANGUAGE_ARTS",
    "science": "SCIENCE",
    "biology": "SCIENCE",
    "chemistry": "SCIENCE",
    "physics": "SCIENCE",
    "astronomy": "SCIENCE",
    "engineering": "SCIENCE",
    "social studies": "SOCIAL_STUDIES",
    "social_studies": "SOCIAL_STUDIES",
    "history": "SOCIAL_STUDIES",
    "geography": "SOCIAL_STUDIES",
    "civics": "SOCIAL_STUDIES",
    "economics": "SOCIAL_STUDIES",
}


def _normalize_subject(subject: Optional[str]) -> Optional[str]:
    if not subject:
        return None
    s = subject.strip()
    if s.upper() in _CANONICAL_SUBJECTS:
        return s.upper()
    low = s.lower()
    if low in _SUBJECT_ALIASES:
        return _SUBJECT_ALIASES[low]
    # Substring fallback for compounds like "Earth Science" / "U.S. History"
    for alias, canonical in _SUBJECT_ALIASES.items():
        if alias in low:
            return canonical
    return None


class ObjectiveIn(BaseModel):
    id: str
    text: str
    verb: Optional[str] = None
    # When the lesson was launched from a known curriculum node (e.g. a daily-
    # session block), the objective's subskill is already known. Supplying it
    # lets the resolver skip embedding retrieval entirely — β becomes a keyed
    # read. skill_id is optional; it's derived from subskill_id when absent.
    subskill_id: Optional[str] = None
    skill_id: Optional[str] = None
    # Canonical curriculum grade of this objective ('K'|'1'..'12') when the
    # launch knows it; the lesson's grade_level is the fallback. Needed to
    # resolve the objective's published scope for the delivery packet.
    grade: Optional[str] = None


class CurriculumContextIn(BaseModel):
    """Single known curriculum node for the whole lesson (single-subskill launch
    from the curriculum browser). Applied to every objective that doesn't carry
    its own subskill_id."""
    skill_id: str
    subskill_id: str


class GenerationContextRequest(BaseModel):
    student_id: int
    topic: str
    grade_level: Optional[str] = None
    subject: Optional[str] = None
    objectives: List[ObjectiveIn] = Field(default_factory=list, max_length=12)
    curriculum_context: Optional[CurriculumContextIn] = None
    # The persona (name, interests, last session) is the SAME on every call for a
    # student — it doesn't depend on the objectives. The lesson pipeline fetches
    # it once up front (for the brief greeting), so the objective-resolving call
    # passes include_persona=False to skip a redundant attempt-log read. Defaults
    # True so standalone callers still get it.
    include_persona: bool = True


def _objective_state(
    mapping,
    lifecycle: Optional[Dict[str, Any]],
    competency: Optional[Dict[str, Any]],
    ability: Optional[Dict[str, Any]],
) -> Dict[str, Any]:
    """Assemble one objective's student-state entry from the resolved pieces."""
    gate = int((lifecycle or {}).get("current_gate", 0) or 0)
    retention_state = (lifecycle or {}).get("retention_state", "not_started")
    score = float((competency or {}).get("current_score", 0.0) or 0.0)
    credibility = float((competency or {}).get("credibility", 0.0) or 0.0)
    attempts = int((competency or {}).get("total_attempts", 0) or 0)

    theta = (ability or {}).get("theta")
    p_est: Optional[float] = None
    if theta is not None:
        beta = CalibrationEngine.compute_skill_beta_median(ability)
        p_est = round(
            p_correct(
                float(theta),
                DEFAULT_DISCRIMINATION_PRIOR.a,
                beta,
                DEFAULT_DISCRIMINATION_PRIOR.c,
            ),
            3,
        )

    if attempts == 0 and gate == 0 and theta is None:
        perf = "no recorded attempts — treat as new material"
    else:
        perf = (
            f"mastery gate {gate}/4 ({retention_state}), "
            f"competency {score:.1f}/10 over {attempts} attempts "
            f"(credibility {credibility:.2f})"
        )
        if p_est is not None:
            perf += f", estimated P(correct) at typical item difficulty ≈ {p_est:.0%}"

    summary = f'Maps to "{mapping.subskill_description}" ({mapping.subskill_id}): {perf}.'

    return {
        "tier": "exact",
        "subskillId": mapping.subskill_id,
        "subskillDescription": mapping.subskill_description,
        "skillId": mapping.skill_id,
        "confidence": mapping.confidence,
        "masteryGate": gate,
        "retentionState": retention_state,
        "competencyScore": score,
        "credibility": credibility,
        "totalAttempts": attempts,
        "theta": theta,
        "pCorrect": p_est,
        "summary": summary,
    }


_ABSTAIN_STATE: Dict[str, Any] = {
    "tier": "none",
    "summary": "No confident curriculum match — personalize at grade level only.",
}


class _KnownMapping:
    """Stand-in for a CurriculumRetrievalMatcher result when the subskill is
    already known (curriculum-launched lesson). Exposes the same attributes
    _objective_state reads off a real match, so downstream state assembly is
    identical to the retrieval path — only the embedding lookup is skipped."""

    __slots__ = ("subskill_id", "skill_id", "subskill_description", "confidence")

    def __init__(self, subskill_id: str, skill_id: str, description: str):
        self.subskill_id = subskill_id
        self.skill_id = skill_id
        self.subskill_description = description
        self.confidence = 1.0


def _derive_skill_id(subskill_id: str) -> str:
    """Fallback skill_id from a subskill_id when none is supplied — mirrors the
    frontend's dot-trim (App.tsx handleBlockStart). Fail-soft: a wrong guess
    just yields no competency/ability data (treated as new material), never an
    error."""
    dot = subskill_id.rfind(".")
    return subskill_id[:dot] if dot > 0 else subskill_id


# ---------------------------------------------------------------------------
# Student persona (voice personalization — words, not numbers)
#
# The persona block carries identity/engagement facts the manifest prompt can
# use for FRAMING ONLY: greeting by name, interest theming, "last time you
# worked on..." continuity. It never carries model quantities — difficulty and
# phase weighting stay with the IRT objective states above.
#
# NOTE: the persona comes from the AUTHENTICATED user's profile (Cosmos, via
# user_context) while IRT state is keyed by request.student_id. In production
# these are the same student; in dev they can diverge (test student 1004).
# ---------------------------------------------------------------------------

_RECENT_ATTEMPTS_LIMIT = 50


def _first_name(display_name: Optional[str]) -> Optional[str]:
    """First token of the display name; rejects email-shaped values."""
    if not display_name or "@" in display_name:
        return None
    tokens = display_name.strip().split()
    return tokens[0] if tokens else None


def _parse_ts(value: Any) -> Optional[datetime]:
    if isinstance(value, datetime):
        return value
    if isinstance(value, str):
        try:
            return datetime.fromisoformat(value.replace("Z", "+00:00"))
        except ValueError:
            return None
    return None


def _last_session_from_attempts(attempts: List[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    """Summarize the most recent calendar day of activity from the durable
    attempt log (same docs the evaluations history endpoint reads)."""
    dated = []
    for a in attempts:
        ts = _parse_ts(a.get("timestamp") or a.get("created_at"))
        if ts is not None:
            dated.append((ts, a))
    if not dated:
        return None

    dated.sort(key=lambda pair: pair[0], reverse=True)
    last_day = dated[0][0].date()
    day_attempts = [a for ts, a in dated if ts.date() == last_day]

    successes = 0
    primitive_types: List[str] = []
    played_names: List[str] = []
    for a in day_attempts:
        success = a.get("success")
        if success is None:  # legacy fallback (backend 0-10 scale)
            success = (a.get("score") or 0) >= 8
        if success:
            successes += 1
        prim = a.get("primitive_type")
        if prim and prim not in primitive_types:
            primitive_types.append(prim)
        # A many-activity primitive (agent-canvas) is named by what was played in it: the canvas's title.
        played = a.get("activity_title") or prim
        if played and played not in played_names:
            played_names.append(played)

    count = len(day_attempts)
    success_rate = successes / count if count else 0.0
    prim_text = ", ".join(played_names[:4]) if played_names else "practice activities"
    summary = (
        f"Last session ({last_day.isoformat()}): {count} activities on {prim_text} "
        f"({successes}/{count} successful)."
    )
    return {
        "date": last_day.isoformat(),
        "activityCount": count,
        "successRate": round(success_rate, 3),
        "primitiveTypes": primitive_types,
        "summary": summary,
    }


async def _build_student_persona(
    user_context: Dict[str, Any], firestore, student_id: int
) -> Optional[Dict[str, Any]]:
    """Assemble the voice-personalization persona. Fail-soft: returns None on
    any error or when nothing personally useful exists."""
    try:
        first_name = _first_name(user_context.get("display_name"))
        preferences = user_context.get("preferences") or {}
        onboarding = preferences.get("onboarding") or {}

        # Free-form interests. The Firestore student doc is the store new code
        # writes (set_student_interests / scripts/set_student_interests.py);
        # the Cosmos preferences copy is the legacy fallback and stays until
        # the user_profiles migration. Onboarding collects neither — interests
        # are set per-student by script today.
        try:
            interests = await firestore.get_student_interests(student_id)
        except Exception as e:
            logger.warning(f"[GENERATION_CONTEXT] Interests fetch failed: {e}")
            interests = []
        if not interests:
            interests = preferences.get("interests") or onboarding.get("interests") or []
        interests = [i for i in interests if isinstance(i, str)][:8]

        learning_goals = [g for g in onboarding.get("learningGoals") or [] if isinstance(g, str)]
        learning_styles = [
            s for s in onboarding.get("preferredLearningStyle") or [] if isinstance(s, str)
        ]
        streak = int(user_context.get("current_streak") or 0)

        try:
            attempts = await firestore.get_student_attempts(
                student_id, limit=_RECENT_ATTEMPTS_LIMIT
            )
        except Exception as e:
            logger.warning(f"[GENERATION_CONTEXT] Recent-attempts fetch failed: {e}")
            attempts = []
        last_session = _last_session_from_attempts(attempts or [])

        # Streak/goals alone aren't enough to be worth a prompt block.
        if not first_name and not interests and not last_session:
            return None

        parts = []
        if first_name:
            parts.append(f"Student goes by {first_name}")
        if interests:
            parts.append(f"interests: {', '.join(interests)}")
        if streak >= 2:
            parts.append(f"on a {streak}-day learning streak")
        if last_session:
            parts.append(last_session["summary"])

        return {
            "firstName": first_name,
            "interests": interests,
            "learningGoals": learning_goals,
            "preferredLearningStyles": learning_styles,
            "currentStreak": streak,
            "lastSession": last_session,
            "summary": ". ".join(parts) + ".",
        }
    except Exception as e:
        logger.warning(f"[GENERATION_CONTEXT] Persona build failed (continuing without): {e}")
        return None


@router.post("/generation-context")
async def get_generation_context(
    request: GenerationContextRequest,
    user_context: dict = Depends(get_user_context),
    competency_service=Depends(get_competency_service),
    mapping_service=Depends(get_curriculum_mapping_service),
):
    """Resolve lesson objectives to curriculum subskills and return the
    student's state on each, plus a voice persona (name, interests, last
    session) for prompt framing. Fail-soft: always 200; `available: false`
    means the caller should generate without personalization. A usable persona
    alone makes the context available even when no objective resolves."""
    firestore = get_firestore_service()
    try:
        subject_id = _normalize_subject(request.subject)
        # Skip the persona build (and its attempt-log read) when the caller
        # already has it — see include_persona on the request model.
        persona = (
            await _build_student_persona(user_context, firestore, request.student_id)
            if request.include_persona
            else None
        )
        base: Dict[str, Any] = {
            "available": persona is not None,
            "studentId": str(request.student_id),
            "subject": subject_id,
            "studentProfile": persona,
            "objectives": [],
            "learningObservations": None,
        }
        if not request.objectives:
            base["reason"] = "no_objectives"
            return base
        if subject_id is None:
            base["reason"] = "no_subject_scope"
            return base

        # 1. Resolve each objective to a curriculum subskill.
        #    Curriculum-launched lessons already KNOW the subskill (from the
        #    browser or a daily-session block), so they skip embedding retrieval
        #    entirely — β becomes a keyed read below. Only free-form objectives
        #    (no known id) hit the matcher, which stays SEQUENTIAL: its lazy
        #    client and per-(subject,grade) embed cache aren't safe under
        #    concurrent first calls (racing them GC's a client mid-request and
        #    duplicates the warm-up). After warm-up each match is ~100ms.
        ctx = request.curriculum_context
        mappings = []
        for obj in request.objectives:
            known_subskill = obj.subskill_id or (ctx.subskill_id if ctx else None)
            if known_subskill:
                known_skill = (
                    obj.skill_id
                    or (ctx.skill_id if ctx else None)
                    or _derive_skill_id(known_subskill)
                )
                # obj.text is the subskill description on every curriculum-
                # launched path (browser/block/group), so it's a faithful label.
                mappings.append(_KnownMapping(known_subskill, known_skill, obj.text))
                continue
            try:
                mappings.append(
                    await mapping_service.retrieval_matcher.match(
                        subject=subject_id,
                        grade_level=request.grade_level,
                        query_text=f"{obj.text}. Topic: {request.topic}",
                        primitive_type=f"objective:{obj.id}",
                    )
                )
            except Exception as e:
                logger.warning(f"[GENERATION_CONTEXT] Resolution failed for {obj.id}: {e}")
                mappings.append(None)

        # 2. Batch the mastery reads, then fetch competency + ability per
        #    resolved node concurrently.
        resolved_subskills = list({m.subskill_id for m in mappings if m})
        lifecycles: Dict[str, Optional[Dict[str, Any]]] = {}
        active_misconceptions: Dict[str, Dict[str, Any]] = {}
        if resolved_subskills:
            lifecycles, active_misconceptions = await asyncio.gather(
                firestore.get_mastery_lifecycles_batch(
                    request.student_id, resolved_subskills
                ),
                firestore.get_active_misconceptions(
                    request.student_id, resolved_subskills
                ),
            )
        else:
            # Primitive-scoped diagnoses also apply in explore mode, where no
            # curriculum objective may resolve. Keep this as one session read.
            active_misconceptions = await firestore.get_active_misconceptions(
                request.student_id
            )

        async def _state_for(mapping):
            if mapping is None:
                return dict(_ABSTAIN_STATE)
            try:
                comp, ability = await asyncio.gather(
                    competency_service.get_competency(
                        student_id=request.student_id,
                        subject=subject_id,
                        skill_id=mapping.skill_id,
                        subskill_id=mapping.subskill_id,
                    ),
                    firestore.get_student_ability(request.student_id, mapping.skill_id),
                )
            except Exception as e:
                logger.warning(
                    f"[GENERATION_CONTEXT] State fetch failed for {mapping.subskill_id}: {e}"
                )
                comp, ability = None, None
            return _objective_state(
                mapping, lifecycles.get(mapping.subskill_id), comp, ability
            )

        states = await asyncio.gather(*[_state_for(m) for m in mappings])

        # Signed delivery packet: each resolved objective's canonical published
        # scope (lineage + live publication, resolved here and nowhere else) and
        # the owner's deliverable hypotheses. The generation server verifies the
        # signature and joins per task; without a configured key no packet is
        # issued and generation stays unadapted.
        learning_observations_out = None
        try:
            scopes: List[Dict[str, Any]] = []
            for obj, mapping in zip(request.objectives, mappings):
                if mapping is None or any(s["subskillId"] == mapping.subskill_id for s in scopes):
                    continue
                published = await resolve_scope(firestore, {
                    "subject": subject_id, "grade": obj.grade or request.grade_level,
                    "skill_id": mapping.skill_id, "subskill_id": mapping.subskill_id})
                scope = {"subskillId": mapping.subskill_id, "skillId": mapping.skill_id, "published": published}
                # The objective's unit, so attempt notes filed under a neighbouring subskill can be offered.
                try:
                    home = await note_home(firestore, mapping_service.curriculum_service, subject_id, mapping.subskill_id)
                    if home:
                        scope["unitId"] = home["unit_id"]
                        scope["unitSkillId"] = home["skill_id"]
                except Exception as e:
                    logger.warning(f"[GENERATION_CONTEXT] Unit lookup failed for {mapping.subskill_id}: {e}")
                scopes.append(scope)
            packet = await delivery_packet(firestore, active_misconceptions, scopes, request.student_id)
            # Attempt notes (app/services/attempt_notes.py) for the lesson's units ride the same signed packet.
            try:
                notes = packet_notes(await firestore.get_attempt_notes(
                    request.student_id, [s.get("unitId") for s in scopes]), subject_id)
                if notes:
                    packet["notes"] = notes
            except Exception as e:
                logger.warning(f"[GENERATION_CONTEXT] Attempt notes unavailable: {e}")
            # Component tallies (app/services/component_mastery.py) ride the same signed packet: a generator may
            # draw items toward a weak component inside a lesson already chosen. A read failure only drops them.
            try:
                components = packet_components(await firestore.list_component_mastery(request.student_id))
                if components:
                    packet["components"] = components
            except Exception as e:
                logger.warning(f"[GENERATION_CONTEXT] Component tallies unavailable: {e}")
            payload = json.dumps(packet, separators=(",", ":"), ensure_ascii=False)
            signature = sign_learning_observations(payload)
            if signature:
                learning_observations_out = {"payload": payload, "signature": signature}
        except Exception as e:
            # A packet failure costs adaptation for one lesson, never personalization or the lesson.
            logger.warning(f"[GENERATION_CONTEXT] Learning-observation packet unavailable: {e}")

        objectives_out = []
        for obj, mapping, state in zip(request.objectives, mappings, states):
            entry = {"objectiveId": obj.id, "objectiveText": obj.text}
            entry.update(state)
            objectives_out.append(entry)

        misconceptions_out = [
            {
                # Server-delivered hypotheses have a private signed read. The
                # frontend gets status/scope only, never private stored prose.
                "text": "" if is_server_delivered(item) else item.get("misconception_text"),
                "detectedAt": item.get("last_detected_at"),
                "sourceAttemptId": item.get("source_attempt_id"),
                "primitiveType": item.get("primitive_type"),
                "scope": item.get("scope"),
                "skillId": item.get("skill_id"),
                "subskillId": item.get("subskill_id"),
                "misconceptionKey": item.get("misconception_key") or key,
                "misconceptionId": item.get("misconception_id"),
            }
            for key, item in active_misconceptions.items()
            if item.get("primitive_type") and item.get("scope")
        ]

        # 3. Factual overall summary — posture guidance lives in the manifest
        #    prompt template, not here.
        resolved = [o for o in objectives_out if o["tier"] == "exact"]
        p_values = [o["pCorrect"] for o in resolved if o.get("pCorrect") is not None]
        parts = [
            f"{len(resolved)} of {len(objectives_out)} objectives resolved to curriculum subskills."
        ]
        if p_values:
            parts.append(
                f"Mean estimated P(correct) across resolved objectives: "
                f"{sum(p_values) / len(p_values):.0%}."
            )
        new_count = sum(
            1 for o in resolved if o.get("totalAttempts", 0) == 0 and o.get("theta") is None
        )
        if new_count:
            parts.append(f"{new_count} resolved objective(s) are new material for this student.")

        logger.info(
            f"[GENERATION_CONTEXT] student={request.student_id} subject={subject_id} "
            f"grade={request.grade_level!r}: {len(resolved)}/{len(objectives_out)} resolved"
        )

        return {
            "available": True,
            "studentId": str(request.student_id),
            "subject": subject_id,
            "gradeLevel": request.grade_level,
            "overallSummary": " ".join(parts),
            "studentProfile": persona,
            "objectives": objectives_out,
            "activeMisconceptions": misconceptions_out,
            "learningObservations": learning_observations_out,
        }

    except Exception as e:
        logger.error(f"[GENERATION_CONTEXT] Failed for student {request.student_id}: {e}")
        return {
            "available": False,
            "studentId": str(request.student_id),
            "reason": "internal_error",
            "objectives": [],
        }


# =============================================================================
# Misconception Loop — S3 transport (PRD_MISCONCEPTION_LOOP.md)
# =============================================================================
# The frontend distiller (S2) POSTs a diagnosed misconception here after the
# submission round-trip has already resolved — fire-and-forget, so this endpoint
# must never grow LLM calls or block on anything slow. Backend's role is store
# only; diagnosis happens at the point of primitive.


@router.get("/learning-observations")
async def learning_observations(user_context: dict = Depends(get_user_context)):
    """Owner-only projection for the frontend profile. No hypothesis or receipt IDs."""
    store = get_firestore_service()
    observations = []
    legacy_count = 0
    for snapshot in store._misconceptions_subcollection(user_context["student_id"]).limit(100).stream():
        record = snapshot.to_dict()
        if not record.get("learning_observation"):
            legacy_count += 1
            continue  # Legacy diagnoses have no inspectable problem/phase packet.
        observations.append(project_misconception_observation(snapshot.id, record))
    for record_id, record in await store.get_response_observations(user_context['student_id']):
        observations.append(project_response_observation(record_id, record))
    observations.sort(key=lambda row: row.get('updatedAt') or '', reverse=True)
    return {"observations": observations, "legacyCount": legacy_count}


@router.post('/learning-observations')
async def record_learning_observation(request: ResponseObservationIn,
                                      user_context: dict = Depends(get_user_context)):
    """Authenticated owner storage; no learner ID, status or grade result accepted."""
    store = get_firestore_service()
    if store is None or user_context.get('student_id') is None:
        return {'stored': False, 'reason': 'unavailable'}
    try:
        record_id = await store.save_response_observation(int(user_context['student_id']), request.model_dump())
        return {'stored': True, 'observationId': 'response:' + record_id}
    except Exception:
        logger.exception('Learning observation storage failed')
        return {'stored': False, 'reason': 'internal_error'}


@router.post('/attempt-notes')
async def record_attempt_note(request: AttemptNoteIn, user_context: dict = Depends(get_user_context),
                              mapping_service=Depends(get_curriculum_mapping_service)):
    """Store one attempt's note under its published unit / skill / subskill. Owner from auth; no model call."""
    store = get_firestore_service()
    if store is None or user_context.get('student_id') is None:
        return {'stored': False, 'reason': 'unavailable'}
    try:
        subject = _normalize_subject(request.subject) or request.subject
        home = await note_home(store, mapping_service.curriculum_service, subject, request.subskill_id)
        if not home:
            return {'stored': False, 'reason': 'no-curriculum-home'}
        grade = store.normalize_grade_code(request.grade)
        await store.save_attempt_note(int(user_context['student_id']),
            note_record(request.model_dump(), home, subject, '' if grade == 'UNKNOWN' else grade))
        return {'stored': True, **home}
    except Exception:
        logger.exception('Attempt note storage failed')
        return {'stored': False, 'reason': 'internal_error'}


class NamedMisconceptionEventIn(BaseModel):
    model_config = {"extra": "forbid"}
    # Id from the frontend registry. Opaque here: stored and matched, never interpreted.
    misconception_id: str = Field(..., min_length=1, max_length=80, pattern=r"^[a-z0-9.-]+$")
    # 'shown': the learner made the move that idea produces. 'passed': a first-try pass on a problem built to test it.
    event: Literal["shown", "passed"]
    # Which content and problem gave the evidence. Opaque; two passes must come from different sources.
    source: str = Field(..., min_length=1, max_length=160)
    primitive_type: str = Field(..., min_length=1, max_length=120, pattern=r"^[a-z0-9-]+$")
    misconception_text: Optional[str] = Field(default=None, max_length=600)
    subskill_id: Optional[str] = None


@router.post("/misconceptions/named")
async def record_named_misconception_event(
    request: NamedMisconceptionEventIn,
    user_context: dict = Depends(get_user_context),
):
    """Evidence about one named misconception from content built to test it. Fail-soft like the other writes."""
    firestore = get_firestore_service()
    student_id = user_context.get("student_id")
    if firestore is None or student_id is None:
        return {"stored": False, "reason": "unavailable"}
    try:
        return await firestore.record_named_misconception_event(
            student_id=int(student_id), misconception_id=request.misconception_id, event=request.event,
            source=request.source, primitive_type=request.primitive_type,
            misconception_text=request.misconception_text, subskill_id=request.subskill_id,
            firebase_uid=user_context.get("firebase_uid"))
    except Exception as e:
        logger.error(f"[MISCONCEPTION] Named event failed for student {student_id}, id {request.misconception_id}: {e}")
        return {"stored": False, "reason": "internal_error"}


class MisconceptionIn(BaseModel):
    model_config = {"extra": "forbid"}
    grade: Optional[str] = None
    subject: Optional[str] = Field(default=None, max_length=120)
    # Relayed catalog declaration (observationDelivery). 'server' commits the
    # hypothesis to a canonical published scope or refuses the write.
    delivery: Optional[Literal["server"]] = None
    primitive_type: str = Field(..., min_length=1, max_length=120, pattern=r"^[a-z0-9-]+$")
    scope: Literal["primitive", "skill"]
    subskill_id: Optional[str] = None
    skill_id: Optional[str] = None
    misconception_text: str = Field(..., min_length=1, max_length=600)
    # Id of a named misconception from the frontend registry. Opaque here: stored and returned, never interpreted.
    misconception_id: Optional[str] = Field(default=None, max_length=80, pattern=r"^[a-z0-9.-]+$")
    confidence: Optional[str] = None      # 'high' | 'medium' (distiller echo)
    evidence_tier: Optional[str] = None   # 'judge' | 'structured' (distiller echo)
    source_attempt_id: str
    learning_observation: Optional[LearningObservationIn] = None


@router.post("/misconceptions")
async def record_misconception(
    request: MisconceptionIn,
    user_context: dict = Depends(get_user_context),
):
    """Store the active misconception for (student, subskill) — one slot,
    overwritten on re-detection. Student identity comes from auth, never the body."""
    firestore = get_firestore_service()
    student_id = user_context.get("student_id")
    if firestore is None or student_id is None:
        # Fail-soft: a dropped write costs one diagnosis, never a submission.
        return {"stored": False, "reason": "unavailable"}

    try:
        # Server-delivered hypotheses are stored against their canonical published
        # scope or not at all; client-supplied ids are cross-checks, never truth.
        scope_context = None
        if request.delivery == "server":
            if request.scope != "skill":
                return {"stored": False, "reason": "skill-scope-required"}
            scope_context = await resolve_scope(firestore, {"subject": _normalize_subject(request.subject),
                "grade": request.grade, "skill_id": request.skill_id, "subskill_id": request.subskill_id})
            if not scope_context:
                return {"stored": False, "reason": "unresolved-canonical-scope"}
        stored = await firestore.add_or_update_misconception(
            student_id=int(student_id),
            primitive_type=request.primitive_type,
            scope=request.scope,
            skill_id=(
                (scope_context["skill_id"] if scope_context else request.skill_id or _derive_skill_id(request.subskill_id))
                if request.scope == "skill" and request.subskill_id
                else None
            ),
            subskill_id=request.subskill_id,
            misconception_text=request.misconception_text,
            misconception_id=request.misconception_id,
            source_attempt_id=request.source_attempt_id,
            confidence=request.confidence,
            evidence_tier=request.evidence_tier,
            firebase_uid=user_context.get("firebase_uid"),
            **({"scope_context": scope_context} if scope_context else {}),
            **({"learning_observation": request.learning_observation.model_dump(exclude_none=True)} if request.learning_observation else {}),
        )
        return {
            "stored": True,
            "misconceptionKey": stored.get("misconception_key"),
            "status": stored.get("status"),
        }
    except Exception as e:
        logger.error(
            f"[MISCONCEPTION] Store failed for student {student_id}, "
            f"subskill {request.subskill_id}: {e}"
        )
        return {"stored": False, "reason": "internal_error"}
