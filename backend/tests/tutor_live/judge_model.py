"""One JSON verdict from the text model, for the after-run judges (`lever_review.py`, `run_tutor_live.py`)."""
import asyncio
import json
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from app.services.openai_text import openai_generate  # noqa: E402


def ask_json(key, prompt):
    """On its own thread, because the journeys call it from inside a running event loop."""
    def call():
        return asyncio.run(openai_generate(key, 'smart', prompt, {'response_mime_type': 'application/json'}))
    with ThreadPoolExecutor(1) as pool:
        return json.loads(pool.submit(call).result().text)
