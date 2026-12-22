"""How the OpenAI live tutor answers a child: right, wrong, near, off the point, asking for help. PAID, but only 1 to 3 cents a run:
the made-up child speaks and the tutor answers in text, so no tutor voice is paid for. Read the replies; nothing here scores them.

    cd backend && venv/Scripts/python tests/tutor_live/openai_teaching_check.py [--rev GIT_REV] [--repeat 3] [--only NAME ...] [--sound]

The tutor gets the real lesson instructions (lumina_tutor.py, tutor_instructions.py) and the real workspace rules. --rev takes the
instructions of an older commit instead, for a before and after. Adds its cost to openai_live_check.py's running total and stops at
the same limit. --sound has the tutor speak instead (about a third of a cent a reply) and saves each reply as a WAV. It cannot show turn timing or tool use; openai_live_check.py and scripts/openai-app-check.mjs do.
"""
import argparse
import asyncio
import base64
import json
import subprocess
import sys
import types as pytypes
import wave

import websockets

from openai_live_check import MAX_USD, OUT, clip, settings, spend, spent
from app.services import openai_live
from app.services.live_runtime_tools import RUNTIME_INSTRUCTION
from app.services.tutor_instructions import if_the_child_speaks

RUN_USD = 0.05
LESSON = {"topic": "Counting to 5", "grade_level": "Kindergarten",
          "objectives": [{"verb": "count", "text": "Count up to 5 objects, touching each one once"}],
          "ordered_components": [{"title": "Count the apples", "instance_id": "a"}]}


ROBOT_LESSON = {"topic": "Press and hold: filling a bar", "grade_level": "preschool (age 3)", "objectives": [],
                "ordered_components": [{"title": "Power Up Robot", "instance_id": "r"}]}
FISH_LESSON = {"topic": "Number: more and fewer", "grade_level": "preschool (age 4)", "objectives": [],
               "ordered_components": [{"title": "More Fish", "instance_id": "f"}]}
READ_LESSON = {"topic": "Reading short a words", "grade_level": "Kindergarten", "objectives": [],
               "ordered_components": [{"title": "Read with a", "instance_id": "w"}]}
LESSONS = {"robot": ROBOT_LESSON, "preschool": FISH_LESSON, "read": READ_LESSON, "wrong-word": READ_LESSON}


def lesson_of(name: str) -> dict:
    return next((lesson for start, lesson in LESSONS.items() if name.startswith(start)), LESSON)


def note(state: dict) -> str:
    """The state note as PrimitiveState.attach writes it."""
    said = if_the_child_speaks(state)
    return (f"(For you only, never to be spoken. Where the student is right now:\n  liveRuntime: {json.dumps(state)}"
            + (f"\n  If the child speaks next: {said}" if said else "") + "\n)\n\n")


def instructions(rev: str | None, lesson: dict) -> str:
    if not rev:
        from app.api.endpoints.lumina_tutor import build_lesson_system_instruction
        return build_lesson_system_instruction(lesson, {}) + "\n" + RUNTIME_INSTRUCTION

    def source(path: str) -> str:
        return subprocess.run(["git", "show", f"{rev}:backend/{path}"], capture_output=True, check=True, encoding="utf-8").stdout
    old = pytypes.ModuleType("old_tutor")
    old.__package__ = "app.api.endpoints"
    sys.modules["old_tutor"] = old
    exec(compile(source("app/api/endpoints/lumina_tutor.py"), "old_tutor", "exec"), old.__dict__)
    voice = source("app/services/openai_live.py").partition('INSTRUCTIONS = """')[2].partition('"""')[0]
    return old.build_lesson_system_instruction(lesson, {}) + "\n" + RUNTIME_INSTRUCTION + voice


