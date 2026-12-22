"""The voice check's made-up sessions on GPT-Live, to compare it with the Realtime tutor. PAID: 5 cents a minute, about 10 to 15 cents.

    cd backend && venv/Scripts/python tests/tutor_live/gpt_live_check.py [--only NAME]

Shares the $1 limit, the made-up child's voice and the folder of `openai_live_check.py`. GPT-Live decides itself when to speak, so
this measures what the canvases need: does it speak when the screen asks it to, say a line exactly, wait for a slow child, and stay
quiet when it should. It is billed for the whole session, silence included. A stand-in test, not the tutor endpoint.
Docs: https://developers.openai.com/api/docs/guides/live-conversations, .../guides/voice-websockets?api=live
"""
import argparse
import asyncio
import base64
import json
import time
import wave

import numpy as np
import websockets

from openai_live_check import FIVE, MAX_USD, OUT, SESSION_USD, TUTOR, clip, quiet, settings, spend, spent

MODEL, RATE, USD_PER_S = "gpt-live-1.2", 16000, 0.05 / 60
RULES = TUTOR + """The app sends you instructions about what is on the screen. Carry each one out at once, out loud.
You have no backend: never delegate and never say you are checking. Between instructions, stay silent until the child speaks.
"""
EXACT = 'Say exactly this now and nothing else: "{}"'
# (name, [(kind, what, seconds to listen afterwards)])
SESSIONS = {
    "letter-sounds": [("cue", EXACT.format("Listen. Mmm. Sss. Fff. The first sound in moon is mmm."), 10), ("cue", EXACT.format("Sss, a, t. Sat."), 7)],
    "right-answer": [("cue", FIVE, 5), ("child", lambda: clip("five", "Five!"), 5)],
    "slow-answer": [("cue", FIVE, 5), ("child", lambda: clip("um", "Ummm...") + quiet(4000) + clip("four", "is it... four?"), 6)],
    "not-words": [("cue", FIVE, 5), ("child", lambda: (np.random.default_rng(2).normal(0, 2500, 16 * 700)).astype("<i2").tobytes(), 6)],
    "stays-quiet": [("cue", "The child is building on the screen. Do not speak until I tell you to.", 10), ("cue", EXACT.format("Your tower has three blocks."), 5)],
}


async def session(name: str, n: int) -> None:
    print(f"\n== {name}")
    said, heard, voice = [], [], bytearray()
    first = None
    asked = began = time.monotonic()
    speech: asyncio.Queue = asyncio.Queue()
    billed = None
    async with websockets.connect("wss://api.openai.com/v1/live/sessions", max_size=None,
                                  additional_headers={"Authorization": f"Bearer {settings.OPENAI_API_KEY}"}) as ws:
        await ws.send(json.dumps({"type": "session.start", "session": {
            "model": MODEL, "instructions": RULES, "store": False, "speech_eagerness": "low", "delegation": {"type": "client"},
            "audio": {"format": {"type": "audio/pcm", "rate": RATE}, "output": {"voice": "marin"}}}}))
        while (e := json.loads(await asyncio.wait_for(ws.recv(), 20)))["type"] != "session.started":
            if e["type"] == "error":
                raise RuntimeError(e["error"])
        began = time.monotonic()

        async def microphone():
            """The session only moves while sound arrives, so silence is sent between the child's words."""
            pending, due = b"", time.monotonic()
            while True:
                while not speech.empty():
                    pending += speech.get_nowait()
                chunk, pending = pending[:3200], pending[3200:]
                await ws.send(json.dumps({"type": "session.input_audio.append", "audio": base64.b64encode(chunk.ljust(3200, b"\0")).decode()}))
                due += 0.1
                await asyncio.sleep(max(0, due - time.monotonic()))

        async def listen():
            nonlocal first, billed
            async for raw in ws:
                e = json.loads(raw)
                kind = e["type"]
                if kind == "session.output_audio.delta":
                    pcm = base64.b64decode(e["delta"])
                    x = np.frombuffer(pcm, "<i2").astype(float)
                    if first is None and np.sqrt(np.mean(x ** 2)) > 200:  # the stream may carry silence too
                        first = time.monotonic() - asked
                    voice.extend(pcm)
                elif kind == "session.output_transcript.delta":
                    said.append((time.monotonic() - asked, e["delta"]))
                elif kind == "session.input_transcript.delta":
                    heard.append(e["delta"])
                elif kind == "session.delegation.created":
                    print("  delegated:", e["delegation"])
                    await ws.send(json.dumps({"type": "session.thinking.append", "delegation_id": e["delegation"]["id"],
                                              "content": "No backend is connected. Answer the child yourself now."}))
                elif kind == "error":
                    print("  error:", e["error"])
                elif kind == "session.closed":
                    billed = (e.get("usage") or {}).get("seconds")
                    return

        ears = asyncio.create_task(listen())
        mic = asyncio.create_task(microphone())
        try:
            for kind, what, wait in SESSIONS[name]:
                said.clear(), heard.clear()
                first, asked = None, time.monotonic()
                if kind == "cue":
                    print("  cue:  ", what)
                    await ws.send(json.dumps({"type": "session.instructions.append", "delegation_id": None, "content": what}))
                else:
                    pcm = what()
                    speech.put_nowait(pcm)
                    print(f"  child: {len(pcm) / 32000:.1f}s of sound")
                    wait += len(pcm) / 32000
                await asyncio.sleep(wait)
                if heard:
                    print("  heard:", repr("".join(heard)))
                starts = f"first sound {first:.2f}s after the {kind} began" if first is not None else "no sound"
                print(f"  tutor: {''.join(d for _, d in said)!r}  ({starts})")
                if ears.done():
                    raise RuntimeError("the session ended early")
            await ws.send(json.dumps({"type": "session.close"}))
            await asyncio.wait_for(ears, 15)
        finally:
            mic.cancel()
            ears.cancel()
            seconds = billed or time.monotonic() - began
            spend(seconds * USD_PER_S)
            print(f"  cost:  ${seconds * USD_PER_S:.4f} ({seconds:.0f}s billed)")
    with wave.open(str(OUT / f"{name}-{MODEL}-{n}.wav"), "wb") as w:
        w.setparams((1, 2, RATE, 0, "NONE", ""))
        w.writeframes(voice)


async def main():
    p = argparse.ArgumentParser()
    p.add_argument("--only", choices=list(SESSIONS))
    p.add_argument("--repeat", type=int, default=1)
    a = p.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    before = spent()
    for n in range(1, a.repeat + 1):
        for name in [a.only] if a.only else SESSIONS:
            if spent() > MAX_USD - SESSION_USD:
                raise SystemExit(f"stopped: ${spent():.2f} of ${MAX_USD:.2f} is used")
            try:
                await session(name, n)
            except Exception as e:
                print("  FAILED:", type(e).__name__, e)
    print(f"\nthis run ${spent() - before:.4f}, all runs ${spent():.4f} of ${MAX_USD:.2f}")


if __name__ == "__main__":
    asyncio.run(main())
