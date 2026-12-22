"""The one place the backend makes a text-model client, and where each call picks its company.

Services keep their Gemini-shaped request (`client.aio.models.generate_content(...)`) and read a Gemini-shaped answer. When the
call may use OpenAI, it is sent to the Responses API and turned back, so no service names a company.

  LUMINA_CONTENT_AI=openai   curriculum text with nothing about a child (the embeddings)
  LUMINA_LEARNER_AI=openai   everything else, only for the accounts `ai_provider.openai_allowed_for` lets through. The signed-in
                             account is set by `verify_firebase_token`; work with no signed-in account stays on Gemini until
                             OPENAI_ZDR_APPROVED=yes.
Docs: https://developers.openai.com/api/docs/guides/structured-outputs, .../guides/embeddings
"""
import asyncio
import base64
import json
import logging
import re
from contextvars import ContextVar
from types import SimpleNamespace
from typing import Any, Dict, List, Optional, Tuple

import httpx

from ..core.config import settings
from .ai_provider import openai_allowed_for

logger = logging.getLogger(__name__)

BASE_URL = "https://api.openai.com/v1"
# The larger jobs run on the same model with more thinking: as good as gpt-6.1-terra on 18 lesson activities at a fifth of the price (2026-12-22).
FAST = SMART = "gpt-6-luna"
OPENAI_EMBEDDING_MODEL = "text-embedding-3-large"
RETRIES = 2

_account: ContextVar[Tuple[Optional[str], Optional[str]]] = ContextVar("ai_account", default=(None, None))


def set_ai_account(token: Dict[str, Any]) -> None:
    """The verified Firebase token of this request. An unverified address proves nothing, so then only the uid counts."""
    _account.set((token.get("uid"), token.get("email") if token.get("email_verified") else None))


def _on(name: str) -> bool:
    return str(getattr(settings, name)).strip().lower() == "openai" and bool(settings.OPENAI_API_KEY)


def text_provider() -> str:
    return "openai" if _on("LUMINA_LEARNER_AI") and openai_allowed_for(*_account.get()) else "gemini"


def content_provider() -> str:
    return "openai" if _on("LUMINA_CONTENT_AI") else "gemini"


# ── The request ──────────────────────────────────────────────────────────────

def _plain(value: Any) -> Any:
    return value.model_dump(exclude_none=True, mode="json") if hasattr(value, "model_dump") else value


def strict_schema(schema: Any) -> Tuple[Dict[str, Any], bool]:
    """A Gemini schema in the form strict structured output takes, and whether it could be made strict. Every field becomes
    required; one that was optional may be null, and `drop_absent` takes it out again."""
    strict = True

    def walk(s: Dict[str, Any]) -> Dict[str, Any]:
        nonlocal strict
        kind = str(s.get("type", "")).split(".")[-1].lower()
        out: Dict[str, Any] = {"type": kind} if kind else {}
        for key in ("description", "enum", "minimum", "maximum", "pattern"):
            if s.get(key) is not None:
                out[key] = s[key]
        for snake, camel in (("min_items", "minItems"), ("max_items", "maxItems")):
            v = s.get(snake, s.get(camel))
            if v is not None:
                out[camel] = int(v)
        any_of = s.get("any_of") or s.get("anyOf")
        if any_of:
            out["anyOf"] = [walk(x) for x in any_of]
        if kind == "array":
            out["items"] = walk(s.get("items") or {"type": "string"})
        if kind == "object":
            props = s.get("properties") or {}
            if not props:
                strict = False
                return out
            required = set(s.get("required") or [])
            out["properties"] = {k: walk(v) if k in required else _nullable(walk(v)) for k, v in props.items()}
            out["required"] = list(props)
            out["additionalProperties"] = False
        return _nullable(out) if s.get("nullable") else out

    return walk(_plain(schema)), strict


def _nullable(s: Dict[str, Any]) -> Dict[str, Any]:
    kind = s.get("type")
    if isinstance(kind, list) or not kind:
        return s
    out = {**s, "type": [kind, "null"]}
    if "enum" in out:
        out["enum"] = [*out["enum"], None]
    return out


