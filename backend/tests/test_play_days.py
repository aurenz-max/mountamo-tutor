"""Play days: the endpoints save and serve a child's own log, over an in-memory Firestore doc."""
from types import SimpleNamespace
from unittest.mock import patch

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

# app.dependencies opens a Cosmos client when it is imported.
with patch("azure.cosmos.CosmosClient"):
    from app.api.endpoints import daily_activities
    from app.core.middleware import get_user_context
    from app.db.firestore_service import FirestoreService
    from app.dependencies import get_planning_service


def _merge(into, new):
    for k, v in new.items():
        if isinstance(v, dict):
            _merge(into.setdefault(k, {}), v)
        else:
            into[k] = v


class _Doc:
    def __init__(self):
        self.data = {}

    def get(self):
        return SimpleNamespace(exists=bool(self.data), to_dict=lambda: self.data)

    def set(self, new, merge=False):
        assert merge, "a save must never replace the log"
        _merge(self.data, new)


class _Notes:
    """students/{id}/play_notes: whole documents, read back ordered by one field."""

    def __init__(self):
        self.docs = {}

    def document(self, note_id):
        return SimpleNamespace(set=lambda new: self.docs.__setitem__(note_id, new))

    def order_by(self, field, direction):
        assert direction == "DESCENDING"
        rows = sorted(self.docs.values(), key=lambda d: d[field], reverse=True)
        return SimpleNamespace(limit=lambda n: SimpleNamespace(stream=lambda: [SimpleNamespace(to_dict=lambda d=d: d) for d in rows[:n]]))


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setattr(daily_activities, "settings", SimpleNamespace(ALLOW_ANY_STUDENT_ANALYTICS=False))
    docs, notes = {}, {}
    fs = FirestoreService.__new__(FirestoreService)
    fs._play_days_doc = lambda sid: docs.setdefault(sid, _Doc())
    fs._play_notes = lambda sid: notes.setdefault(sid, _Notes())
    app = FastAPI()
    app.include_router(daily_activities.router)
    app.dependency_overrides[get_user_context] = lambda: {"student_id": 7}
    app.dependency_overrides[get_planning_service] = lambda: SimpleNamespace(firestore=fs)
    return TestClient(app)


def test_start_then_finish_then_another_day(client):
    assert client.get("/play-days/7").json()["days"] == {}
    for day, event, date in [("play-shape-box", "started", "2026-12-12"), ("play-shape-box", "finished", "2026-12-12"),
                             ("play-bone-for-each-dog", "started", "2026-12-13")]:
        assert client.post(f"/play-days/7/{day}", json={"event": event, "date": date}).status_code == 200
    assert client.get("/play-days/7").json()["days"] == {
        "play-shape-box": {"started_on": "2026-12-12", "finished_on": "2026-12-12"},
        "play-bone-for-each-dog": {"started_on": "2026-12-13"},
    }


def test_another_childs_log_is_refused(client):
    assert client.get("/play-days/8").status_code == 403
    assert client.post("/play-days/8/play-shape-box", json={"event": "started", "date": "2026-12-12"}).status_code == 403


@pytest.mark.parametrize("day,body", [
    ("shape.box", {"event": "started", "date": "2026-12-12"}),
    ("play-shape-box", {"event": "won", "date": "2026-12-12"}),
    ("play-shape-box", {"event": "started", "date": "yesterday"}),
])
def test_bad_saves_are_refused(client, day, body):
    assert client.post(f"/play-days/7/{day}", json=body).status_code == 422
    assert client.get("/play-days/7").json()["days"] == {}


