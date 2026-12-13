"""A Lumina submission names what the child played inside a many-activity primitive (agent-canvas: the canvas)."""

from app.services.submission_service import activity_of


def test_activity_is_read_from_the_problem():
    assert activity_of({"primitive_type": "agent-canvas", "activity_id": "bedtime-bear",
                        "activity_title": " Bedtime Bear "}) == {"id": "bedtime-bear", "title": "Bedtime Bear"}


def test_a_live_authored_canvas_has_a_title_and_no_id():
    assert activity_of({"activity_title": "Rocket Count"}) == {"title": "Rocket Count"}


def test_no_activity_on_a_single_activity_primitive():
    assert activity_of({"primitive_type": "ten-frame"}) is None
    assert activity_of({"activity_title": "   ", "activity_id": 7}) is None
    assert activity_of(None) is None
