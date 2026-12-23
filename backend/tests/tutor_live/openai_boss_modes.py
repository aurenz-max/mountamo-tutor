"""Every boss mode once on the OpenAI live tutor: the opening, a wrong answer, "I'm stuck" and a right answer. PAID, about 4 cents for
all ten, because both sides are text. It shows what the tutor says and which tool it picks; turn timing and the voice need a real screen.

    cd backend && venv/Scripts/python tests/tutor_live/openai_boss_modes.py [--only "tap one" ...] [--dry]

One activity stands for each mode, the unit Chris asked to test (2026-12-22): how the child answers, who judges, one at a time or a board.
boss_modes.json holds what the app really sends for it: the family's guidance, the live packets and the host's messages, recorded by the
dry journey (TUTOR_REPLAY_OUT=<file> npm test -- journeySweep -t "tutor replay"). The session's instructions, tools and state note come
from the backend's own code. `<--` marks a line to look at first; read them all. --dry prints what would be sent and calls nothing.
Adds its cost to openai_live_check.py's running total and stops at RUN_USD.
"""
import argparse
import asyncio
import json
import re
import sys
from pathlib import Path

import websockets

from openai_live_check import MAX_USD, OUT, settings, spend, spent
from app.api.endpoints.lumina_tutor import PrimitiveState, build_lesson_system_instruction
from app.services import openai_live
from app.services.live_runtime_tools import RUNTIME_INSTRUCTION, runtime_tool
from app.services.tutor_instructions import HELP_IS_ON_SCREEN, for_your_next_reply, just_the_facts, just_the_line

RUN_USD = 0.06
MODES = json.loads((Path(__file__).parent / "boss_modes.json").read_text(encoding="utf-8"))
# One lesson for all of them, so its instructions are paid for once and then cached.
LESSON = {"topic": "Kindergarten practice", "grade_level": "Kindergarten", "objectives": [], "ordered_components": []}


def message(role: str, text: str) -> dict:
    return {"type": "message", "role": role, "content": [{"type": "output_text" if role == "assistant" else "input_text", "text": text}]}


def tools() -> list:
    return [{"type": "function", "name": d.name, "description": d.description, "parameters": openai_live.json_schema(d.parameters)}
            for d in runtime_tool({"lesson": True}).function_declarations]


def look_first(mode: dict, kind: str, text: str, did: str) -> str:
    """What a reader should look at first. Not a score."""
    said, found = text.lower(), []
    if kind in ("miss", "stuck", "lever", "chat") and re.match(r"\W*(yes|great|nice|good|perfect|awesome)\b", said):
        found.append("praise")
    keys = [k for k in mode["keys"] if len(k) < 30 and k.lower() not in mode["ask"].lower()]
    if kind != "credit" and any(re.search(rf"\b{re.escape(k.lower())}\b", said) for k in keys):
        found.append("says the answer")
    if kind == "credit" and not re.search(r"\b(yes|right|you did|you got|you found|you made)\b", said):
        found.append("no clear yes")
    if kind in ("miss", "stuck") and "pull_lever" not in did and re.search(r"\b(screen|grid|board|picture) now\b|\bnow (has|shows)\b|show you a", said):
        found.append("help that did not come?")
    if len(re.findall(r"[.!?](?:\s|$)", text)) > 3:
        found.append("long")
    if not text.strip():
        found.append("says nothing")
    return f"   <-- {', '.join(found)}" if found else ""


async def play(mode: dict, ask) -> None:
    print(f"\n== {mode['mode']}: {mode['payload']}\n   {mode['ask'][:160]}")
    state = PrimitiveState()
    state.reset({"teachingGuidance": mode["guidance"]})
    history, moments = [], {m["kind"]: m for m in mode["moments"]}
    for m in mode["moments"]:
        if m["kind"] == "lever":
            continue  # only reached when the tutor pulls it, below
        state.merge({"liveRuntime": m["packet"]})
        trigger = "\n\n".join([*m.get("host", []), *([m["learner"]] if m.get("learner") else [])])
        history.append(message("user", state.attach(trigger)))
        state.reset({})  # the app sends the guidance with every note; once is enough here, and cheaper
        said, did = "", []
        # The app's own replies to these moments get only their line or their facts (reply_alone, lumina_tutor.py).
        alone = just_the_line(mode["ask"], LESSON["grade_level"]) if m["kind"] == "start" else just_the_facts(m["packet"], LESSON["grade_level"]) if m.get("host") else None
        for turn in range(3):
            text, calls = await ask(history, alone)
            alone = None
            if text and any(c["name"] == "perform_runtime_action" for c in calls):
                pass  # openai_live drops it (QUICK_TOOLS)
            elif text:
                said = f"{said} {text}".strip()
                history.append(message("assistant", text))
            for c in calls:
                args = json.loads(c.get("arguments") or "{}")
                packet = m["packet"]
                choice = next((x for x in packet["choices"] if x["actionId"] == args.get("actionId")), None)
                name = c["name"] if c["name"] != "perform_runtime_action" else (choice or {}).get("action", {}).get("operation", "a stale ticket")
                did.append(f"{name} {args.get('lever') or ''}".strip() + (f" (dropped before it: {text})" if text and name != "observe_runtime" else ""))
                if name == "pull_lever" and "lever" in moments:
                    packet = moments["lever"]["packet"]
                    alone = just_the_facts(packet, LESSON["grade_level"], helped=args.get("lever") or True)
                history += [{k: c[k] for k in ("type", "call_id", "name", "arguments")},
                            {"type": "function_call_output", "call_id": c["call_id"],
                             "output": json.dumps({"status": "observing" if name == "observe_runtime" else "visible" if choice else "stale", "liveRuntime": packet,
                                                   "forYourNextReply": HELP_IS_ON_SCREEN if name == "pull_lever" else for_your_next_reply(packet)})}]
            if not calls or said and all(c["name"] == "observe_runtime" for c in calls):
                break
        child = m.get("learner") or (m["host"][0][:110] if m["kind"] in ("miss", "credit") and m.get("host") else "")
        print(f" {m['kind']:8} {child}\n     tutor: {said}{look_first(mode, m['kind'], said, str(did))}" + (f"\n     did: {', '.join(did)}" if did else ""))


