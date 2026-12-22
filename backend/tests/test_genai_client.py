"""The backend's one text-model client: who may use OpenAI, and what is sent and read back."""
import asyncio
import json
from pathlib import Path
from types import SimpleNamespace

import httpx
import pytest
from google.genai.types import GenerateContentConfig, Part, Schema

from app.core.config import settings
from app.services import genai_client as g
from app.services import openai_text as o

SCHEMA = Schema(type="OBJECT", required=["score"], properties={
    "score": Schema(type="INTEGER"), "note": Schema(type="STRING"), "kind": Schema(type="STRING", enum=["a", "b"])})


@pytest.fixture(autouse=True)
def openai_on(monkeypatch):
    for k, v in dict(OPENAI_API_KEY="k", LUMINA_LEARNER_AI="openai", LUMINA_CONTENT_AI="openai", LUMINA_HOME_ACCOUNTS="me@home.test,uid-2",
                     OPENAI_ZDR_APPROVED="").items():
        monkeypatch.setattr(settings, k, v)
    g._account.set((None, None))


@pytest.mark.parametrize("token,want", [
    ({"uid": "u", "email": "me@home.test", "email_verified": True}, "openai"),
    ({"uid": "u", "email": "me@home.test"}, "gemini"),
    ({"uid": "uid-2"}, "openai"),
    ({"uid": "u", "email": "other@family.test", "email_verified": True}, "gemini"),
    ({}, "gemini"),
])
def test_only_the_home_accounts_reach_openai_with_learner_data(token, want):
    g.set_ai_account(token)
    assert g.text_provider() == want


def test_every_account_after_zero_retention_and_none_when_switched_off(monkeypatch):
    monkeypatch.setattr(settings, "OPENAI_ZDR_APPROVED", "yes")
    assert g.text_provider() == "openai"
    monkeypatch.setattr(settings, "LUMINA_LEARNER_AI", "gemini")
    assert g.text_provider() == "gemini"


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
        model="models/gemini-flash-lite-latest", contents=[Part.from_bytes(data=b"x", mime_type="image/png"), "look"], config=config))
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
        asyncio.run(call(model="gemini-flash-latest", contents="hi", config=config))
    assert len(sent) == 1
    assert json.loads(asyncio.run(call(model="gemini-flash-latest", contents="hi", config=config)).text) == [{"score": 1}]


def test_a_conversation_keeps_its_speakers():
    body = o.build_request("gemini-2.5-pro", [{"role": "user", "parts": [{"text": "a"}]}, {"role": "model", "parts": [{"text": "b"}]}],
                           SimpleNamespace(system_instruction="be kind", temperature=0.7))
    assert [(m["role"], m["content"][0]["type"]) for m in body["input"]] == [("user", "input_text"), ("assistant", "output_text")]
    assert body["instructions"] == "be kind" and "temperature" not in body


def test_the_curriculum_service_carries_the_same_translator():
    other = Path(__file__).resolve().parents[2] / "curriculum-authoring-service/app/services/openai_text.py"
    assert other.read_text(encoding="utf-8") == Path(o.__file__).read_text(encoding="utf-8")
