"""
Work that would stop the live tutor's voice, on a loop of its own.

The Firestore client here is a blocking one, called from `async` functions. One server process also carries the live tutor's
sound, both ways, on the main event loop, so a blocking call there silences Pip: in Chris's lesson of
2026-12-28 the line after each finished activity left 2.9 to 5.4 seconds late, at the moment the activity's result was saved.
An endpoint marked `@off_loop` runs on a second loop in its own thread, and the main loop only waits for its answer.

Code that runs on both loops must not share an `asyncio.Lock` between them (it belongs to the first loop that waits on it):
use `LoopSafeLock`.
"""
import asyncio
import threading
from functools import wraps
from typing import Any, Awaitable, Callable, Optional

_loop: Optional[asyncio.AbstractEventLoop] = None
_guard = threading.Lock()


def _records_loop() -> asyncio.AbstractEventLoop:
    global _loop
    with _guard:
        if _loop is None or _loop.is_closed():
            _loop = asyncio.new_event_loop()
            threading.Thread(target=_loop.run_forever, name="records-loop", daemon=True).start()
        return _loop


def off_loop(func: Callable[..., Awaitable[Any]]) -> Callable[..., Awaitable[Any]]:
    """Run this coroutine function on the records loop. A caller who goes away does not stop it: a child's record is still saved."""
    @wraps(func)
    async def wrapper(*args: Any, **kwargs: Any) -> Any:
        loop = _records_loop()
        if asyncio.get_running_loop() is loop:
            return await func(*args, **kwargs)
        return await asyncio.shield(asyncio.wrap_future(asyncio.run_coroutine_threadsafe(func(*args, **kwargs), loop)))
    return wrapper


class LoopSafeLock:
    """`async with` for code that runs on more than one event loop. Not reentrant."""

    def __init__(self) -> None:
        self._lock = threading.Lock()

    async def __aenter__(self) -> "LoopSafeLock":
        while not self._lock.acquire(blocking=False):
            await asyncio.sleep(0.005)
        return self

    async def __aexit__(self, *_: Any) -> None:
        self._lock.release()