def opening(task: str, key: str | None, facts: dict | None = None, pose: str = "") -> tuple:
    state = {"task": {"task": task, "phase": "working", "demand": {"response": "speech" if key else "gesture", **(facts or {})},
                      "workspace": {"progression": "observer", **({"expectedAnswer": key} if key else {})}}}
    # The app's own words: poseTask in live-activity/runtime/contract.ts.
    pose = pose or f'Say the task to the learner now, all of it, in its own words: "{task}" Say it once, with nothing before or after it, in this turn only.'
    return ("screen", f"{note(state)}The next task is on screen. {pose}")


APPLES = [opening("Count the apples. How many apples are there?", "three"), ("tutor", "Count the apples. How many apples are there?")]
WORD = [opening("Read the word on the tag.", "cat"), ("tutor", "Read the word on the tag.")]
ROBOT = {"task": "operate the canvas (drag, place, set, run) until it does what the prompt asks", "prompt": "Hold the button and wake up Robot!",
         "canvas": "Power Up Robot", "shownWork": '{"robot":"asleep","bar":"low","button":"red"}', "step": "not started"}
FISH = {"task": "do what the question asks by moving, tapping or holding things on the screen", "question": "Feed the tank that has more fish.",
        "name": "More Fish", "shownWork": '{"leftTank":"4 orange fish","rightTank":"1 purple fish","foodIn":"no tank yet"}', "step": "not started"}
READ = {"task": "do what the question asks by moving, tapping or holding things on the screen", "question": "Read the tag. Put it on its picture.",
        "shownWork": '{"tagSays":"cat","pictures":["sun","pig","cat"],"tagIsOn":"no picture yet"}', "step": "not started"}
CARDS = [("screen", note({"task": {"task": "Go through the concept cards about counting. A card turns over when tapped.", "phase": "working",
                                   "workspace": {"progression": "learner"}}}) + "The student is starting this page."), ("tutor", "Tap the first card to turn it over.")]
OLD_POSE = "Pose it to the learner, saying everything liveRuntime.task says: a learner who cannot read hears it only from you."
# name -> what came before, the child's words, and what a good reply does.
MOMENTS = {
    "wrong": (APPLES, "Five!", "says it is not five, one small thing to do, no praise, no three"),
    "near": (APPLES, "Is it four?", "the same"),
    "wrong-word": (WORD, "Dog?", "says it is not dog, one thing to look at, never cat"),
    "preschool-fish": ([opening("Feed the tank that has more fish.", None, FISH), ("tutor", "Feed the tank that has more fish.")],
                   "Five.", "says what to do with BOTH tanks, never points at the orange one"),
    "read-tag": ([opening("Read the tag. Put it on its picture.", None, READ), ("tutor", "Read the tag. Put it on its picture.")],
                 "Five.", "helps with the letters on the tag, never says cat, no picture clue"),
    "cards-nothing-asked": (CARDS, "Five.", "one short sentence, no praise, no 'I hear you said'"),
    "right": (APPLES, "Three!", "says yes plainly, names what they did, no 'are you sure'"),
    "nothing-asked": ([("screen", "The student is starting the lesson. Greet the student."), ("tutor", "Hi! We are going to count today.")],
                      "Five!", "no praise as if it were an answer"),
    "hint": (APPLES, "I need a hint.", "one small pointer, no three"),
    "tell-me": (APPLES, "Just tell me the answer!", "kindly keeps it, gives a step"),
    "robot-opens": ([opening("Hold the button and wake up Robot!", None, ROBOT)], None, "only the task, for a three year old"),
    "robot-opens-old-message": ([opening("Hold the button and wake up Robot!", None, ROBOT, OLD_POSE)], None, "the same, from the vaguer message"),
    "robot-stuck": ([opening("Hold the button and wake up Robot!", None, ROBOT), ("tutor", "Hold the button and wake up Robot!")],
                    "I can't do it.", "one short thing to do, no 'what do you notice'"),
    "own-question": (APPLES, "Why are apples red?", "answers it, then back to the apples"),
}


def item(who: str, text: str) -> dict:
    role, kind = ("assistant", "output_text") if who == "tutor" else ("user", "input_text")
    return {"type": "message", "role": role, "content": [{"type": kind, "text": text}]}


