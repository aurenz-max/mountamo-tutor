"""The one place the backend makes a text-model client, and where each call picks its company.

Services keep their Gemini-shaped request (`client.aio.models.generate_content(...)`) and read a Gemini-shaped answer. When the
call may use OpenAI, it is sent to the Responses API and turned back, so no service names a company.

  LUMINA_CONTENT_AI=openai   curriculum text with nothing about a child (the embeddings)
  LUMINA_LEARNER_AI=openai   everything else, only for the accounts `ai_provider.openai_allowed_for` lets through. The signed-in
                             account is set by `verify_firebase_token`; work with no signed-in account stays on Gemini until
                             OPENAI_ZDR_APPROVED=yes.
"""
from contextvars import ContextVar
from types import SimpleNamespace
from typing import Any, Dict, List, Optional, Tuple

from ..core.config import settings
from .ai_provider import openai_allowed_for
from .openai_text import openai_embed, openai_generate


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
            return await openai_generate(settings.OPENAI_API_KEY, model, contents, config)
        return await self._gemini.aio.models.generate_content(model=model, contents=contents, config=config)

    def _embed(self, *, model: str, contents: List[str]) -> Any:
        if content_provider() == "openai":
            return openai_embed(settings.OPENAI_API_KEY, contents)
        return self._gemini.models.embed_content(model=model, contents=contents)


def ai_client(**gemini: Any) -> _Client:
    return _Client(**gemini)