def test_a_canvas_keeps_its_latest_result_beside_the_days(client):
    client.post("/play-days/7/play-shape-box", json={"event": "started", "date": "2026-12-12"})
    body = {"date": "2026-12-15", "set": "normal", "of": 4, "solved": 4, "first_try": 2}
    assert client.post("/play-days/7/canvases/how-many-bugs", json=body).status_code == 200
    assert client.post("/play-days/7/canvases/how-many-bugs", json={**body, "date": "2026-12-16", "set": "easy", "first_try": 4}).status_code == 200
    got = client.get("/play-days/7").json()
    assert got["canvases"] == {"how-many-bugs": {"on": "2026-12-16", "set": "easy", "of": 4, "solved": 4, "firstTry": 4}}
    assert got["days"] == {"play-shape-box": {"started_on": "2026-12-12"}}


@pytest.mark.parametrize("canvas,body", [
    ("How_Many", {"date": "2026-12-15", "of": 4, "solved": 4, "first_try": 4}),
    ("how-many-bugs", {"date": "2026-12-15", "set": "hardest", "of": 4, "solved": 4, "first_try": 4}),
    ("how-many-bugs", {"date": "2026-12-15", "of": 40, "solved": 4, "first_try": 4}),
])
def test_bad_canvas_results_are_refused(client, canvas, body):
    assert client.post(f"/play-days/7/canvases/{canvas}", json=body).status_code == 422
    assert client.get("/play-days/7").json()["canvases"] == {}


GAME = {"id": "bedtime-bear", "of": 4, "solved": 4, "clean": 3, "moves": 5, "needed": 4, "wrong": 1,
        "picks": ["bear holds: the ball"], "tells": True, "seconds": 62, "finished": True}
NOTE = {"play": "play-shape-box--words", "title": "Toy Box Day", "on": "2026-12-22", "startedAt": "2026-12-22T01:10:00.000Z",
        "games": [GAME], "finished": True}


def test_play_notes_are_kept_whole_and_read_newest_first(client):
    assert client.get("/play-notes/7").json()["notes"] == []
    assert client.put("/play-notes/7/2026-12-21-a", json={**NOTE, "startedAt": "2026-12-21T01:10:00.000Z"}).status_code == 200
    assert client.put("/play-notes/7/2026-12-22-b", json=NOTE).status_code == 200
    assert client.put("/play-notes/7/2026-12-22-b", json={**NOTE, "reaction": "loved"}).status_code == 200
    notes = client.get("/play-notes/7").json()["notes"]
    assert [(n["id"], n["reaction"]) for n in notes] == [("2026-12-22-b", "loved"), ("2026-12-21-a", None)]
    assert notes[0]["games"] == [GAME]
    assert len(client.get("/play-notes/7?limit=1").json()["notes"]) == 1


def test_another_childs_notes_and_bad_notes_are_refused(client):
    assert client.get("/play-notes/8").status_code == 403
    assert client.put("/play-notes/8/n1", json=NOTE).status_code == 403
    for bad in ({"reaction": "meh"}, {"games": [{**GAME, "picks": ["x" * 121]}]}, {"startedAt": "last night"}):
        assert client.put("/play-notes/7/n1", json={**NOTE, **bad}).status_code == 422
    assert client.get("/play-notes/7").json()["notes"] == []


def test_a_note_keeps_the_child_agents_card(client):
    card = {"watch": "Watch whether she counts each fish once.", "from": "results",
            "lines": [{"problem": "canvas-1", "say": "Touch each fish and count out loud.", "ready": True}]}
    note = {**NOTE, "games": [{**GAME, "card": card}], "ahead": "Counting to five comes next."}
    assert client.put("/play-notes/7/n1", json=note).status_code == 200
    saved = client.get("/play-notes/7").json()["notes"][0]
    assert saved["games"][0]["card"] == card and saved["ahead"] == "Counting to five comes next."
    assert client.put("/play-notes/7/n2", json=NOTE).status_code == 200
    plain = next(n for n in client.get("/play-notes/7").json()["notes"] if n["id"] == "n2")
    assert "card" not in plain["games"][0] and "ahead" not in plain
    bad = {**card, "lines": [{"problem": "canvas-1", "say": "x" * 201}]}
    assert client.put("/play-notes/7/n3", json={**NOTE, "games": [{**GAME, "card": bad}]}).status_code == 422
