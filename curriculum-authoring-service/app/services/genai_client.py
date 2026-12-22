"""The one place this service makes a model client. It only handles curriculum text, never a child's data, so LUMINA_CONTENT_AI=openai
is enough to send every call to OpenAI. Callers keep their Gemini-shaped request and answer (`openai_text.py` translates)."""
import asyncio
from concurrent.futures import ThreadPoolExecutor
from types import SimpleNamespace
from typing import Any

from ..core.config import settings
from .openai_text import openai_embed, openai_generate


def on_openai() -> bool:
    return settings.LUMINA_CONTENT_AI.strip().lower() == "openai" and bool(settings.OPENAI_API_KEY)


class _Client:
    def __init__(self):
        self._made = None
        self.models = SimpleNamespace(generate_content=self._generate, embed_content=self._embed)
        self.aio = SimpleNamespace(models=SimpleNamespace(generate_content=self._generate_async))

    @property
    def _gemini(self):
        if self._made is None:
            from google import genai
            self._made = genai.Client(api_key=settings.GEMINI_API_KEY)
        return self._made

    async def _generate_async(self, *, model: str, contents: Any, config: Any = None) -> Any:
        if on_openai():
            return await openai_generate(settings.OPENAI_API_KEY, model, contents, config)
        return await self._gemini.aio.models.generate_content(model=model, contents=contents, config=config)

    def _generate(self, *, model: str, contents: Any, config: Any = None) -> Any:
        if not on_openai():
            return self._gemini.models.generate_content(model=model, contents=contents, config=config)
        # Callers block here from inside a running event loop, so the request gets a loop of its own on another thread.
        with ThreadPoolExecutor(1) as pool:
            return pool.submit(lambda: asyncio.run(openai_generate(settings.OPENAI_API_KEY, model, contents, config))).result()

    def _embed(self, *, model: str, contents: Any, **config: Any) -> Any:
        if on_openai():
            return openai_embed(settings.OPENAI_API_KEY, contents if isinstance(contents, list) else [contents])
        return self._gemini.models.embed_content(model=model, contents=contents, **config)


def ai_client() -> _Client:
    return _Client()
