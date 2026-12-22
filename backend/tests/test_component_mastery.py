"""Component mastery: cleaning a submission's rows and the replay that rebuilds the tallies."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))
sys.path.insert(0, str(Path(__file__).parent.parent / "scripts"))

from app.services.component_mastery import clean_component_evidence, tally_by_kind


def test_valid_rows_pass_and_duplicates_add():
    rows = clean_component_evidence([
        {"kind": "letter_sound", "id": "sh/SH", "attempts": 3, "correct": 2},
        {"kind": "letter_sound", "id": "sh/SH", "attempts": 1, "correct": 1},
        {"kind": "letter_sound", "id": "x/K S", "attempts": 1, "correct": 0},
    ])
    assert rows == [
        {"kind": "letter_sound", "id": "sh/SH", "attempts": 4, "correct": 3},
        {"kind": "letter_sound", "id": "x/K S", "attempts": 1, "correct": 0},
    ]


def test_bad_rows_are_dropped():
    bad = [
        None, "x", {"kind": "Letter", "id": "a", "attempts": 1, "correct": 1},
        {"kind": "letter_sound", "id": "", "attempts": 1, "correct": 1},
        {"kind": "letter_sound", "id": "a" * 41, "attempts": 1, "correct": 1},
        {"kind": "letter_sound", "id": "a\n", "attempts": 1, "correct": 1},
        {"kind": "letter_sound", "id": "a", "attempts": 0, "correct": 0},
        {"kind": "letter_sound", "id": "a", "attempts": 2, "correct": 3},
        {"kind": "letter_sound", "id": "a", "attempts": 1.5, "correct": 1},
        {"kind": "letter_sound", "id": "a", "attempts": True, "correct": True},
        {"kind": "letter_sound", "id": "a", "attempts": 5000, "correct": 1},
    ]
    assert clean_component_evidence(bad) == []
    assert clean_component_evidence(None) == []
    assert clean_component_evidence({"kind": "letter_sound"}) == []


def test_tally_by_kind_groups_rows():
    rows = clean_component_evidence([
        {"kind": "letter_sound", "id": "a/AE", "attempts": 2, "correct": 2},
        {"kind": "math_fact", "id": "7x8", "attempts": 1, "correct": 0},
    ])
    assert tally_by_kind(rows) == {
        "letter_sound": {"a/AE": {"attempts": 2, "correct": 2}},
        "math_fact": {"7x8": {"attempts": 1, "correct": 0}},
    }


def test_replay_rebuilds_the_tallies_in_time_order():
    from backfill_component_mastery import rebuild

    docs = rebuild([
        {"timestamp": "2026-11-10T02:00:00", "component_evidence": [{"kind": "letter_sound", "id": "a/AE", "attempts": 1, "correct": 0}]},
        {"timestamp": "2026-11-10T01:00:00", "component_evidence": [{"kind": "letter_sound", "id": "a/AE", "attempts": 2, "correct": 2}]},
        {"timestamp": "2026-11-10T03:00:00"},
    ])
    assert docs == {"letter_sound": {"kind": "letter_sound", "updated_at": "2026-11-10T02:00:00",
                                     "components": {"a/AE": {"attempts": 3, "correct": 2, "last_at": "2026-11-10T02:00:00"}}}}


def test_packet_components_keeps_every_kind_and_drops_bad_rows():
    from app.services.component_mastery import packet_components
    docs = [
        {"kind": "letter_sound", "components": {
            "s/S": {"attempts": 4, "correct": 3, "last_at": "x"},
            "a/AE": {"attempts": 1, "correct": 2},
            "t/T": {"attempts": True, "correct": 0},
            "": {"attempts": 1, "correct": 1}}},
        {"kind": "some_future_kind", "components": {"7x8": {"attempts": 2, "correct": 1}}},
        {"kind": "Bad Kind", "components": {"x": {"attempts": 1, "correct": 1}}},
        {"kind": "empty", "components": {}},
    ]
    assert packet_components(docs) == {"letter_sound": {"s/S": [4, 3]}, "some_future_kind": {"7x8": [2, 1]}}


def test_mix_ups_are_cleaned_added_and_replayed():
    from backfill_component_mastery import rebuild

    row = {"kind": "letter_sound_pick", "id": "p/P", "attempts": 2, "correct": 0}
    good = {**row, "mixed": {"t": 1, "name p": 1}}
    assert clean_component_evidence([good, {**row, "mixed": {"t": 2}}]) == [{**row, "attempts": 4, "mixed": {"t": 3, "name p": 1}}]
    # A bad mix-up is dropped and the row kept: more than were wrong, not a count, not printable.
    for bad in ({"t": 3}, {"t": True}, {"t": 0}, {"": 1}, {"a\n": 1}, ["t"], {}):
        assert clean_component_evidence([{**row, "mixed": bad}]) == [row]
    assert tally_by_kind(clean_component_evidence([good]))["letter_sound_pick"]["p/P"]["mixed"] == {"t": 1, "name p": 1}
    docs = rebuild([{"timestamp": "2026-12-22T01", "component_evidence": [good]}, {"timestamp": "2026-12-22T02", "component_evidence": [good]}])
    assert docs["letter_sound_pick"]["components"]["p/P"] == {"attempts": 4, "correct": 0, "last_at": "2026-12-22T02", "mixed": {"t": 2, "name p": 2}}


def test_firestore_increments_each_mix_up():
    import asyncio
    from unittest.mock import MagicMock

    from app.db.firestore_service import FirestoreService

    fs, doc = FirestoreService.__new__(FirestoreService), MagicMock()
    fs._component_mastery_subcollection = lambda _sid: MagicMock(document=lambda _kind: doc)
    asyncio.run(fs.apply_component_evidence(7, [{"kind": "letter_name", "id": "b", "attempts": 2, "correct": 1, "mixed": {"d": 1}}], "t"))
    entry = doc.set.call_args.args[0]["components"]["b"]
    assert entry["mixed"]["d"].value == 1 and entry["attempts"].value == 2
    assert doc.set.call_args.kwargs == {"merge": True}


def test_part_tries_are_cleaned():
    from app.services.component_mastery import clean_part_tries

    good = {"ask": "sound", "letter": "p", "by": "picked", "right": False, "picked": "t", "helped": True, "seconds": 7}
    assert clean_part_tries([{**good, "challengeId": "c1", "junk": {"x": 1}}]) == [good]
    assert clean_part_tries([{**good, "picked": "x" * 41, "helped": "yes", "seconds": -1}]) == [{"ask": "sound", "letter": "p", "by": "picked", "right": False}]
    for bad in (None, "x", [None], [{"ask": "sound", "letter": "p"}], [{"ask": "sound", "right": True}], [{"letter": "p", "right": True}]):
        assert clean_part_tries(bad) == []
    assert len(clean_part_tries([good] * 100)) == 40


def test_part_tries_read_back_newest_first_and_only_where_there_are_any():
    import asyncio
    from types import SimpleNamespace
    from unittest.mock import MagicMock

    from app.db.firestore_service import FirestoreService

    docs = [{"id": "3", "timestamp": "t3", "activity_title": "Letter Hunt", "part_tries": [{"ask": "name"}]}, {"id": "2", "timestamp": "t2"},
            {"id": "1", "timestamp": "t1", "primitive_type": "di-letter-sounds", "component_evidence": [{"kind": "letter_sound"}]}]
    query = MagicMock()
    query.order_by.return_value = query.select.return_value = query
    query.limit.side_effect = lambda n: SimpleNamespace(stream=lambda: [SimpleNamespace(to_dict=lambda d=d: d) for d in docs[:n]])
    fs = FirestoreService.__new__(FirestoreService)
    fs._attempts_subcollection = lambda _sid: query
    got = asyncio.run(fs.get_part_tries(7))
    assert [(a["id"], a["game"], len(a["tries"]), len(a["evidence"])) for a in got["attempts"]] == [("3", "Letter Hunt", 1, 0), ("1", None, 0, 1)]
    assert got["more"] is False
    assert asyncio.run(fs.get_part_tries(7, limit=1))["more"] is True


def test_a_labelled_try_is_kept_without_a_letter_or_a_word():
    from app.services.component_mastery import clean_part_tries

    row = {"about": ["number:give:4", "game:fuel-the-rocket"], "asked": "Four fuel balls, please.", "by": "picked", "right": True,
           "moves": 6, "needed": 4, "seconds": 8, "told": True, "outOf": 3, "gave": "in tank: three"}
    assert clean_part_tries([{**row, "challengeId": "1"}]) == [row]
    assert clean_part_tries([{"about": ["letter:name:B", "bad id", 3], "right": False}]) == [{"about": ["letter:name:B"], "right": False}]
    assert clean_part_tries([{"about": ["bad id"], "right": True}, {"about": "number:give:4", "right": True}, {"about": ["number:give:4"]}]) == []
    assert len(clean_part_tries([{**row, "asked": "x" * 900}])[0]["asked"]) == 300


def test_first_responses_keep_only_the_first_answer_to_each_problem():
    from app.services.component_mastery import first_responses

    r = {"itemId": "a", "challenge": "Show 7.", "expected": "7", "observed": "6", "verdict": "corrected", "source": "gesture"}
    rows = [r, {**r, "observed": "7", "verdict": "affirmed"}, {**r, "itemId": "b", "observed": 'Heard: "nine"', "source": "voice", "verdict": "affirmed"}]
    tries = [{"answerExposure": "none"}, {"answerExposure": "full"}, {"response": "nine", "answerExposure": "none", "levers": ["show"]}]
    assert first_responses({"student_work": {"learningResponses": rows, "teachingAttempts": tries}}) == [
        {"item": "a", "asked": "Show 7.", "wanted": "7", "gave": "6", "by": "picked", "right": False},
        {"item": "b", "asked": "Show 7.", "wanted": "7", "gave": "nine", "by": "said", "right": True, "helped": True}]
    for bad in (None, {}, {"student_work": []}, {"student_work": {"learningResponses": ["x", {}]}}):
        assert first_responses(bad) == []


def test_older_attempts_carry_their_first_answers_only_when_asked_for():
    import asyncio
    from types import SimpleNamespace
    from unittest.mock import MagicMock

    from app.db.firestore_service import FirestoreService

    def query(docs):
        q = MagicMock()
        q.order_by.return_value = q.select.return_value = q.where.return_value = q
        q.limit.side_effect = lambda n: SimpleNamespace(stream=lambda: [SimpleNamespace(to_dict=lambda d=d: d) for d in docs[:n]])
        return q

    work = {"learningResponses": [{"itemId": "a", "challenge": "Show 7.", "expected": "7", "observed": "7", "verdict": "affirmed", "source": "gesture"}]}
    attempts = query([{"id": "new", "timestamp": "t2", "part_tries": [{"about": ["number:give:4"], "right": True}]},
                      {"id": "old", "timestamp": "t1", "primitive_type": "ten-frame", "subskill_id": "K-2"}])
    reviews = query([{"attempt_id": "old", "problem_content": {"student_work": work}}])
    fs = FirestoreService.__new__(FirestoreService)
    fs._attempts_subcollection = lambda _sid: attempts
    fs._reviews_subcollection = lambda _sid: reviews
    assert [a["id"] for a in asyncio.run(fs.get_part_tries(7))["attempts"]] == ["new"]
    reviews.order_by.assert_not_called()
    got = asyncio.run(fs.get_part_tries(7, since="t0", responses=True))["attempts"]
    assert [(a["id"], len(a.get("responses", []))) for a in got] == [("new", 0), ("old", 1)]
    assert got[1]["subskill_id"] == "K-2"
    reviews.where.assert_called_with("timestamp", ">=", "t1")
