"""Children of one login: each has a student record of their own, and no login reaches another's child."""
from types import SimpleNamespace
from unittest.mock import patch

import pytest
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

# app.dependencies opens a Cosmos client when it is imported.
with patch("azure.cosmos.CosmosClient"):
    from app.api.endpoints import children
    from app.api.endpoints.auth import verify_firebase_token
    from app.core import middleware
    from app.db.cosmos_db import CosmosDBService
    from app.dependencies import get_firestore_service
    from app.services.user_profiles import user_profiles_service


class _Mappings:
    """The student_mappings container: queries by partition, one of each email per partition."""

    def __init__(self):
        self.docs = {}

    def query_items(self, query, parameters=None, partition_key=None, enable_cross_partition_query=False):
        if "MAX(" in query:
            return [max((d["student_id"] for d in self.docs.values()), default=None)]
        return [dict(d) for d in self.docs.values() if d["firebase_uid"] == partition_key and d["active"]]

    def create_item(self, body):
        assert not any(d["firebase_uid"] == body["firebase_uid"] and d["email"] == body["email"] for d in self.docs.values())
        return self.upsert_item(body)

    def upsert_item(self, body):
        self.docs[body["id"]] = dict(body)
        return dict(body)


class _Firestore:
    def __init__(self):
        self.child, self.grades = {}, {}

    async def get_play_child(self, sid):
        return self.child.get(sid, {})

    async def set_play_child(self, sid, name, play_start, reads=None):
        self.child[sid] = {"name": name, "play_start": play_start, "reads": reads}

    async def set_student_grade_level(self, sid, grade):
        self.grades[sid] = grade
        return True


@pytest.fixture
def world(monkeypatch):
    cosmos = CosmosDBService.__new__(CosmosDBService)
    cosmos.student_mappings = _Mappings()
    firestore, who = _Firestore(), {"uid": "parent-1"}

    async def no_profile(uid):
        return SimpleNamespace(dict=lambda: {}, grade_level="3rd", total_xp=5, current_streak=1, badges=[], preferences={"a": 1})

    monkeypatch.setattr(user_profiles_service, "get_user_profile", no_profile)
    monkeypatch.setattr(middleware, "get_cosmos_db_service", lambda: cosmos)
    app = FastAPI()
    app.include_router(children.router, prefix="/api/children")

    @app.get("/me")
    async def me(ctx: dict = Depends(middleware.get_user_context)):
        return ctx

    app.dependency_overrides[verify_firebase_token] = lambda: {"uid": who["uid"], "email": f"{who['uid']}@example.com", "name": "Pat Parent"}
    app.dependency_overrides[children.get_cosmos_db_service] = lambda: cosmos
    app.dependency_overrides[get_firestore_service] = lambda: firestore
    return SimpleNamespace(client=TestClient(app), firestore=firestore, who=who)


def test_a_child_gets_a_record_of_their_own_and_the_header_answers_as_them(world):
    c = world.client
    own = c.get("/me").json()["student_id"]
    assert c.get("/api/children").json()["children"] == [{"student_id": own, "name": None, "play_start": None, "reads": None, "own": True}]
    ben = c.post("/api/children", json={"name": "  Ben  B ", "play_start": "age-4"}).json()
    cy = c.post("/api/children", json={"name": "Cy"}).json()
    assert ben["name"] == "Ben B" and len({own, ben["student_id"], cy["student_id"]}) == 3
    assert world.firestore.grades == {ben["student_id"]: "K", cy["student_id"]: "K"}

    me = c.get("/me", headers={"X-Lumina-Child": str(ben["student_id"])}).json()
    assert (me["student_id"], me["own_student_id"], me["display_name"]) == (ben["student_id"], own, "Ben B")
    # The login's own grade and interests are not the child's.
    assert me["grade_level"] is None and me["preferences"] == {}
    # Without the header, and with the login's own id in it, nothing changes.
    for headers in ({}, {"X-Lumina-Child": str(own)}):
        me = c.get("/me", headers=headers).json()
        assert (me["student_id"], me["display_name"], me["grade_level"]) == (own, "Pat Parent", "3rd")


def test_another_logins_child_is_refused(world):
    c = world.client
    c.get("/me")
    ben = c.post("/api/children", json={"name": "Ben"}).json()["student_id"]
    world.who["uid"] = "parent-2"
    other_own = c.get("/me").json()["student_id"]
    assert c.get("/me", headers={"X-Lumina-Child": str(ben)}).status_code == 403
    assert c.put(f"/api/children/{ben}", json={"name": "Mine"}).status_code == 403
    assert [x["student_id"] for x in c.get("/api/children").json()["children"]] == [other_own]


def test_a_child_can_be_renamed_and_moved_to_another_start(world):
    c = world.client
    own = c.get("/me").json()["student_id"]
    ben = c.post("/api/children", json={"name": "Ben", "play_start": "age-3"}).json()["student_id"]
    c.put(f"/api/children/{ben}", json={"name": "Benny", "play_start": "ready-for-k"})
    c.put(f"/api/children/{own}", json={"name": "Ada", "play_start": "age-3"})
    assert c.get("/api/children").json()["children"] == [
        {"student_id": own, "name": "Ada", "play_start": "age-3", "reads": None, "own": True},
        {"student_id": ben, "name": "Benny", "play_start": "ready-for-k", "reads": None, "own": False},
    ]


def test_a_grown_up_sets_what_a_child_reads(world):
    c = world.client
    own = c.get("/me").json()["student_id"]
    ben = c.post("/api/children", json={"name": "Ben", "reads": "letters"}).json()
    assert ben["reads"] == "letters"
    c.put(f"/api/children/{ben['student_id']}", json={"name": "Ben", "reads": "some words"})
    c.put(f"/api/children/{own}", json={"name": "Ada", "reads": "not yet"})
    got = {x["student_id"]: x["reads"] for x in c.get("/api/children").json()["children"]}
    assert got == {own: "not yet", ben["student_id"]: "some words"}
    # Back to "let Lumina work it out".
    c.put(f"/api/children/{own}", json={"name": "Ada", "reads": None})
    assert c.get("/api/children").json()["children"][0]["reads"] is None
    assert c.post("/api/children", json={"name": "Cy", "reads": "fluent"}).status_code == 422


def test_bad_children_and_too_many_are_refused(world):
    c = world.client
    for body in ({"name": "  "}, {"name": "x" * 41}, {"name": "Ben", "play_start": "age-9"}):
        assert c.post("/api/children", json=body).status_code == 422
    codes = [c.post("/api/children", json={"name": f"Kid {i}"}).status_code for i in range(children.MAX_CHILDREN)]
    assert codes == [200] * (children.MAX_CHILDREN - 1) + [409]