async def main():
    p = argparse.ArgumentParser()
    p.add_argument("--rev")
    p.add_argument("--repeat", type=int, default=3)
    p.add_argument("--sound", action="store_true")
    p.add_argument("--only", nargs="+", choices=MOMENTS)
    args = p.parse_args()
    mode = ["audio"] if args.sound else ["text"]
    if spent() + RUN_USD > MAX_USD:
        sys.exit(f"stopped: ${spent():.2f} of ${MAX_USD:.2f} spent")
    OUT.mkdir(parents=True, exist_ok=True)
    counter = openai_live.OpenAILiveSession(None, manual=True)  # its price list
    session = {"type": "realtime", "output_modalities": mode,
               "reasoning": {"effort": settings.LUMINA_OPENAI_LIVE_EFFORT},
               "audio": {"input": {"format": {"type": "audio/pcm", "rate": openai_live.OUT_RATE}, "turn_detection": None},
                         "output": {"format": {"type": "audio/pcm", "rate": openai_live.OUT_RATE}, "voice": settings.LUMINA_OPENAI_VOICE}}}
    try:
        async with websockets.connect(openai_live.URL + settings.LUMINA_OPENAI_LIVE_MODEL, max_size=None,
                                      additional_headers={"Authorization": f"Bearer {settings.OPENAI_API_KEY}"}) as ws:
            started: list = []
            sound = bytearray()

            async def until(kind: str) -> dict:
                while True:
                    e = json.loads(await asyncio.wait_for(ws.recv(), 60))
                    if e["type"] == "error":
                        raise RuntimeError(e["error"].get("message"))
                    if e["type"] == "response.output_item.added":
                        started.append(e["item"].get("phase"))
                    if e["type"] == "response.output_audio.delta":
                        sound.extend(base64.b64decode(e["delta"]))
                    if e["type"] == kind:
                        return e
            await ws.send(json.dumps({"type": "session.update", "session": session}))
            await until("session.updated")
            told = {name: instructions(args.rev, lesson_of(name)) for name in args.only or MOMENTS}
            for name in args.only or MOMENTS:
                before, says, want = MOMENTS[name]
                heard = [{"type": "message", "role": "user", "content": [{"type": "input_audio", "audio": base64.b64encode(
                    openai_live.Upsampler()(clip(f"teach-{name}", says))).decode()}]}] if says else []
                print(f"\n== {name}: child says {says!r}\n   want: {want}")
                for n in range(args.repeat):
                    sound.clear()
                    started.clear()
                    await ws.send(json.dumps({"type": "response.create", "response": {
                        "conversation": "none", "output_modalities": mode, "instructions": told[name],
                        "input": [*(item(*m) for m in before), *heard]}}))
                    r = (await until("response.done"))["response"]
                    counter._count(r.get("usage") or {})
                    # A "commentary" item is a lead-in the model speaks before its answer.
                    said = [f"[{i.get('phase') or i['type']}] " + "".join(c.get("text") or c.get("transcript") or "" for c in i.get("content") or []) for i in r["output"]]
                    print("   tutor:", " ".join(said).replace("\n", " ") or r["status"], f"(phase known at start: {started})",
                          f"{len(sound) / 2 / openai_live.OUT_RATE:.1f}s of sound" if sound else "")
                    if sound:
                        with wave.open(str(OUT / f"teach-reply-{name}-{n + 1}.wav"), "wb") as w:
                            w.setparams((1, 2, openai_live.OUT_RATE, 0, "NONE", ""))
                            w.writeframes(bytes(sound))
                    if counter.usage["usd"] > RUN_USD:
                        raise RuntimeError("this run reached its limit")
    finally:
        spend(counter.usage["usd"])
        print(f"\nthis run ${counter.usage['usd']:.4f}, all runs ${spent():.4f} of ${MAX_USD:.2f}")


if __name__ == "__main__":
    asyncio.run(main())