def drop_absent(value: Any, schema: Any) -> Any:
    """Takes out the nulls that stand for an optional field the model left empty."""
    s = _plain(schema) or {}
    if isinstance(value, list):
        return [drop_absent(v, s.get("items")) for v in value]
    if not isinstance(value, dict):
        return value
    props, required = s.get("properties") or {}, set(s.get("required") or [])
    return {k: drop_absent(v, props.get(k)) for k, v in value.items()
            if v is not None or k in required or (_plain(props.get(k)) or {}).get("nullable")}


def _content(part: Any, role: str) -> Dict[str, Any]:
    if isinstance(part, str):
        text, blob = part, None
    elif isinstance(part, dict):
        text, blob = part.get("text"), part.get("inline_data") or part.get("inlineData")
    else:
        text, blob = getattr(part, "text", None), getattr(part, "inline_data", None)
    if blob is None:
        return {"type": "output_text" if role == "assistant" else "input_text", "text": text or ""}
    get = blob.get if isinstance(blob, dict) else lambda k: getattr(blob, k, None)
    data, mime = get("data"), get("mime_type")
    if not str(mime).startswith("image/"):
        raise ValueError(f"{mime} has no OpenAI form here")
    encoded = data if isinstance(data, str) else base64.b64encode(data).decode()
    return {"type": "input_image", "image_url": f"data:{mime};base64,{encoded}", "detail": "auto"}


def _input(contents: Any) -> List[Dict[str, Any]]:
    messages: List[Dict[str, Any]] = []
    for item in contents if isinstance(contents, list) else [contents]:
        parts = item.get("parts") if isinstance(item, dict) else getattr(item, "parts", None)
        if parts is None:  # a bare string or part joins the message before it
            if not messages or messages[-1]["role"] != "user":
                messages.append({"role": "user", "content": []})
            messages[-1]["content"].append(_content(item, "user"))
            continue
        said = item.get("role") if isinstance(item, dict) else getattr(item, "role", None)
        role = "assistant" if said == "model" else "user"
        messages.append({"role": role, "content": [_content(p, role) for p in parts]})
    return messages


def build_request(model: str, contents: Any, config: Any = None) -> Dict[str, Any]:
    c = config or SimpleNamespace()
    get = (lambda k: c.get(k)) if isinstance(c, dict) else (lambda k: getattr(c, k, None))
    fast = "lite" in model
    effort = "none" if fast else "medium"
    body: Dict[str, Any] = {"model": FAST if fast else SMART, "store": False, "input": _input(contents), "reasoning": {"effort": effort}}
    system = get("system_instruction")
    instructions = [] if system is None else [
        system if isinstance(system, str) else "\n\n".join(p["text"] for m in _input(system) for p in m["content"])]
    schema = get("response_schema")
    if schema is not None:
        converted, strict = strict_schema(schema)
        wrapped = converted.get("type") != "object"
        if wrapped:
            converted = {"type": "object", "properties": {"value": converted}, "required": ["value"], "additionalProperties": False}
        body["text"] = {"format": {"type": "json_schema", "name": "answer", "strict": strict, "schema": converted}}
    elif get("response_mime_type") == "application/json":
        instructions.append("Reply with valid JSON only: no code fence and no other words.")
    if instructions:
        body["instructions"] = "\n\n".join(instructions)
    # Sampling is refused with reasoning on. The output limit counts reasoning, so a reasoning call gets room for it.
    if fast and get("temperature") is not None:
        body["temperature"] = get("temperature")
    limit = get("max_output_tokens")
    if limit:
        body["max_output_tokens"] = max(16, limit + (0 if fast else 4000))
    return body


# ── The answer ───────────────────────────────────────────────────────────────

def _text(raw: Dict[str, Any], body: Dict[str, Any], config: Any) -> str:
    said = "".join(c.get("text", "") for o in raw.get("output", []) if o.get("type") == "message"
                   for c in o.get("content", []) if c.get("type") == "output_text")
    schema = config.get("response_schema") if isinstance(config, dict) else getattr(config, "response_schema", None)
    mime = config.get("response_mime_type") if isinstance(config, dict) else getattr(config, "response_mime_type", None)
    if schema is None:
        return re.sub(r"^```(?:json)?\s*|\s*```$", "", said.strip()) if mime == "application/json" else said
    try:
        value = json.loads(said)
    except ValueError:
        return said  # cut off at the output limit: the caller's own parser reports it
    sent = body["text"]["format"]["schema"]
    if list(sent["properties"]) == ["value"] and str((_plain(schema) or {}).get("type", "")).split(".")[-1].lower() != "object":
        value = value["value"]
    return json.dumps(drop_absent(value, schema), ensure_ascii=False)


