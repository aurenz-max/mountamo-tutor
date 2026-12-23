"""The one place the backend makes a text-model client. Every call goes to OpenAI.

Services write their request as `client.aio.models.generate_content(...)` in the shapes of `ai_types.py` and read an answer in the same
shapes; `openai_text.py` translates both ways.

A generated text may carry a child's answers or records, so it runs only for the accounts `ai_provider.openai_allowed_for` lets
through. The signed-in account is set by `verify_firebase_token`; work with no signed-in account needs OPENAI_ZDR_APPROVED=yes.
Embeddings carry curriculum text only and always run.
"""
from contextvars import ContextVar
from types import SimpleNamespace
from typing import Any, Dict, List, Optional, Tuple

from ..core.config import settings
from .ai_provider import LearnerDataNotAllowed, openai_allowed_for
from .openai_text import openai_embed, openai_generate


_account: ContextVar[Tuple[Optional[str], Optional[str]]] = ContextVar("ai_account", default=(None, None))


def set_ai_account(token: Dict[str, Any]) -> None:
    """The verified Firebase token of this request. An unverified address proves nothing, so then only the uid counts."""
    _account.set((token.get("uid"), token.get("email") if token.get("email_verified") else None))


def _key() -> str:
    if not settings.OPENAI_API_KEY:
        raise RuntimeError("OPENAI_API_KEY is not set")
    return settings.OPENAI_API_KEY


async def _generate(*, model: str, contents: Any, config: Any = None) -> Any:
    if not openai_allowed_for(*_account.get()):
        raise LearnerDataNotAllowed()
    return await openai_generate(_key(), model, contents, config)


def _embed(*, model: str, contents: List[str]) -> Any:
    return openai_embed(_key(), contents)


def ai_client() -> SimpleNamespace:
    """The two calls the backend makes."""
    return SimpleNamespace(aio=SimpleNamespace(models=SimpleNamespace(generate_content=_generate)),
                           models=SimpleNamespace(embed_content=_embed))
