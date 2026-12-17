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


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setattr(daily_activities, "settings", SimpleNamespace(ALLOW_ANY_STUDENT_ANALYTICS=False))
    docs = {}
    fs = FirestoreService.__new__(FirestoreService)
    fs._play_days_doc = lambda sid: docs.setdefault(sid, _Doc())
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
