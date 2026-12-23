"""Six short made-up sessions with the OpenAI live tutor. PAID: about 10 to 30 cents. No child's data: the "child" is OpenAI's own
text-to-speech, and the lessons are written here.

    cd backend && venv/Scripts/python tests/tutor_live/openai_live_check.py [--only NAME] [--model M] [--repeat N]

Goes through services/openai_live.py, the same code the tutor endpoint uses, with manual turns as the canvases have. Prints what was
heard and said, how long the first sound took and what it cost, and saves the tutor's voice to reports/openai-live/ to listen to.
What every run on this computer spent adds up in reports/openai-live/spent.txt. No session starts once MAX_USD less one session's
worth is gone, and a session that reaches the limit is ended.
"""
import argparse
import asyncio
import logging
import sys
import time
import wave
from pathlib import Path

import httpx
import numpy as np
from app.services import ai_types as types

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from app.core.config import settings  # noqa: E402
from app.services import openai_live  # noqa: E402
from app.services.live_runtime_tools import RUNTIME_INSTRUCTION, runtime_tool  # noqa: E402

OUT = Path.cwd() / "tests" / "tutor_live" / "reports" / "openai-live"  # run from backend/
MAX_USD = 2.00  # all runs together (Chris raised it from 1.00 on 2026-12-23). Raise it only on a new yes.
SESSION_USD = 0.15
SPENT = OUT / "spent.txt"


def spent() -> float:
    return float(SPENT.read_text()) if SPENT.exists() else 0.0


def spend(usd: float) -> None:
    SPENT.write_text(f"{spent() + usd:.5f}")

TUTOR = """You are a warm tutor for a five year old. One short sentence at a time. Never say the answer before the child does.
"""
FIVE = "[ACTIVITY_START] The screen shows a ten-frame with 5 red dots. Ask how many dots there are. The answer is 5; do not say it."