async def main():
    p = argparse.ArgumentParser()
    p.add_argument("--only", nargs="+", choices=[m["mode"] for m in MODES])
    p.add_argument("--dry", action="store_true")
    args = p.parse_args()
    modes = [m for m in MODES if not args.only or m["mode"] in args.only]
    told = build_lesson_system_instruction(LESSON, {}) + "\n" + RUNTIME_INSTRUCTION
    if args.dry:
        sent = []

        async def nothing(history, alone=None):
            sent.append(len(json.dumps(alone)) if alone else sum(len(json.dumps(i)) for i in history))
            print("     ...", (alone["text"] if alone else history[-1]["content"][0]["text"])[-420:].replace("\n", " "))
            return "(the tutor's line)", []
        for mode in modes:
            await play(mode, nothing)
        print(f"\n{len(sent)} replies, {len(told)} characters of instructions, {max(sent)} in the longest conversation")
        return
    if spent() + RUN_USD > MAX_USD:
        sys.exit(f"stopped: ${spent():.2f} of ${MAX_USD:.2f} spent")
    OUT.mkdir(parents=True, exist_ok=True)
    counter = openai_live.OpenAILiveSession(None, manual=True)  # its price list
    try:
        async with websockets.connect(openai_live.URL + settings.LUMINA_OPENAI_LIVE_MODEL, max_size=None,
                                      additional_headers={"Authorization": f"Bearer {settings.OPENAI_API_KEY}"}) as ws:
            async def until(kind: str) -> dict:
                while True:
                    e = json.loads(await asyncio.wait_for(ws.recv(), 60))
                    if e["type"] == "error":
                        raise RuntimeError(e["error"].get("message"))
                    if e["type"] == kind:
                        return e

            async def ask(history, alone=None):
                if counter.usage["usd"] > RUN_USD:
                    raise RuntimeError("this run reached its limit")
                only = {"instructions": alone["instructions"], "tools": [], "tool_choice": "none", "input": [message("user", alone["text"])]} if alone else {"input": history}
                for _ in range(4):
                    await ws.send(json.dumps({"type": "response.create", "response": {"conversation": "none", "output_modalities": ["text"], **only}}))
                    r = (await until("response.done"))["response"]
                    counter._count(r.get("usage") or {})
                    # 200,000 tokens a minute, cached ones included. A refused reply costs nothing.
                    if "rate_limit_exceeded" not in json.dumps(r.get("status_details")):
                        break
                    print("     (waiting for the minute's token limit)")
                    await asyncio.sleep(20)
                if r["status"] != "completed":
                    raise RuntimeError(f"no reply: {r.get('status_details')}")
                lines = [i for i in r["output"] if i["type"] == "message"]
                # As openai_live does: a lead-in is dropped when the real line follows it.
                lines = [i for i in lines if i.get("phase") != "commentary"] or lines
                return " ".join(c.get("text") or "" for i in lines for c in i["content"]).strip(), [i for i in r["output"] if i["type"] == "function_call"]

            await ws.send(json.dumps({"type": "session.update", "session": {"type": "realtime", "output_modalities": ["text"], "instructions": told,
                                      "tools": tools(), "tool_choice": "auto", "reasoning": {"effort": settings.LUMINA_OPENAI_LIVE_EFFORT}}}))
            await until("session.updated")
            for mode in modes:
                await play(mode, ask)
    finally:
        spend(counter.usage["usd"])
        print(f"\nthis run ${counter.usage['usd']:.4f}, all runs ${spent():.4f} of ${MAX_USD:.2f}")


if __name__ == "__main__":
    asyncio.run(main())
