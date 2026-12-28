"""Saving a record must not stop the live tutor's voice (`app/core/off_loop.py`)."""
import asyncio
import time

import pytest

from app.core.off_loop import LoopSafeLock, off_loop


def test_a_blocking_save_leaves_the_main_loop_running():
    @off_loop
    async def save(value):
        time.sleep(0.4)  # the blocking Firestore client
        return value

    async def go():
        ticks, saving = 0, asyncio.ensure_future(save(7))
        while not saving.done():
            await asyncio.sleep(0.01)
            ticks += 1
        assert await saving == 7
        assert ticks > 15
    asyncio.run(go())


def test_its_error_reaches_the_caller():
    @off_loop
    async def save():
        raise ValueError("no")
    with pytest.raises(ValueError, match="no"):
        asyncio.run(save())


def test_a_lock_holds_across_both_loops():
    lock, inside, most = LoopSafeLock(), 0, 0

    async def hold():
        nonlocal inside, most
        async with lock:
            inside += 1
            most = max(most, inside)
            await asyncio.sleep(0.02)
            inside -= 1

    async def go():
        await asyncio.gather(*(f() for f in (hold, off_loop(hold)) * 3))
    asyncio.run(go())
    assert most == 1


def test_the_submission_endpoint_and_the_user_lookup_run_there():
    import pathlib
    app = pathlib.Path(__file__).parents[1] / "app"
    assert app.joinpath("api/endpoints/problems.py").read_text(encoding="utf8").count('")\n@off_loop\n') == 2
    assert "@off_loop\nasync def get_user_context(" in app.joinpath("core/middleware.py").read_text(encoding="utf8")