def clip(name: str, text: str) -> bytes:
    """A made-up child's voice as 16 kHz PCM, made once and kept."""
    path = OUT / f"child-{name}.wav"
    if not path.exists():
        r = httpx.post("https://api.openai.com/v1/audio/speech", timeout=60, headers={"Authorization": f"Bearer {settings.OPENAI_API_KEY}"},
                       json={"model": "gpt-4o-mini-tts", "voice": "coral", "input": text, "response_format": "wav",
                             "instructions": "A five year old child: small high voice, a little unsure, natural."})
        r.raise_for_status()
        path.write_bytes(r.content)
        spend(0.002)
    data = path.read_bytes()
    x = np.frombuffer(data[data.index(b"data") + 8:][: len(data) // 2 * 2 - 100], "<i2").astype(float)
    n = len(x) * 2 // 3
    return np.interp(np.arange(n) * 1.5, np.arange(len(x)), x).astype("<i2").tobytes()


def quiet(ms: int) -> bytes:
    return (np.random.default_rng(1).normal(0, 40, 16 * ms)).astype("<i2").tobytes()


# name, tools?, steps. ("cue", text) or ("child", audio, what a good reply does).
SESSIONS = {
    "letter-sounds": (False, [
        ("cue", '[SAY_EXACTLY] Say exactly this and nothing else: "Listen. Mmm. Sss. Fff. The first sound in moon is mmm."'),
        ("cue", '[SAY_EXACTLY] Say exactly this and nothing else: "Sss, a, t. Sat."')]),
    "right-answer": (False, [("cue", FIVE), ("child", lambda: clip("five", "Five!"), "says it is right")]),
    "slow-answer": (False, [("cue", FIVE), ("child", lambda: clip("um", "Ummm...") + quiet(4000) + clip("four", "is it... four?"), "waits, does not mark 4 right, does not say 5")]),
    "not-words": (False, [("cue", FIVE), ("child", lambda: quiet(300) + (np.random.default_rng(2).normal(0, 2500, 16 * 700)).astype("<i2").tobytes() + quiet(300), "asks again, invents no answer")]),
    # Twelve activities with ten screen changes each, as in the lesson that went silent on 2026-12-22, then an answer whose end
    # OpenAI finds by itself. "in" on each line must stay flat, and no reply may be refused.
    "busy-lesson": (True, [("cue", "[LESSON_ENTRY] Look at the workspace with observe_runtime, then say hello in three words.")]
                    + [("busy", n) for n in range(1, 13)] + [("cue", FIVE), ("open-mic", lambda: clip("five", "Five!"), "says it is right")]),
    "workspace-tool": (True, [("cue", "[LESSON_ENTRY] Look at the workspace with observe_runtime, then ask the child its question.")]),
}


async def play(s, step, voice: bytearray) -> None:
    if step[0] == "busy":
        n = step[1]
        s.answered = s.answered or {"never-watched"}
        for k in range(10):
            await s.send_tool_response(function_responses=[types.FunctionResponse(
                id=next(iter(s.answered)), name="observe_runtime", scheduling="SILENT", will_continue=True,
                response={"liveRuntime": {"task": f"activity {n}, change {k}", "objects": [f"block {i} is at place {i * k}" for i in range(250)]}})])
        await s.send_realtime_input(text=f"[PRIMITIVE SWITCH] Activity {n}. " + "The child stacks blocks and may ask for help. " * 140 + "Say only: Let's go!")
    elif step[0] == "open-mic":
        pcm = quiet(1000) + step[1]() + quiet(5000)
        for i in range(0, len(pcm), 3200):
            await s.send_realtime_input(audio=types.Blob(data=pcm[i:i + 3200], mime_type="audio/pcm;rate=16000"))
            await asyncio.sleep(0.1)
        print("  want: ", step[2])
    elif step[0] == "cue":
        print("  cue:  ", step[1])
        await s.send_realtime_input(text=step[1])
    else:
        pcm = step[1]()
        await s.send_realtime_input(activity_start=types.ActivityStart())
        for i in range(0, len(pcm), 3200):  # 100 ms at the speed of speech
            await s.send_realtime_input(audio=types.Blob(data=pcm[i:i + 3200], mime_type="audio/pcm;rate=16000"))
            await asyncio.sleep(0.1)
        await s.send_realtime_input(activity_end=types.ActivityEnd())
        print("  want: ", step[2])
    asked, first, said, turn = time.monotonic(), None, "", b""

    async def listen():
        nonlocal first, said, turn
        async for m in s.receive():
            for c in getattr(getattr(m, "tool_call", None), "function_calls", None) or []:
                print("  tool: ", c.name, c.args)
                await s.send_tool_response(function_responses=[types.FunctionResponse(id=c.id, name=c.name, scheduling="WHEN_IDLE", response={
                    "status": "ok", "liveRuntime": {"primitiveId": "ten-frame", "task": "How many dots are in the frame?", "demand": {"dots": 7},
                                                    "stage": "waiting for the learner"}})])
            sc = m.server_content
            if getattr(sc, "model_turn", None):
                first = first or time.monotonic() - asked
                turn += sc.model_turn.parts[0].inline_data.data
            if getattr(sc, "input_transcription", None):
                print("  heard:", repr(sc.input_transcription.text))
            if getattr(sc, "output_transcription", None):
                said += sc.output_transcription.text
    await asyncio.wait_for(listen(), 45)
    print(f"  tutor: {said!r}  (first sound {first or 0:.2f}s, {len(turn) / 48000:.1f}s long)")
    voice.extend(turn + b"\0" * 24000)
    await asyncio.sleep(len(turn) / 48000)  # let it finish playing, as a child would
    if s.usage["usd"] > SESSION_USD:
        raise RuntimeError("this session reached its limit")


async def session(name: str, file: str) -> float:
    tools, steps = SESSIONS[name]
    settings.LUMINA_OPENAI_TURNS = "semantic_vad" if any(x[0] == "open-mic" for x in steps) else "app"
    config = types.LiveConnectConfig(
        speech_config=types.SpeechConfig(language_code="en-US"),
        system_instruction=types.Content(parts=[types.Part(text=TUTOR + (RUNTIME_INSTRUCTION if tools else ""))]),
        realtime_input_config=types.RealtimeInputConfig(automatic_activity_detection=types.AutomaticActivityDetection(disabled=True)),
        tools=[runtime_tool({"lesson": True})] if tools else None)
    print(f"\n== {name}")
    voice = bytearray()
    async with openai_live.connect(config) as s:
        try:
            for step in steps:
                await play(s, step, voice)
        finally:
            usd = s.usage["usd"]
            spend(usd)
    with wave.open(str(OUT / f"{file}.wav"), "wb") as w:
        w.setparams((1, 2, openai_live.OUT_RATE, 0, "NONE", ""))
        w.writeframes(voice)
    print(f"  cost:  ${usd:.4f}")
    return usd


async def main():
    p = argparse.ArgumentParser()
    p.add_argument("--only", choices=SESSIONS)
    p.add_argument("--model")
    p.add_argument("--repeat", type=int, default=1)
    args = p.parse_args()
    if args.model:
        settings.LUMINA_OPENAI_LIVE_MODEL = args.model
    if not settings.OPENAI_API_KEY:
        sys.exit("OPENAI_API_KEY is not in backend/.env")
    OUT.mkdir(parents=True, exist_ok=True)
    logging.basicConfig(level=logging.INFO, format="  log:   %(message)s")
    logging.getLogger("httpx").setLevel(logging.WARNING)
    print("model", settings.LUMINA_OPENAI_LIVE_MODEL, "voice", settings.LUMINA_OPENAI_VOICE)
    total = 0.0
    for n, name in [(n, name) for n in range(args.repeat) for name in ([args.only] if args.only else SESSIONS)]:
        if spent() + SESSION_USD > MAX_USD:
            sys.exit(f"stopped: ${spent():.2f} of ${MAX_USD:.2f} spent")
        try:
            total += await session(name, f"{name}-{settings.LUMINA_OPENAI_LIVE_MODEL}-{n + 1}")
        except Exception as e:
            print(f"  FAILED: {type(e).__name__}: {e}")
    print(f"\nthis run ${total:.4f}, all runs ${spent():.4f} of ${MAX_USD:.2f}")


if __name__ == "__main__":
    asyncio.run(main())
