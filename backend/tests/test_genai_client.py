"""The backend's one text-model client: who may use OpenAI, and what is sent and read back."""
import asyncio
import json
from pathlib import Path
from types import SimpleNamespace

import httpx
import pytest
from app.services.ai_types import GenerateContentConfig, Part, Schema

from app.core.config import settings
from app.services import genai_client as g
from app.services import openai_text as o
from app.services.ai_provider import LearnerDataNotAllowed, openai_allowed_for

SCHEMA = Schema(type="OBJECT", required=["score"], properties={
    "score": Schema(type="INTEGER"), "note": Schema(type="STRING"), "kind": Schema(type="STRING", enum=["a", "b"])})


@pytest.fixture(autouse=True)
def openai_on(monkeypatch):
    for k, v in dict(OPENAI_API_KEY="k", LUMINA_HOME_ACCOUNTS="me@home.test,uid-2",
                     OPENAI_ZDR_APPROVED="").items():
        monkeypatch.setattr(settings, k, v)
    g._account.set((None, None))


@pytest.mark.parametrize("token,sent", [
    ({"uid": "u", "email": "me@home.test", "email_verified": True}, True),
    ({"uid": "u", "email": "me@home.test"}, False),
    ({"uid": "uid-2"}, True),
    ({"uid": "u", "email": "other@family.test", "email_verified": True}, False),
    ({}, False),
])
def test_only_the_home_accounts_send_learner_data(monkeypatch, token, sent):
    g.set_ai_account(token)
    out = _fake(monkeypatch, _said({"score": 1, "note": None, "kind": None}))
    call = g.ai_client().aio.models.generate_content(model="smart", contents="hi", config=GenerateContentConfig(response_schema=SCHEMA))
    if sent:
        asyncio.run(call)
    else:
        with pytest.raises(LearnerDataNotAllowed):
            asyncio.run(call)
    assert len(out) == (1 if sent else 0)


def test_every_account_after_zero_retention(monkeypatch):
    monkeypatch.setattr(settings, "OPENAI_ZDR_APPROVED", "yes")
    assert openai_allowed_for(None, None)


def _fake(monkeypatch, *replies):
    sent, queue = [], list(replies)

    def handler(request):
        sent.append(json.loads(request.content))
        status, body = queue.pop(0)
        return httpx.Response(status, json=body)
    real = httpx.AsyncClient
    monkeypatch.setattr(o.httpx, "AsyncClient", lambda **_: real(transport=httpx.MockTransport(handler)))

    async def no_wait(_):
        return None
    monkeypatch.setattr(o.asyncio, "sleep", no_wait)
    return sent


def _said(value):
    return 200, {"output": [{"type": "message", "content": [{"type": "output_text", "text": json.dumps(value)}]}], "usage": {"input_tokens": 5}}


def test_a_call_is_translated_and_its_empty_optional_fields_are_removed(monkeypatch):
    g.set_ai_account({"uid": "uid-2"})
    sent = _fake(monkeypatch, (500, {"error": {"message": "busy"}}), _said({"score": 3, "note": None, "kind": "a"}))
    config = GenerateContentConfig(response_mime_type="application/json", response_schema=SCHEMA, temperature=0.6, max_output_tokens=100)
    r = asyncio.run(g.ai_client().aio.models.generate_content(
        model="models/fast", contents=[Part.from_bytes(data=b"x", mime_type="image/png"), "look"], config=config))
    assert json.loads(r.text) == json.loads(r.candidates[0].content.parts[0].text) == {"score": 3, "kind": "a"}
    body = sent[1]
    assert (body["store"], body["model"], body["temperature"], body["max_output_tokens"]) == (False, o.FAST, 0.6, 100)
    assert [c["type"] for c in body["input"][0]["content"]] == ["input_image", "input_text"]
    schema = body["text"]["format"]["schema"]
    assert schema["required"] == ["score", "note", "kind"]
    assert schema["properties"]["kind"] == {"type": ["string", "null"], "enum": ["a", "b", None]}


def test_an_empty_account_is_not_retried_and_a_list_answer_comes_back_as_a_list(monkeypatch):
    g.set_ai_account({"uid": "uid-2"})
    sent = _fake(monkeypatch, (429, {"error": {"message": "no money", "code": "insufficient_quota"}}), _said({"value": [{"score": 1, "note": None, "kind": None}]}))
    call = g.ai_client().aio.models.generate_content
    config = GenerateContentConfig(response_schema=Schema(type="ARRAY", items=SCHEMA))
    with pytest.raises(o.OpenAIError):
        asyncio.run(call(model="smart", contents="hi", config=config))
    assert len(sent) == 1
    assert json.loads(asyncio.run(call(model="smart", contents="hi", config=config)).text) == [{"score": 1}]


def test_a_conversation_keeps_its_speakers():
    body = o.build_request("gemini-2.5-pro", [{"role": "user", "parts": [{"text": "a"}]}, {"role": "model", "parts": [{"text": "b"}]}],
                           SimpleNamespace(system_instruction="be kind", temperature=0.7))
    assert [(m["role"], m["content"][0]["type"]) for m in body["input"]] == [("user", "input_text"), ("assistant", "output_text")]
    assert body["instructions"] == "be kind" and "temperature" not in body


@pytest.mark.parametrize("name", ["openai_text.py", "ai_types.py"])
def test_the_curriculum_service_carries_the_same_translator(name):
    other = Path(__file__).resolve().parents[2] / "curriculum-authoring-service/app/services" / name
    assert other.read_text(encoding="utf-8") == Path(o.__file__).with_name(name).read_text(encoding="utf-8")
