"""The one place this service makes a model client. Every call goes to OpenAI. It only handles curriculum text, never a child's data,
so nothing here asks whose account it is. Callers write the shapes of `ai_types.py`; `openai_text.py` translates both ways."""
import asyncio
from concurrent.futures import ThreadPoolExecutor
from types import SimpleNamespace
from typing import Any

from ..core.config import settings
from .openai_text import openai_embed, openai_generate


def _key() -> str:
    if not settings.OPENAI_API_KEY:
        raise RuntimeError("OPENAI_API_KEY is not set")
    return settings.OPENAI_API_KEY


async def _generate_async(*, model: str, contents: Any, config: Any = None) -> Any:
    return await openai_generate(_key(), model, contents, config)


def _generate(*, model: str, contents: Any, config: Any = None) -> Any:
    key = _key()
    # Callers block here from inside a running event loop, so the request gets a loop of its own on another thread.
    with ThreadPoolExecutor(1) as pool:
        return pool.submit(lambda: asyncio.run(openai_generate(key, model, contents, config))).result()


def _embed(*, model: str, contents: Any) -> Any:
    return openai_embed(_key(), contents if isinstance(contents, list) else [contents])


def ai_client() -> SimpleNamespace:
    return SimpleNamespace(models=SimpleNamespace(generate_content=_generate, embed_content=_embed),
                           aio=SimpleNamespace(models=SimpleNamespace(generate_content=_generate_async)))
