"""How OpenAI's own detectors hear a folder of recordings: when each turn starts and ends. Asks for no replies and no transcripts, so
there is nothing to bill beyond the open connection.

    cd backend && venv/Scripts/python tests/tutor_live/turn_detection_check.py FOLDER [--modes auto low high server]

FOLDER holds 16 kHz mono .wav files and scenes.json ({name: {"speech": [[start, end], ...], "want": text}}). Played at the speed of
speech, a few at once. Times are seconds into the recording. "end" is when the detector closed the turn, which is when a reply starts.
"""
import argparse
import asyncio
import base64
import json
import sys
import time
import wave
from pathlib import Path

import websockets

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from app.core.config import settings  # noqa: E402
from app.services.openai_live import OUT_RATE, URL, Upsampler  # noqa: E402

MODES = {**{e: {"type": "semantic_vad", "eagerness": e} for e in ("auto", "low", "high")},
         "server": {"type": "server_vad", "threshold": 0.5, "silence_duration_ms": 900, "prefix_padding_ms": 300}}
FRAME = 1365  # samples: the browser's 85 ms


async def hear(path: Path, mode: str, gate: asyncio.Semaphore):
    with wave.open(str(path)) as w:
        pcm = w.readframes(w.getnframes())
    turns, errors = [], []
    async with gate, websockets.connect(URL + settings.LUMINA_OPENAI_LIVE_MODEL, max_size=None,
                                        additional_headers={"Authorization": f"Bearer {settings.OPENAI_API_KEY}"}) as ws:
        await ws.send(json.dumps({"type": "session.update", "session": {"type": "realtime", "output_modalities": ["audio"], "audio": {"input": {
            "format": {"type": "audio/pcm", "rate": OUT_RATE}, "noise_reduction": {"type": "far_field"},
            "turn_detection": {**MODES[mode], "create_response": False, "interrupt_response": False}}}}}))
        while (e := json.loads(await ws.recv()))["type"] != "session.updated":
            if e["type"] == "error":
                return path.stem, mode, [], [e["error"].get("message")]
        started = time.monotonic()

        async def listen():
            async for raw in ws:
                e, now = json.loads(raw), time.monotonic() - started
                if e["type"] == "input_audio_buffer.speech_started":
                    turns.append([now, None])
                elif e["type"] == "input_audio_buffer.speech_stopped" and turns:
                    turns[-1][1] = now
                elif e["type"] == "error":
                    errors.append(e["error"].get("message"))
                elif e["type"].startswith("response."):
                    errors.append("a reply was made: " + e["type"])
        listener, up = asyncio.create_task(listen()), Upsampler()
        for n, i in enumerate(range(0, len(pcm), FRAME * 2)):
            await asyncio.sleep(max(0, started + n * FRAME / 16000 - time.monotonic()))
            await ws.send(json.dumps({"type": "input_audio_buffer.append", "audio": base64.b64encode(up(pcm[i:i + FRAME * 2])).decode()}))
        await asyncio.sleep(1)
        listener.cancel()
    return path.stem, mode, turns, errors


async def main():
    p = argparse.ArgumentParser()
    p.add_argument("folder", type=Path)
    p.add_argument("--modes", nargs="+", choices=MODES, default=["auto", "low", "server"])
    a = p.parse_args()
    scenes, gate = json.loads((a.folder / "scenes.json").read_text()), asyncio.Semaphore(14)
    found = await asyncio.gather(*(hear(a.folder / f"{n}.wav", m, gate) for n in scenes for m in a.modes), return_exceptions=True)
    for r in found:
        if isinstance(r, BaseException):
            print("FAILED", type(r).__name__, r)
            continue
        name, mode, turns, errors = r
        heard = ", ".join(f"{s:.2f}-{e:.2f}" if e else f"{s:.2f}-never" for s, e in turns) or "nothing"
        print(f"{name:26} {mode:6} speech {scenes[name]['speech']} want {scenes[name]['want']} | {heard} {errors or ''}")


if __name__ == "__main__":
    asyncio.run(main())