class OpenAIError(RuntimeError):
    def __init__(self, status: int, message: str, code: Optional[str] = None):
        super().__init__(f"OpenAI {status}: {message}")
        self.status, self.code = status, code


def _failure(res: httpx.Response) -> OpenAIError:
    try:
        error = res.json()["error"]
        return OpenAIError(res.status_code, error.get("message", ""), error.get("code"))
    except Exception:
        return OpenAIError(res.status_code, res.text[:300])


def _can_retry(e: OpenAIError) -> bool:
    return (e.status == 429 and e.code != "insufficient_quota") or e.status >= 500


def _headers() -> Dict[str, str]:
    return {"Authorization": f"Bearer {settings.OPENAI_API_KEY}"}


async def openai_generate(model: str, contents: Any, config: Any = None) -> Any:
    body = build_request(model, contents, config)
    async with httpx.AsyncClient(timeout=180) as http:
        for attempt in range(RETRIES + 2):
            res = await http.post(f"{BASE_URL}/responses", headers=_headers(), json=body)
            if res.is_success:
                break
            error = _failure(res)
            fmt = body.get("text", {}).get("format")
            if error.status == 400 and fmt and fmt["strict"] and "schema" in str(error).lower():
                logger.warning("[openai] strict schema refused, sent as a guide: %s", error)
                fmt["strict"] = False
            elif _can_retry(error) and attempt < RETRIES:
                await asyncio.sleep(0.5 * 2 ** attempt)
            else:
                raise error
        else:
            raise error
    raw = res.json()
    usage = raw.get("usage") or {}
    logger.info("[openai] %s in=%s out=%s", body["model"], usage.get("input_tokens"), usage.get("output_tokens"))
    text = _text(raw, body, config)
    part = SimpleNamespace(text=text, inline_data=None, function_call=None, thought=None)
    candidates = [SimpleNamespace(content=SimpleNamespace(role="model", parts=[part]),
                                  finish_reason="MAX_TOKENS" if raw.get("status") == "incomplete" else "STOP")] if text else []
    return SimpleNamespace(text=text or None, candidates=candidates, model_version=body["model"], prompt_feedback=None,
                           usage_metadata=SimpleNamespace(prompt_token_count=usage.get("input_tokens", 0),
                                                          candidates_token_count=usage.get("output_tokens", 0),
                                                          total_token_count=usage.get("total_tokens", 0)))


def openai_embed(texts: List[str]) -> Any:
    for attempt in range(RETRIES + 1):
        res = httpx.post(f"{BASE_URL}/embeddings", headers=_headers(), json={"model": OPENAI_EMBEDDING_MODEL, "input": texts}, timeout=60)
        if res.is_success:
            rows = sorted(res.json()["data"], key=lambda d: d["index"])
            return SimpleNamespace(embeddings=[SimpleNamespace(values=r["embedding"]) for r in rows])
        error = _failure(res)
        if not _can_retry(error) or attempt == RETRIES:
            raise error
    raise AssertionError("unreachable")


# ── The client ───────────────────────────────────────────────────────────────

class _Client:
    """The two calls the backend makes. The Gemini client is made on first use, so a server without a Gemini key still starts."""

    def __init__(self, **gemini: Any):
        self._gemini_args, self._made = gemini, None
        self.aio = SimpleNamespace(models=SimpleNamespace(generate_content=self._generate))
        self.models = SimpleNamespace(embed_content=self._embed)

    @property
    def _gemini(self):
        if self._made is None:
            from google import genai
            self._made = genai.Client(**self._gemini_args)
        return self._made

    async def _generate(self, *, model: str, contents: Any, config: Any = None) -> Any:
        if text_provider() == "openai":
            return await openai_generate(model, contents, config)
        return await self._gemini.aio.models.generate_content(model=model, contents=contents, config=config)

    def _embed(self, *, model: str, contents: List[str]) -> Any:
        if content_provider() == "openai":
            return openai_embed(contents)
        return self._gemini.models.embed_content(model=model, contents=contents)


def ai_client(**gemini: Any) -> _Client:
    return _Client(**gemini)
