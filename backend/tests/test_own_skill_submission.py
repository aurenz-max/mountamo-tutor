"""A play game (`own_skill`) is kept as evidence: no subskill is guessed for it and no mastery number moves."""
import asyncio
from unittest.mock import AsyncMock, MagicMock

from app.schemas.problem_submission import ProblemSubmission
from app.services.competency import CompetencyService
from app.services.submission_service import SubmissionService

TRY = {"about": ["letter:name:K", "game:letter-names-keh"], "ask": "name", "letter": "K", "by": "picked", "right": True}


def _submit(own_skill):
    firestore, mapper = AsyncMock(), MagicMock()
    mapper.subject_for_primitive.return_value = None
    mapper.resolve_by_retrieval = AsyncMock(return_value=MagicMock(
        skill_id="S", subskill_id="S-1", subject="LANGUAGE_ARTS", skill_description="", subskill_description="",
        unit_id="U", unit_title="", confidence=0.9, resolved_by="retrieval"))
    mapper.curriculum_service.get_subskill_metadata = AsyncMock(return_value=None)
    firestore.apply_competency_eval.return_value = {"student_id": 990041}
    competency = CompetencyService()
    competency.cosmos_db = None
    competency.firestore_service = firestore
    movers = {}
    for name, call in {"calibration_engine": "process_submission", "mastery_lifecycle_engine": "process_eval_result",
                       "learner_state_service": "submit"}.items():
        setattr(competency, name, MagicMock())
        movers[name] = AsyncMock(return_value={})
        setattr(getattr(competency, name), call, movers[name])
    competency.mastery_lifecycle_engine.update_global_pass_rate = AsyncMock()
    movers["competency"] = firestore.apply_competency_eval
    service = SubmissionService(review_service=None, competency_service=competency, firestore_service=firestore,
                                curriculum_mapping_service=mapper)
    submission = ProblemSubmission(
        subject="auto", skill_id="free-form", subskill_id="free-form", canvas_used=False,
        problem={"problem_type": "lumina_primitive", "id": "a1", "primitive_type": "agent-canvas",
                 "activity_id": "letter-names-keh", "activity_title": "Letter Names: K, E, H"},
        primitive_response={"pre_evaluated": True, "success": True, "score": 100, "eval_mode": "default",
                            "metrics": {"type": "agent-canvas", "partTries": [TRY]}},
        lesson_context={"topic": "Letter Names", "grade_level": "preschool", "curriculum_subject": "LANGUAGE_ARTS",
                        "id_source": "free-form", **({"own_skill": True} if own_skill else {})})
    result = asyncio.run(service.handle_submission(
        submission, {"firebase_uid": "u", "student_id": 990041, "email": "synthetic@example.test"}))
    return result, firestore, mapper, movers


def test_a_play_game_is_saved_and_moves_nothing():
    result, firestore, mapper, movers = _submit(own_skill=True)
    mapper.resolve_by_retrieval.assert_not_called()
    saved = firestore.save_attempt.await_args.kwargs
    assert saved["subskill_id"] == "agent-canvas_subskill" and saved["additional_data"]["activity_id"] == "letter-names-keh"
    assert saved["additional_data"]["part_tries"] == [TRY]
    assert [name for name, m in movers.items() if m.await_count] == []
    assert result.competency["evidence_only"] is True
    assert result.review["subskill_description"] == ""


def test_other_free_form_work_is_still_mapped_and_counted():
    _, firestore, mapper, movers = _submit(own_skill=False)
    mapper.resolve_by_retrieval.assert_awaited_once()
    assert firestore.save_attempt.await_args.kwargs["subskill_id"] == "S-1"
    assert [name for name, m in movers.items() if not m.await_count] == []


def test_the_review_is_saved_to_firestore_with_its_attempt():
    """There is no CosmosDB service here: the save must not depend on it."""
    _, firestore, _, _ = _submit(own_skill=False)
    review = firestore.save_problem_review.await_args.kwargs
    assert review["attempt_id"] and review["attempt_id"] == firestore.save_attempt.await_args.kwargs["attempt_id"]
