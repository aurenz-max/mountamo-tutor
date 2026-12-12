"""Named misconception evidence: passes on different problems resolve every record holding the id."""
from app.db.firestore_service import NAMED_PASSES_TO_RESOLVE, named_pass_updates
from app.api.endpoints.student_profile import NamedMisconceptionEventIn
import pytest
from pydantic import ValidationError

ID = "place.digit-face-value"


def test_one_pass_is_held_and_two_different_problems_resolve():
    active = {"named::" + ID: {"misconception_id": ID}, "ten-frame::S1": {"misconception_id": ID}, "other": {"misconception_id": "x.y"}}
    first = named_pass_updates(active, ID, "canvas:digit-value#5", "t1")
    assert set(first) == {"named::" + ID, "ten-frame::S1"}
    assert all("status" not in u for u in first.values())
    for key, update in first.items():
        active[key].update(update)
    again = named_pass_updates(active, ID, "canvas:digit-value#5", "t2")
    assert all("status" not in u for u in again.values()), "the same problem twice is one pass"
    second = named_pass_updates(active, ID, "canvas:digit-value#1", "t3")
    assert NAMED_PASSES_TO_RESOLVE == 2
    assert all(u["status"] == "resolved" and u["resolved_by"] == "named-pass" and u["resolved_at"] == "t3" for u in second.values())


def test_a_pass_for_an_id_the_learner_does_not_hold_changes_nothing():
    assert named_pass_updates({"k": {"misconception_id": "x.y"}}, ID, "s", "t") == {}


def test_the_request_refuses_a_bad_id_or_event():
    NamedMisconceptionEventIn(misconception_id=ID, event="shown", source="canvas:digit-value#1", primitive_type="agent-canvas")
    for bad in ({"misconception_id": "Bad Id!"}, {"event": "cleared"}):
        with pytest.raises(ValidationError):
            NamedMisconceptionEventIn(**{"misconception_id": ID, "event": "shown", "source": "s", "primitive_type": "agent-canvas", **bad})
