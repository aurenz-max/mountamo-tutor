"""The OpenAI live adapter against a scripted socket: what it sends, and the AI-shaped messages the endpoint gets. Free."""
import asyncio
import base64
import json
import time
from contextlib import contextmanager
from types import SimpleNamespace as N

import numpy as np
import pytest
from firebase_admin import auth as auth_errors
from app.services import ai_types as types

from app.services import ai_provider, openai_live
from app.services.live_runtime_tools import runtime_tool
from app.services.tutor_instructions import for_a_spoken_answer, just_the_line


class Socket:
    def __init__(self):
        self.sent, self.incoming = [], asyncio.Queue()

    async def send(self, raw):
        self.sent.append(json.loads(raw))

    async def close(self):
        pass

    def __aiter__(self):
        return self

    async def __anext__(self):
        return json.dumps(await self.incoming.get())

    def kinds(self):
        return [e["type"] for e in self.sent]


def run(scenario, manual=True, listen_only=False):
    async def go():
        ws = Socket()
        s = openai_live.OpenAILiveSession(ws, manual=manual, listen_only=listen_only)
        s.reader = asyncio.create_task(s._read())

        async def server(*events):
            for e in events:
                ws.incoming.put_nowait(e)
            for _ in range(10):
                await asyncio.sleep(0)
        try:
            await scenario(s, ws, server)
        finally:
            await s.close()
    asyncio.run(go())


def seen(s):
    """What the endpoint would have read so far, in order."""
    out = []
    while not s.out.empty():
        m = s.out.get_nowait()
        if isinstance(m, Exception):
            out.append(type(m).__name__)
            continue
        sc = m.server_content
        if sc is None:
            out.append("call:" + m.tool_call.function_calls[0].name if hasattr(m, "tool_call") else next(iter(vars(m).keys() - {"server_content"})))
        elif hasattr(sc, "model_turn"):
            out.append("audio")
        elif hasattr(sc, "output_transcription"):
            out.append("tutor:" + sc.output_transcription.text)
        elif hasattr(sc, "input_transcription"):
            out.append("child:" + sc.input_transcription.text)
        else:
            out.append(next(iter(vars(sc))))
    return out


def created(i="r1", app=False):
    return {"type": "response.created", "response": {"id": i, **({"metadata": {"asked_by": "app"}} if app else {})}}


def audio(i="r1", ms=100, item="a1"):
    # A tone that moves, as talk does: a long silence or one held sound counts as a stuck voice.
    t = np.arange(24 * ms) / 24000
    pcm = (3000 * np.sin(2 * np.pi * (200 + 700 * (t // 0.2 % 5)) * t)).astype("<i2").tobytes()
    return {"type": "response.output_audio.delta", "response_id": i, "item_id": item, "delta": base64.b64encode(pcm).decode()}


def words(t, i="r1"):
    return {"type": "response.output_audio_transcript.delta", "response_id": i, "delta": t}


def done(i="r1", status="completed"):
    return {"type": "response.done", "response": {"id": i, "status": status}}


def call(name="observe_runtime", i="r1", cid="c1"):
    return {"type": "response.output_item.done", "response_id": i, "item": {"type": "function_call", "call_id": cid, "name": name, "arguments": "{}"}}


def heard(text, item="u1"):
    return {"type": "conversation.item.input_audio_transcription.completed", "item_id": item, "transcript": text}


def reply(cid="c1", scheduling="SILENT", **kw):
    return types.FunctionResponse(id=cid, name="observe_runtime", response={"status": "ok"}, scheduling=scheduling, **kw)


BLOB = types.Blob(data=b"\1\0" * 3200, mime_type="audio/pcm;rate=16000")  # 200 ms


async def speak(s):
    await s.send_realtime_input(activity_start=types.ActivityStart())
    await s.send_realtime_input(audio=BLOB)
    await s.send_realtime_input(activity_end=types.ActivityEnd())


def test_the_childs_words_reach_the_client_before_the_tutors_answer():
    async def go(s, ws, server):
        await speak(s)
        assert ws.kinds() == ["input_audio_buffer.clear", "input_audio_buffer.append", "input_audio_buffer.commit", "response.create"]
        await server({"type": "input_audio_buffer.committed", "item_id": "u1"}, created(), audio(), words("Yes!"), done())
        assert seen(s) == ["audio"]
        await server(heard("five"))
        assert seen(s) == ["child:five", "tutor:Yes!", "turn_complete", "session_resumption_update"]
    run(go)


def test_a_late_transcript_does_not_block_the_turn_and_arrives_after_it_marked_late(monkeypatch):
    # 12-30 Make It Happen: "frog do a handstand" came back after the wait and was thrown away, so nothing judged the answer
    # Pip had already praised. It is delivered after the reply, marked late, for the app to pair with that reply.
    monkeypatch.setattr(openai_live, "TRANSCRIPT_WAIT_S", 0.01)

    async def go(s, ws, server):
        await speak(s)
        await server({"type": "input_audio_buffer.committed", "item_id": "u1"}, created(), words("Yes!"), done())
        await asyncio.sleep(0.03)
        assert seen(s)[:2] == ["tutor:Yes!", "turn_complete"]
        await server(heard("five"))
        late = [m for m in list(s.out._queue) if getattr(getattr(m, "server_content", None), "input_transcription", None)]
        assert [m.server_content.input_transcription.text for m in late] == ["five"]
        assert late[0].server_content.input_transcription.late is True
        await server(heard("again"))
        assert "child:again" not in seen(s)
    run(go)


def test_sound_outside_a_turn_is_dropped_and_a_click_asks_for_nothing():
    async def go(s, ws, server):
        await s.send_realtime_input(audio=BLOB)
        assert ws.sent == []
        await s.send_realtime_input(activity_start=types.ActivityStart())
        await s.send_realtime_input(activity_end=types.ActivityEnd())
        assert "input_audio_buffer.commit" not in ws.kinds() and "response.create" not in ws.kinds()
        assert seen(s) == ["turn_complete"]
    run(go)


def test_the_child_can_interrupt_and_the_leftovers_are_dropped():
    async def go(s, ws, server):
        await s.send_realtime_input(text="[ACTIVITY_START] hello")
        await server(created(), audio(ms=5000), words("Look at"))
        await s.send_realtime_input(activity_start=types.ActivityStart())
        cut = next(e for e in ws.sent if e["type"] == "conversation.item.truncate")
        assert cut["item_id"] == "a1" and cut["audio_end_ms"] < 5000
        await server(audio(), words(" the frame"), call(), done(status="cancelled"))
        assert seen(s) == ["audio", "tutor:Look at", "interrupted"]
    run(go)


def test_a_cue_during_speech_is_answered_once_after_the_cancel():
    async def go(s, ws, server):
        await s.send_realtime_input(text="one")
        await server(created())
        await s.send_realtime_input(text="two")
        assert ws.kinds().count("response.create") == 1
        await server(done(status="cancelled"))
        assert ws.kinds().count("response.create") == 2
        await server(created("r2"), words("Two", "r2"), done("r2"))
        assert seen(s)[:3] == ["interrupted", "tutor:Two", "turn_complete"]
    run(go)


def test_a_response_cancelled_before_it_starts_stays_silent():
    async def go(s, ws, server):
        await s.send_realtime_input(text="one")
        await s.send_realtime_input(activity_start=types.ActivityStart())
        await server(created(), audio(), words("One"), done(status="cancelled"))
        assert seen(s) == ["interrupted"]
    run(go)


def test_a_quiet_tool_answer_ends_the_turn_and_later_updates_are_notes():
    async def go(s, ws, server):
        await s.send_realtime_input(text="hi")
        await server(created(), call(), done())
        assert seen(s) == ["call:observe_runtime"]
        await s.send_tool_response(function_responses=[reply(will_continue=True)])
        assert seen(s) == ["turn_complete"]
        await s.send_tool_response(function_responses=[reply(will_continue=True)])
        assert ws.kinds().count("response.create") == 1
        assert seen(s) == []
        await s.send_realtime_input(text="go on")
        assert [e["item"].get("role") or e["item"]["type"] for e in ws.sent if "item" in e] == ["user", "function_call_output", "system", "user"]
    run(go)


def test_a_tool_answer_that_wants_speech_continues_the_same_turn():
    async def go(s, ws, server):
        await s.send_realtime_input(text="hi")
        await server(created(), call())
        await s.send_tool_response(function_responses=[reply(scheduling="WHEN_IDLE")])
        assert ws.kinds().count("response.create") == 1
        await server(done())
        assert ws.kinds().count("response.create") == 2
        await server(created("r2"), words("Here", "r2"), done("r2"))
        assert seen(s)[:3] == ["call:observe_runtime", "tutor:Here", "turn_complete"]
    run(go)


def test_a_tool_that_never_answers_gives_the_floor_back(monkeypatch):
    monkeypatch.setattr(openai_live, "TOOL_WAIT_S", 0.01)

    async def go(s, ws, server):
        await s.send_realtime_input(text="hi")
        await server(created(), call(), done())
        await asyncio.sleep(0.03)
        assert seen(s) == ["call:observe_runtime", "turn_complete"]
    run(go)


def test_automatic_turns_let_the_server_start_the_reply():
    async def go(s, ws, server):
        await s.send_realtime_input(audio=BLOB)
        await server({"type": "input_audio_buffer.speech_started"}, {"type": "input_audio_buffer.committed", "item_id": "u1"}, created(), heard("cat"), words("Cat!"), done())
        assert ws.kinds() == ["input_audio_buffer.append"]
        assert seen(s)[:3] == ["child:cat", "tutor:Cat!", "turn_complete"]
    run(go, manual=False)


def test_receive_ends_with_the_turn_and_a_dead_session_raises():
    async def go(s, ws, server):
        await s.send_realtime_input(text="hi")
        await server(created(), words("Hi"), done())
        assert len([m async for m in s.receive()]) == 2
        await server({"type": "error", "error": {"code": "session_expired", "message": "over"}})
        with pytest.raises(ConnectionError):
            async for _ in s.receive():
                pass
    run(go)


def test_a_line_stuck_on_one_sound_is_stopped_and_said_again_once():
    hiss = (np.random.default_rng(0).normal(0, 1500, 24000 * 5)).astype("<i2").tobytes()

    def chunks(i):
        return [{**audio(i, item=i), "delta": base64.b64encode(hiss[k:k + 9600]).decode()} for k in range(0, len(hiss), 9600)]

    async def go(s, ws, server):
        await s.send_realtime_input(text="say sss")
        await server(created(), *chunks("r1"))
        for _ in range(40):
            await asyncio.sleep(0)
        assert "conversation.item.delete" in ws.kinds() and seen(s).count("interrupted") == 1
        await server(done(status="cancelled"))
        assert ws.kinds().count("response.create") == 2
        await server(created("r2"), *chunks("r2"))
        for _ in range(40):
            await asyncio.sleep(0)
        assert seen(s)[-2:] == ["interrupted", "turn_complete"]
        await server(done("r2", status="cancelled"))
        assert ws.kinds().count("response.create") == 2
    run(go)


def test_talk_is_not_taken_for_a_stuck_sound():
    rng, stuck = np.random.default_rng(0), openai_live.StuckSound()
    t = np.arange(4800) / 24000
    talk = [3000 * np.sin(2 * np.pi * rng.uniform(120, 3000) * t) * rng.uniform(.3, 1) for _ in range(60)]
    assert not any(stuck(x.astype("<i2").tobytes()) for x in talk)
    held = (rng.normal(0, 1500, 24000 * 2)).astype("<i2").tobytes()
    assert not openai_live.StuckSound()(held)


def test_a_voice_that_goes_silent_is_noticed_but_a_pause_is_not():
    rng, t = np.random.default_rng(0), np.arange(4800) / 24000
    word = b"".join((3000 * np.sin(2 * np.pi * rng.uniform(120, 3000) * t)).astype("<i2").tobytes() for _ in range(3))

    def hush(seconds):
        return rng.normal(0, 50, int(24000 * seconds)).astype("<i2").tobytes()
    assert openai_live.StuckSound()(word + hush(5))
    assert not openai_live.StuckSound()(word + hush(2) + word + hush(2))


def test_resampling_keeps_high_sounds_and_does_not_depend_on_chunk_size():
    t = np.arange(16000) / 16000
    for hz in (300, 3000, 6500):  # "s" and "f" live near the top of this range
        x = (8000 * np.sin(2 * np.pi * hz * t)).astype("<i2").tobytes()
        whole = np.frombuffer(openai_live.Upsampler()(x), "<i2")
        up = openai_live.Upsampler()
        parts = np.frombuffer(b"".join(up(x[i:i + 642]) for i in range(0, len(x), 642)), "<i2")
        assert len(whole) == 24000 and np.array_equal(whole, parts)
        spectrum = np.abs(np.fft.rfft(whole[1000:-1000] * np.hanning(22000)))
        peak = np.argmax(spectrum) * 24000 / 22000
        assert abs(peak - hz) < 5
        assert abs(np.sqrt(np.mean(whole[1000:-1000].astype(float) ** 2)) / (8000 / 2 ** .5) - 1) < 0.05


def config(**kw):
    return types.LiveConnectConfig(system_instruction=types.Content(parts=[types.Part(text="You are the tutor.")]),
                                   speech_config=types.SpeechConfig(language_code="en-US"), **kw)


def test_session_config(monkeypatch):
    manual = types.RealtimeInputConfig(automatic_activity_detection=types.AutomaticActivityDetection(disabled=True))
    assert openai_live.session_config(config(realtime_input_config=manual))["audio"]["input"]["turn_detection"]["type"] == "semantic_vad"
    monkeypatch.setattr(openai_live.settings, "LUMINA_OPENAI_TURNS", "app")
    c = openai_live.session_config(config(realtime_input_config=manual, tools=[runtime_tool({"teachingMoves": True})]))
    assert c["audio"]["input"]["turn_detection"] is None and c["instructions"].startswith("You are the tutor.")
    move = next(t for t in c["tools"] if t["name"] == "compose_move")["parameters"]
    assert move["type"] == "object" and move["properties"]["delta"]["enum"] and move["properties"]["values"]["items"] == {"type": "integer"}
    json.dumps(c)
    assert openai_live.session_config(config(), "Be kind.")["instructions"] == "You are the tutor.\n\nBe kind."
    assert openai_live.session_config(config())["audio"]["input"]["turn_detection"]["eagerness"] == "low"
    slow = types.RealtimeInputConfig(automatic_activity_detection=types.AutomaticActivityDetection(silence_duration_ms=2500))
    assert openai_live.session_config(config(realtime_input_config=slow))["audio"]["input"]["turn_detection"]["silence_duration_ms"] == 2500


@contextmanager
def tutor_endpoint(monkeypatch, openai_side, turns, **session):
    """The real endpoint, client messages and all, against a local socket that speaks OpenAI's events. Yields the client, in a lesson."""
    import threading
    import websockets
    from fastapi import FastAPI
    from fastapi.testclient import TestClient
    from firebase_admin import auth
    from app.api.endpoints import lumina_tutor

    box = {}

    async def serve(ready, stop):
        async with websockets.serve(openai_side, "127.0.0.1", 0) as server:
            box["port"] = server.sockets[0].getsockname()[1]
            box["loop"] = asyncio.get_running_loop()
            ready.set()
            await stop.wait()

    ready, stop = threading.Event(), asyncio.Event()
    thread = threading.Thread(target=lambda: asyncio.run(serve(ready, stop)), daemon=True)
    thread.start()
    ready.wait(5)
    monkeypatch.setattr(openai_live, "URL", f"ws://127.0.0.1:{box['port']}/?model=")
    for k, v in dict(LUMINA_HOME_ACCOUNTS="u1", OPENAI_API_KEY="k", LUMINA_OPENAI_TURNS=turns).items():
        monkeypatch.setattr(openai_live.settings, k, v)
    monkeypatch.setattr(auth, "verify_id_token", lambda *a, **k: {"uid": "u1"})
    app = FastAPI()
    app.include_router(lumina_tutor.router)
    with TestClient(app).websocket_connect("/lumina-tutor") as c:
        c.send_json({"type": "authenticate", "token": "t", "session_mode": "standalone", "lesson_context": {"topic": "Counting"},
                     "primitive_context": {"primitive_type": "agent-canvas", "instance_id": "i", "primitive_data": {}, "owns_opening": True,
                                           "audio_input": {"manual_activity": True}}, **session})
        yield c
    box["loop"].call_soon_threadsafe(stop.set)
    thread.join(5)


def test_the_tutor_endpoint_runs_a_manual_turn_on_openai(monkeypatch):
    got = []

    async def openai_side(ws):
        async def say(*events):
            for e in events:
                await ws.send(json.dumps(e))
        n = 0
        async for raw in ws:
            e = json.loads(raw)
            got.append(e)
            if e["type"] == "session.update":
                await say({"type": "session.created"}, {"type": "session.updated"})
            elif e["type"] == "input_audio_buffer.commit":
                await say({"type": "input_audio_buffer.committed", "item_id": "u1"})
            elif e["type"] == "response.create":
                n += 1
                r = f"r{n}"
                await say(created(r), audio(r, item=r), words(f"Line {n}.", r), done(r))
                if n == 2:
                    await say(heard("five"))

    seen_types, said = [], []
    with tutor_endpoint(monkeypatch, openai_side, "app") as c:
        def until(kind, text=None):
            while True:
                m = c.receive_json()
                seen_types.append(m["type"])
                if m["type"] in ("ai_transcription", "user_transcription") and m["content"]:
                    said.append((m["type"][:4], m["content"]))
                if m["type"] == kind and (text is None or m.get("content") == text):
                    return m
        until("auth_success")
        c.send_json({"type": "text", "content": "[ACTIVITY_START] ask how many", "end_of_turn": True})
        assert until("ai_audio")["sampleRate"] == 24000
        until("ai_turn_end")
        c.send_json({"type": "activity_start"})
        c.send_json({"type": "audio", "data": base64.b64encode(BLOB.data).decode()})
        c.send_json({"type": "activity_end"})
        until("ai_transcription", "Line 2.")
        until("ai_turn_end")
    assert said == [("ai_t", "Line 1."), ("user", "five"), ("ai_t", "Line 2.")]
    assert got[0]["session"]["audio"]["input"]["turn_detection"] is None and "Counting" in got[0]["session"]["instructions"]
    assert "ai_error" not in seen_types


@pytest.mark.parametrize("env,token,want", [
    ({}, {"uid": "u1", "email": "mum@home.test", "email_verified": True}, False),
    ({"LUMINA_HOME_ACCOUNTS": "Mum@home.test, u9"}, {"uid": "u1", "email": "mum@home.test", "email_verified": True}, True),
    ({"LUMINA_HOME_ACCOUNTS": "mum@home.test"}, {"uid": "u1", "email": "mum@home.test"}, False),
    ({"LUMINA_HOME_ACCOUNTS": "u9"}, {"uid": "u9"}, True),
    ({"LUMINA_HOME_ACCOUNTS": "mum@home.test"}, {"uid": "u2", "email": "other@family.test", "email_verified": True}, False),
    ({"OPENAI_ZDR_APPROVED": "yes"}, {"uid": "u2", "email": "other@family.test", "email_verified": True}, True),
])
def test_only_the_home_family_gets_the_voice_tutor(monkeypatch, env, token, want):
    monkeypatch.setattr(ai_provider, "settings", N(**{**dict(LUMINA_HOME_ACCOUNTS="", OPENAI_ZDR_APPROVED=""), **env}))
    monkeypatch.setattr(openai_live, "connect", lambda config, rules: "opened")
    assert ai_provider.live_allowed(token) is want
    if want:
        assert openai_live.open_live(None, token) == "opened"
    else:
        with pytest.raises(ai_provider.LearnerDataNotAllowed):
            openai_live.open_live(None, token)


@pytest.mark.parametrize("token,problem", [
    (None, None), ("", None), ("t", auth_errors.InvalidIdTokenError("bad")), ("t", auth_errors.ExpiredIdTokenError("old", None)),
    ("t", auth_errors.UserDisabledError("off"))])
def test_a_missing_or_refused_sign_in_closes_with_its_own_code(monkeypatch, token, problem):
    from fastapi import FastAPI
    from fastapi.testclient import TestClient
    from starlette.websockets import WebSocketDisconnect
    from app.api.endpoints import lumina_tutor

    def verify(*a, **k):
        raise problem or AssertionError("nothing to verify")
    monkeypatch.setattr(auth_errors, "verify_id_token", verify)
    app = FastAPI()
    app.include_router(lumina_tutor.router)
    with TestClient(app).websocket_connect("/lumina-tutor") as c:
        c.send_json({"type": "authenticate", "token": token})
        with pytest.raises(WebSocketDisconnect) as closed:
            c.receive_json()
    assert closed.value.code == ai_provider.LIVE_SIGN_IN_CODE == 4001


def test_the_older_pages_send_text_and_voice_and_keep_only_the_newest_picture():
    async def go(s, ws, server):
        await s.send(input={"data": base64.b64encode(b"\0" * 640).decode(), "mime_type": "audio/pcm;rate=16000"})
        await s.send(input={"data": b"\0" * 640, "mime_type": "audio/pcm"})
        assert ws.kinds() == ["input_audio_buffer.append"] * 2
        for _ in range(2):
            await s.send_realtime_input(video=types.Blob(data=b"jpg", mime_type="image/jpeg"))
        assert ws.kinds()[2:] == ["conversation.item.create"] * 2 + ["conversation.item.delete"]
        assert ws.sent[4]["item_id"] == ws.sent[2]["item"]["id"]
        await s.send(input="hello", end_of_turn=True)
        assert ws.kinds()[-1] == "response.create"
    run(go, manual=False)


def test_a_live_page_opens_with_the_rules_for_a_voice(monkeypatch):
    for k, v in dict(OPENAI_API_KEY="k", LUMINA_HOME_ACCOUNTS="home", OPENAI_ZDR_APPROVED="").items():
        monkeypatch.setattr(ai_provider.settings, k, v)
    monkeypatch.setattr(openai_live, "connect", lambda config, rules: "openai" if "WHEN THE CHILD ANSWERS" in rules else "no rules")
    assert openai_live.open_live(None, {"uid": "home"}) == "openai"


def added(item, phase=None, kind="message", i="r1", name=None):
    return {"type": "response.output_item.added", "response_id": i, "item": {"id": item, "type": kind, **({"phase": phase} if phase else {}), **({"name": name} if name else {})}}


def test_a_spoken_lead_in_is_dropped_only_when_the_real_line_follows():
    lead = [created(), added("a1", "commentary"), audio(), {**words("Okay, got it."), "item_id": "a1"}]

    async def followed(s, ws, server):
        await server(*lead)
        assert seen(s) == []
        await server(added("a2", "final_answer"), audio(item="a2"), {**words("Hold the button!"), "item_id": "a2"}, done())
        assert seen(s)[:3] == ["audio", "tutor:Hold the button!", "turn_complete"]
        assert s.history[-1]["text"] == "Hold the button!"

    async def alone(s, ws, server):
        # Nothing follows: the turn stays open, the lead-in is taken out, and the line is asked for once more.
        await server(*lead, done())
        assert seen(s) == [] and ws.kinds()[-2:] == ["conversation.item.delete", "response.create"]
        again = [{**e, "response_id": "r2"} for e in lead[1:]]
        await server(created("r2"), *again, done("r2"))
        assert seen(s)[:3] == ["audio", "tutor:Okay, got it.", "turn_complete"]  # twice in a row: better than silence
        assert ws.kinds().count("response.create") == 1

    async def alone_then_stopped(s, ws, server):
        await server(*lead)
        await s.send_realtime_input(text="The next task is on screen.")
        await server(done(status="cancelled"))
        assert ws.kinds().count("response.create") == 1  # the new message's own reply, and no other
        assert not any(x.startswith("tutor:") for x in seen(s))

    async def before_a_tool(s, ws, server):
        await server(*lead, added("c1", kind="function_call", name="compose_move"), call("compose_move"))
        assert seen(s) == ["audio", "tutor:Okay, got it.", "call:compose_move"]

    async def before_an_action(s, ws, server):
        lever = {**words("I'm going to pull a help lever to change the screen."), "item_id": "a1"}
        await server(created(), added("a1", "commentary"), audio(), lever, added("c1", kind="function_call", name="perform_runtime_action"),
                     call("perform_runtime_action"), done())
        assert seen(s) == ["call:perform_runtime_action"]
        await s.send_tool_response(function_responses=[types.FunctionResponse(id="c1", name="perform_runtime_action", response={}, scheduling="WHEN_IDLE")])
        assert ws.kinds()[-1] == "response.create"

    async def before_a_look(s, ws, server):
        await server(*lead, added("c1", kind="function_call", name="observe_runtime"), call(), done())
        assert seen(s) == ["call:observe_runtime"]
        await s.send_tool_response(function_responses=[reply(scheduling="SILENT")])
        assert ws.kinds()[-1] == "response.create"

    async def about_itself_before_a_tool(s, ws, server, said="Let me take a quick look at the workspace."):
        about = {**words(said), "item_id": "a1"}
        await server(created(), added("a1", "commentary"), audio(), about, added("c1", kind="function_call"), call(), done())
        assert seen(s) == ["call:observe_runtime"]
        await s.send_tool_response(function_responses=[reply(scheduling="SILENT")])
        assert ws.kinds()[-1] == "response.create"  # the child still gets a line
        await server(created("r2"), {**audio("r2", item="a2")}, done("r2"))
        await s.send_tool_response(function_responses=[reply(scheduling="SILENT")])
        assert ws.kinds().count("response.create") == 1  # a tap on the screen later does not make her speak

    async def about_updates_before_a_tool(s, ws, server):  # Counting to 5, 2026-12-22
        await about_itself_before_a_tool(s, ws, server, "Okay, listen to what the lesson is about, and then we'll check for updates.")
    for scenario in (followed, alone, alone_then_stopped, before_a_tool, before_an_action, before_a_look, about_itself_before_a_tool, about_updates_before_a_tool):
        run(scenario)


def held(ws):
    """The characters OpenAI still has: everything created and not deleted."""
    items = {}
    for e in ws.sent:
        if e["type"] == "conversation.item.create":
            items[e["item"]["id"]] = json.dumps(e["item"])
        elif e["type"] == "conversation.item.delete":
            items.pop(e["item_id"], None)
    return items


def test_a_busy_lesson_does_not_grow_the_conversation():
    """The session of 2026-12-22: 150 screen updates and 48 long messages in six minutes, until each request was over the limit."""
    def screen(n):
        return types.FunctionResponse(id="c1", name="observe_runtime", response={"liveRuntime": f"screen {n} " + "x" * 9000}, scheduling="SILENT")

    async def go(s, ws, server):
        await s.send_realtime_input(text="hi")
        await server(created("r0"), {**call(i="r0"), "item": {**call()["item"], "id": "f1"}})
        await s.send_tool_response(function_responses=[screen(0)])
        await server(done("r0"))
        largest = 0
        for n in range(1, 49):
            for k in range(3):
                await s.send_tool_response(function_responses=[screen(f"{n}-{k}")])
            await s.send_realtime_input(text=f"[PRIMITIVE SWITCH] activity {n} " + "y" * 6700)
            largest = max(largest, sum(map(len, held(ws).values())))
            await server(created(f"r{n}"), words("Go!", f"r{n}"), done(f"r{n}"))
        assert largest < 3.5 * openai_live.CONTEXT_MAX
        left = " ".join(held(ws).values())
        assert "screen 48-2 " in left and "activity 48 " in left
        assert left.count("Update from") == 1 and '"call_id": "c1"' not in left
        # A long time in one activity: its description stays while the talk around it goes.
        for n in range(400):
            await s.send_realtime_input(text=f"note {n} " + "z" * 300)
            await server(created(f"t{n}"), done(f"t{n}"))
        left = " ".join(held(ws).values())
        assert "screen 48-2 " in left and "activity 48 " in left and "note 399 " in left and "note 0 " not in left
    run(go)


def refused(i="r1", wait="10ms"):
    return {"type": "response.done", "response": {"id": i, "status": "failed", "status_details": {"error": {
        "code": "rate_limit_exceeded", "message": f"Rate limit reached: Limit 200000, Used 182910, Requested 42981. Please try again in {wait}."}}}}


def test_a_refused_reply_is_asked_for_again_and_the_turn_stays_open(monkeypatch):
    monkeypatch.setattr(openai_live, "RETRY_WAIT_S", (0.01, 0.02))

    async def go(s, ws, server):
        await speak(s)
        await server({"type": "input_audio_buffer.committed", "item_id": "u1"}, heard("five"), created(), refused())
        assert seen(s) == ["child:five"]
        await asyncio.sleep(0.05)
        assert ws.kinds().count("response.create") == 2
        await server(created("r2"), words("Yes!", "r2"), done("r2"))
        assert seen(s)[:2] == ["tutor:Yes!", "turn_complete"] and s.refusals == 0

    async def spoken_over(s, ws, server):
        await s.send_realtime_input(text="hi")
        await server(created(), refused())
        await s.send_realtime_input(activity_start=types.ActivityStart())
        await asyncio.sleep(0.05)
        assert seen(s) == ["interrupted"] and ws.kinds().count("response.create") == 1

    async def never(s, ws, server):
        await s.send_realtime_input(text="hi")
        for n in range(openai_live.REPLY_RETRIES + 1):
            await server(created(f"r{n}"), refused(f"r{n}"))
            await asyncio.sleep(0.05)
        assert seen(s) == ["ConnectionError"]
    for scenario in (go, spoken_over, never):
        run(scenario)


def test_a_bump_is_not_answered_and_does_not_cost_the_child_their_answer():
    async def bump(s):
        await s.send_realtime_input(activity_start=types.ActivityStart())
        await s.send_realtime_input(audio=BLOB)
        await s.send_realtime_input(activity_end=types.ActivityEnd(), blip=True)

    async def alone(s, ws, server):
        await bump(s)
        assert ws.kinds()[-1] == "input_audio_buffer.clear" and seen(s) == ["turn_complete"]

    async def while_the_tutor_thinks(s, ws, server):
        await speak(s)
        await server({"type": "input_audio_buffer.committed", "item_id": "u1"}, heard("five"), created())
        await bump(s)
        await server(done(status="cancelled"))
        assert ws.kinds().count("response.create") == 2 and ws.kinds().count("input_audio_buffer.commit") == 1
        await server(created("r2"), audio("r2"), words("Yes!", "r2"), done("r2"))
        assert seen(s)[:5] == ["child:five", "interrupted", "audio", "tutor:Yes!", "turn_complete"]
    run(alone)
    run(while_the_tutor_thinks)


def test_a_turn_starts_with_the_sound_just_before_it():
    async def go(s, ws, server):
        for n in range(20):
            await s.send_realtime_input(audio=types.Blob(data=bytes([n, 0]) * 1360, mime_type="audio/pcm;rate=16000"))  # 85 ms
        assert ws.sent == []
        await speak(s)
        assert ws.kinds() == ["input_audio_buffer.clear", "input_audio_buffer.append", "input_audio_buffer.append", "input_audio_buffer.commit", "response.create"]
        assert abs(len(base64.b64decode(ws.sent[1]["audio"])) / 48 - 340) < 2
    run(go)


def test_openai_can_be_given_the_turns(monkeypatch):
    manual = types.RealtimeInputConfig(automatic_activity_detection=types.AutomaticActivityDetection(disabled=True))
    for kind in ("semantic_vad", "server_vad"):
        monkeypatch.setattr(openai_live.settings, "LUMINA_OPENAI_TURNS", kind)
        assert openai_live.session_config(config(realtime_input_config=manual))["audio"]["input"]["turn_detection"]["type"] == kind

    async def go(s, ws, server):
        await speak(s)
        await s.send_realtime_input(audio=BLOB)
        assert ws.kinds() == ["input_audio_buffer.append"] * 2
    run(go, manual=False)


def test_with_openais_turns_the_app_still_steers():
    started, stopped = ({"type": f"input_audio_buffer.speech_{k}", **t} for k, t in (("started", {"audio_start_ms": 1000}), ("stopped", {"audio_end_ms": 2500})))

    async def cue_while_the_child_talks(s, ws, server):
        await server(started)
        await s.send_realtime_input(text="[NEXT_ITEM] ask the next one")
        assert "response.create" not in ws.kinds()
        await server(stopped, {"type": "input_audio_buffer.committed", "item_id": "u1"}, heard("five"), created(), words("Yes!"), done())
        assert seen(s)[:3] == ["child:five", "tutor:Yes!", "turn_complete"] and s.items["u1"][0] == 15
        await s.send_realtime_input(text="another")
        assert ws.kinds()[-1] == "response.create"

    async def by_hand(s, ws, server):
        await s.hold_turns(True)
        await s.send_realtime_input(audio=BLOB)
        assert ws.kinds() == ["input_audio_buffer.clear"]
        await s.hold_turns(False)
        await s.send_realtime_input(audio=BLOB)
        assert ws.kinds()[-1] == "input_audio_buffer.append"

    async def screen_changes(s, ws, server):
        s.answered.add("c1")
        for _ in range(3):
            await s.send_tool_response(function_responses=[reply(will_continue=True)])
        assert ws.sent == []
        await server(started)
        await s.send_tool_response(function_responses=[reply(will_continue=True)])
        assert ws.kinds() == ["conversation.item.create", "conversation.item.delete", "conversation.item.create"]
    for scenario in (cue_while_the_child_talks, by_hand, screen_changes):
        run(scenario, manual=False)


def sound(level, ms=100):
    return types.Blob(data=np.full(16 * ms, int(level * 32768), "<i2").tobytes(), mime_type="audio/pcm;rate=16000")


STARTED, STOPPED = {"type": "input_audio_buffer.speech_started", "audio_start_ms": 1000}, {"type": "input_audio_buffer.speech_stopped", "audio_end_ms": 2500}


def over_the_end_of_a_line(who, frames, setting=True):
    """A 5 s line is made at once and still playing. `who` opens a turn over it, then `frames` arrive. Returns what the client got and what OpenAI was sent."""
    result = {}

    async def go(s, ws, server):
        notes = []
        s.note = lambda event, **f: notes.append((event, f))
        await s.send_realtime_input(text="read the story")
        await server(created(), audio(ms=5000), words("Once upon a time"), done())
        assert seen(s)[-2:] == ["turn_complete", "session_resumption_update"]
        if "client" in who:
            await s.send_realtime_input(activity_start=types.ActivityStart())
        if "openai" in who:
            await server(STARTED)
        for level in frames:
            await s.send_realtime_input(audio=sound(level))
        result.update(got=seen(s), sent=ws.kinds(), notes=notes)
    openai_live.settings.LUMINA_OPENAI_TALK_OVER, before = setting, openai_live.settings.LUMINA_OPENAI_TALK_OVER
    try:
        run(go, manual=False)
    finally:
        openai_live.settings.LUMINA_OPENAI_TALK_OVER = before
    return result


def test_a_child_who_talks_over_the_rest_of_a_line_stops_it_once():
    r = over_the_end_of_a_line(("client", "openai"), [0.2] * 8)
    assert r["got"] == ["interrupted"] and r["sent"].count("conversation.item.truncate") == 1
    assert [n for n, _ in r["notes"]] == ["openai-turn-start", "openai-talked-over"] and r["notes"][1][1]["unplayed_ms"] > 4000


@pytest.mark.parametrize("who,frames,setting", [
    (("client", "openai"), [0.3, 0.2] + [0.02] * 10, True),  # a cough, then the room
    (("openai",), [0.05] * 10, True),                        # OpenAI hears the speakers; the client's higher bar does not open
    (("client",), [0.2] * 10, True),                         # a noise OpenAI knows is not speech
    (("client", "openai"), [0.2] * 10, False),
])
def test_a_cough_a_noise_or_her_own_voice_does_not_stop_her(who, frames, setting):
    r = over_the_end_of_a_line(who, frames, setting)
    assert r["got"] == []
    if setting:
        assert "conversation.item.truncate" not in r["sent"]  # she is heard to the end, so the model remembers all of it


def test_after_the_line_has_played_nothing_is_stopped(monkeypatch):
    async def go(s, ws, server):
        await s.send_realtime_input(text="hi")
        await server(created(), audio(ms=20), words("Hi"), done())
        await asyncio.sleep(0.03)
        seen(s)
        await s.send_realtime_input(activity_start=types.ActivityStart())
        await server(STARTED)
        for _ in range(8):
            await s.send_realtime_input(audio=sound(0.2))
        assert seen(s) == []
    run(go, manual=False)


def test_the_lesson_log_gets_openais_turn_times_and_no_words():
    async def go(s, ws, server):
        notes = []
        s.note = lambda event, **f: notes.append((event, f))
        await server(STARTED)
        await s.send_realtime_input(audio=sound(0.2))
        await asyncio.sleep(0.05)
        await s.send_realtime_input(audio=sound(0.01))
        await server(STOPPED, {"type": "input_audio_buffer.committed", "item_id": "u1"}, heard("the red one"))
        assert [n for n, _ in notes] == ["openai-turn-start", "openai-turn-end", "openai-turn-words"]
        end = notes[1][1]
        assert end["turn_ms"] == 1500 and 45 <= end["quiet_ms"] < 500 and end["loudest"] == 0.2
        assert notes[2][1] == {"words": 3} and "red" not in str(notes)
    run(go, manual=False)


def test_the_page_is_told_to_stop_a_line_talked_over_after_its_turn_ended_and_the_answer_follows(monkeypatch):
    frames = 0

    async def openai_side(ws):
        nonlocal frames

        async def say(*events):
            for e in events:
                await ws.send(json.dumps(e))
        async for raw in ws:
            e = json.loads(raw)
            if e["type"] == "session.update":
                await say({"type": "session.updated"})
            elif e["type"] == "response.create":
                await say(created(), audio(ms=5000), words("A long story."), done())
            elif e["type"] == "input_audio_buffer.append":
                frames += 1
                if frames == 1:
                    await say(STARTED)
            elif e["type"] == "conversation.item.truncate":
                await say(STOPPED, {"type": "input_audio_buffer.committed", "item_id": "u1"}, heard("I want a turn"),
                          created("r2"), audio("r2", item="a2"), words("Your turn!", "r2"), done("r2"))

    order = []
    with tutor_endpoint(monkeypatch, openai_side, "semantic_vad") as c:
        def until(kind):
            while True:
                m = c.receive_json()
                if m["type"] in ("ai_interrupted", "ai_turn_end") or m["type"].endswith("_transcription") and m["content"]:
                    entry = m.get("content") or m["type"]
                    if order[-1:] != [entry]:  # the endpoint sends each turn end twice
                        order.append(entry)
                if m["type"] == kind:
                    return
        until("auth_success")
        c.send_json({"type": "text", "content": "[ACTIVITY_START] tell the story", "end_of_turn": True})
        until("ai_turn_end")
        c.send_json({"type": "activity_start"})
        for _ in range(12):
            c.send_json({"type": "audio", "data": base64.b64encode(sound(0.2).data).decode()})
            time.sleep(0.02)
        until("ai_interrupted")
        until("ai_turn_end")
    assert order == ["A long story.", "ai_turn_end", "ai_interrupted", "I want a turn", "Your turn!", "ai_turn_end"]


def test_a_reply_that_gets_only_its_line():
    """The app knows the words, so the reply gets them without the conversation, and a refused reply is asked for the same way."""
    async def scenario(s, ws, server):
        await s.send_realtime_input(text="A task opened. " + "notes " * 50, alone={"instructions": "Be Pip.", "text": 'Say exactly this: "Find S."'})
        asked = ws.sent[-1]["response"]
        assert asked["instructions"] == "Be Pip." and asked["tool_choice"] == "none" and "conversation" not in asked
        assert [c["text"] for i in asked["input"] for c in i["content"]] == ['Say exactly this: "Find S."']
        await server(created(), audio(), words("Find S."), done())
        await s.send_realtime_input(text="The next message has the whole conversation again.")
        assert "response" not in ws.sent[-1]
    run(scenario)


REFUSAL = ["I", " can\u2019t", " do", " it", " exactly", " as written, but I can help with something fun instead."]


def test_a_reply_that_turns_the_line_down_is_never_heard_and_the_line_is_asked_for_in_other_words():
    """Fence the Sheep opened with "I can't do it exactly as written, but I can help with something fun instead." (2026-12-24)."""
    async def scenario(s, ws, server):
        await s.send_realtime_input(text="A task opened.", alone=just_the_line("Two sheep! One fence round them both!", "preschool"))
        await server(created(), audio(), *(words(w) for w in REFUSAL), audio(), done(status="cancelled"))
        assert seen(s) == [] and "response.cancel" in ws.kinds()
        assert {"type": "conversation.item.delete", "item_id": "a1"} in ws.sent
        asks = [e["response"]["input"][0]["content"][0]["text"] for e in ws.sent if e["type"] == "response.create"]
        assert len(asks) == 2 and asks[0] != asks[1] and "exactly" not in "".join(asks) and "Two sheep! One fence round them both!" in asks[1]
        await server(created("r2"), audio("r2", item="a2"), words("Two sheep!", "r2"), done("r2"))
        assert [x for x in seen(s) if x != "session_resumption_update"] == ["audio", "tutor:Two sheep!", "turn_complete"]
        assert not any("can't" in t["text"] or "\u2019t" in t["text"] for t in s.history)
        # The next line is asked for the usual way.
        await s.send_realtime_input(text="A task opened.", alone=just_the_line("Three sheep!", "preschool"))
        assert ws.sent[-1]["response"]["input"][0]["content"][0]["text"] == just_the_line("Three sheep!", "preschool")["text"]
    run(scenario)


PICK = "Which one digs the hole? Tap the excavator."


@pytest.mark.parametrize("line", [
    "I can't repeat that word-for-word. But I can say something like, choose the correct vehicle and tap it.",
    "Sure! I'll say the line now and then stop.", "Okay, here is what I would tell the child about it.", "I don't have the words for this one, friend.",
    "Hmm, let me think about how to put this nicely.",
])
def test_a_line_the_model_answers_instead_of_saying_is_never_heard(line):
    """The backhoe lesson, 2026-12-28. The refusal had hyphens the list of refusals did not, so the words are held to the line itself."""
    async def scenario(s, ws, server):
        await s.send_realtime_input(text="A task opened.", alone=just_the_line(PICK, "preschool"))
        await server(created(app=True), audio(), *(words(w + " ") for w in line.split(" ")), done(status="cancelled"))
        assert seen(s) == [] and len(asked_lines(ws)) == 2 and asked_lines(ws)[1] == just_the_line(PICK, "preschool")["again"]
        await server(created("r2", app=True), audio("r2", item="a2"), words(PICK, "r2"), done("r2"))
        assert "audio" in seen(s)
    run(scenario)


@pytest.mark.parametrize("said", [PICK, "Ooh! Which one digs the hole? Tap the excavator!", "Which machine digs the hole? Tap the excavator.", "Which"])
def test_a_line_said_nearly_as_written_is_heard_at_once(said):
    async def scenario(s, ws, server):
        await s.send_realtime_input(text="A task opened.", alone=just_the_line(PICK, "preschool"))
        await server(created(app=True), audio(), *(words(w + " ") for w in said.split(" ")), done())
        got = seen(s)
        assert "".join(x[6:] for x in got if x.startswith("tutor:")).split() == said.split() and len(asked_lines(ws)) == 1
    run(scenario)


def test_the_openings_of_the_backhoe_lesson():
    """The first line of the same run: a greeting of the model's own, without Pip's name or the hello."""
    hello = "Hi, I'm Pip! Today we're learning about backhoes and excavators. Let's get started!"
    assert openai_live.strays(hello, "Okay, fun time! We're learning about big machines, so let's start", False)
    assert openai_live.strays("Tap the part that carries dirt.", "I can't copy that exact phrase as written, but", False)
    assert openai_live.strays("It roll, and tracks crawl along the ground.", "It rolls, and tracks crawl along", False) is False
    assert openai_live.strays("Yes, that's the front bucket!", "Yes! That's ", False) is False


def test_a_line_of_the_apps_that_sounds_like_a_refusal_is_still_said():
    async def scenario(s, ws, server):
        line = "I can't do that, but I can roll! What am I?"
        await s.send_realtime_input(text="A task opened.", alone=just_the_line(line, "preschool"))
        await server(created(app=True), audio(), words(line), done())
        assert "audio" in seen(s) and len(asked_lines(ws)) == 1
    run(scenario)


def test_turned_down_twice_the_turn_ends_in_silence():
    async def scenario(s, ws, server):
        await s.send_realtime_input(text="Hello")
        for r in ("r1", "r2"):
            await server(created(r), audio(r, item=r), words("I'm sorry, but I can't help with that.", r), done(r))
        assert seen(s) == ["turn_complete"] and ws.kinds().count("response.create") == 2
    run(scenario)


def test_a_child_who_talks_while_a_reply_is_weighed_hears_none_of_it():
    async def scenario(s, ws, server):
        await s.send_realtime_input(text="Hello")
        await server(created(), audio(), words("I can't"))
        await speak(s)
        await server(words(" do it exactly as written"), done(status="cancelled"))
        assert "audio" not in seen(s) and ws.kinds().count("response.create") == 2
    run(scenario)


@pytest.mark.parametrize("line", [
    "I can't hear you! Say it again!", "I can't tell you, but I can help you start!", "I can't do it for you, but let's start together!",
    "I can't find my sheep! Can you help?", "I can't do it! Can you?", "Sorry, I can't say it for you, but you can!", "I see two sheep!", "I'm so happy! You did it!",
    "Two sheep! One fence round them both!", "I",
])
def test_what_pip_may_say_is_heard_whole(line):
    async def scenario(s, ws, server):
        await s.send_realtime_input(text="Hello")
        parts = line.split(" ")
        await server(created(), audio(), *(words(w + " ") for w in parts), audio(), done())
        got = seen(s)
        assert "".join(x[6:] for x in got if x.startswith("tutor:")).split() == parts and got.count("audio") == 2
        assert ws.kinds().count("response.create") == 1
    run(scenario)


@pytest.mark.parametrize("line", [
    "I can't do it exactly as written, but I can help with something fun instead.", "I cannot say that word for word.", "Sorry, I can't do that.",
    "I'm not able to help with that.", "I can't do that, but I can help with a game!", "As an AI, I can't draw a fence.",
])
def test_the_ways_a_model_turns_a_request_down(line):
    assert openai_live.DECLINES.match(line)


def test_the_watched_screen_is_a_note_from_the_first_update():
    async def scenario(s, ws, server):
        await s.send_tool_response(function_responses=[types.FunctionResponse(id="watch", name="observe_runtime", response={"n": 1}, scheduling="SILENT")])
        assert ws.sent == []  # no call to answer, and nothing to say
        await s.send_realtime_input(text="Hello")
        assert "Update from observe_runtime" in ws.sent[0]["item"]["content"][0]["text"]
    run(scenario)


def test_a_voice_that_sticks_after_the_line_ends_there_and_is_not_heard():
    hiss = (np.random.default_rng(0).normal(0, 1500, 24000 * 5)).astype("<i2").tobytes()
    stuck = [{**audio(), "delta": base64.b64encode(hiss[k:k + 9600]).decode()} for k in range(0, len(hiss), 9600)]

    async def go(s, ws, server, line="Yes, four pigs!", replies=1):
        await s.send_realtime_input(text="right")
        await server(created(), audio(ms=1500), words(line), *stuck)
        for _ in range(60):
            await asyncio.sleep(0)
        got = seen(s)
        assert got.count("audio") <= 8  # the line and about a second, not three seconds of hiss
        assert ("interrupted" in got) == (replies == 2) and ("turn_complete" in got) == (replies == 1)
        await server(done(status="cancelled"))
        assert ws.kinds().count("response.create") == replies

    async def cut_short(s, ws, server):  # the words ran ahead of the voice: most of the line was never heard
        await go(s, ws, server, "Listen. The first sound in moon is mmm, and the first sound in sun is sss.", 2)
    run(go)
    run(cut_short)


def test_a_sound_held_on_purpose_is_heard_whole():
    held = (np.random.default_rng(0).normal(0, 1500, 24000 * 2)).astype("<i2").tobytes()

    async def go(s, ws, server):
        await s.send_realtime_input(text="say sss")
        await server(created(), *[{**audio(), "delta": base64.b64encode(held[k:k + 9600]).decode()} for k in range(0, len(held), 9600)], words("Sss."), done())
        got = seen(s)
        assert got.count("audio") == 10 and "turn_complete" in got and "interrupted" not in got
    run(go)


COMMITTED = {"type": "input_audio_buffer.committed", "item_id": "u1"}
PRAISE = {"instructions": "Be Pip.", "text": "Their try is right.", "praise": "yes"}


def asked_lines(ws):
    return [e["response"]["input"][0]["content"][0]["text"] for e in ws.sent if e["type"] == "response.create" and "response" in e]


def test_a_praise_that_came_while_the_child_talked_is_said_when_they_stop():
    """Hide by Color, 2026-12-24: sent 0.7 s into the child's turn, the praise was never heard."""
    async def scenario(s, ws, server):
        await server(STARTED)
        await s.send_realtime_input(text="The board checked it: right.", alone=PRAISE)
        assert asked_lines(ws) == []
        # The child stops and starts again at once: OpenAI's reply is cancelled before it begins.
        await server(STOPPED, COMMITTED, STARTED, created(), done(status="cancelled"))
        assert asked_lines(ws) == []
        await server(STOPPED, {**COMMITTED, "item_id": "u2"}, created("r2"))
        assert ws.sent[-1] == {"type": "response.cancel", "response_id": "r2"}
        await server(audio("r2"), words("Tell me more", "r2"), done("r2", status="cancelled"))
        assert asked_lines(ws) == ["Their try is right."]
        await server(heard("yay"), {**heard("yay"), "item_id": "u2"}, created("r3", app=True), audio("r3"), words("Yes, you hid Froggy!", "r3"), done("r3"))
        got = seen(s)
        assert "tutor:Yes, you hid Froggy!" in got and "tutor:Tell me more" not in got and got.count("turn_complete") == 1
        # Heard, so the child's next words get an answer of their own.
        await server(STARTED, STOPPED, {**COMMITTED, "item_id": "u3"}, created("r4"), words("Hi!", "r4"))
        assert ws.kinds()[-1] != "response.cancel" and len(asked_lines(ws)) == 1
    run(scenario, manual=False)


def test_a_line_stopped_before_any_sound_is_said_when_the_child_stops():
    async def scenario(s, ws, server):
        await s.send_realtime_input(text="A task opened.", alone=just_the_line("Find S.", "K"))
        await server(created(app=True), STARTED, done(status="cancelled"), STOPPED, COMMITTED, created("r2"), done("r2", status="cancelled"))
        assert len(asked_lines(ws)) == 2 and asked_lines(ws)[0] == asked_lines(ws)[1]
    run(scenario, manual=False)


def test_an_owed_line_does_not_wait_for_a_reply_openai_never_starts(monkeypatch):
    monkeypatch.setattr(openai_live, "OWED_WAIT_S", 0.02)

    async def scenario(s, ws, server):
        await server(STARTED)
        await s.send_realtime_input(text="right", alone=PRAISE)
        await server(STOPPED, COMMITTED)
        assert asked_lines(ws) == []
        await asyncio.sleep(0.05)
        assert asked_lines(ws) == ["Their try is right."]
    run(scenario, manual=False)


@pytest.mark.parametrize("alone,again", [(PRAISE, 1), (just_the_line("Find S.", "K"), 0)])
def test_a_praise_talked_over_at_its_start_is_said_once_more_and_no_more(alone, again):
    """Fence the Sheep, 2026-12-24: one word over the praise got "I heard you spot a change, let's figure out what it should do"."""
    async def talk_over(s, server, n):
        await s.send_realtime_input(activity_start=types.ActivityStart())
        await server(STARTED)
        for _ in range(6):
            await s.send_realtime_input(audio=sound(0.2))
        await server(STOPPED, {**COMMITTED, "item_id": f"u{n}"}, created(f"theirs{n}"), done(f"theirs{n}", status="cancelled"))
        await s.send_realtime_input(activity_end=types.ActivityEnd())

    async def scenario(s, ws, server):
        await s.send_realtime_input(text="right", alone=alone)
        await server(created(app=True), audio(ms=6000), words("Yes, the sheep are inside!"), done())
        await talk_over(s, server, 1)
        assert len(asked_lines(ws)) == 1 + again
        if again:
            await server(created("r2", app=True), audio("r2", ms=6000, item="a2"), words("Yes!", "r2"), done("r2"))
            await talk_over(s, server, 2)
            assert len(asked_lines(ws)) == 2
    run(scenario, manual=False)


def test_a_new_tasks_line_takes_the_place_of_an_answer_nobody_has_heard():
    """Hide by Color, 2026-12-24: a turn with no words was answered with Kitty's task, and then the task's own line said it again."""
    async def unheard(s, ws, server):
        await server(STARTED, STOPPED, COMMITTED, created())
        assert await s.drop_unheard_answer() is True
        await server(audio(), words("Kitty wants to hide, so touch the cat."), heard(""))
        await s.send_realtime_input(text="A task opened.", alone=just_the_line("Which colour hides Kitty?", "K"))
        await server(done(status="cancelled"), created("r2", app=True), audio("r2"), words("Which colour hides Kitty?", "r2"), done("r2"))
        got = seen(s)
        assert [x for x in got if x.startswith("tutor:")] == ["tutor:Which colour hides Kitty?"] and "interrupted" not in got

    async def not_started_yet(s, ws, server):
        await server(STARTED, STOPPED, COMMITTED)
        assert await s.drop_unheard_answer() is True
        await s.send_realtime_input(text="A task opened.", alone=just_the_line("Which colour hides Kitty?", "K"))
        await server(created(), done(status="cancelled"))
        assert len(asked_lines(ws)) == 1

    async def already_heard(s, ws, server):
        await server(STARTED, STOPPED, COMMITTED, created(), audio(), words("Kitty wants to hide."))
        assert await s.drop_unheard_answer() is False

    async def the_apps_own_line(s, ws, server):
        await s.send_realtime_input(text="right", alone=PRAISE)
        await server(created(app=True))
        assert await s.drop_unheard_answer() is False
    for scenario in (unheard, not_started_yet, already_heard, the_apps_own_line):
        run(scenario, manual=False)


def test_openais_reply_is_told_from_the_apps_whatever_order_the_events_come_in():
    async def the_old_reply_ends_late(s, ws, server):
        await s.send_realtime_input(text="right", alone=PRAISE)
        await server(created(app=True), STARTED, STOPPED, COMMITTED, done(status="cancelled"), created("r2"))
        assert ws.sent[-1] == {"type": "response.cancel", "response_id": "r2"}
        await server(done("r2", status="cancelled"))
        assert len(asked_lines(ws)) == 2

    async def both_at_once(s, ws, server):
        await s.send_realtime_input(text="right", alone=PRAISE)
        await server(created("theirs"), {"type": "error", "error": {"code": "conversation_already_has_active_response", "event_id": "ask"}},
                     words("Tell me more", "theirs"), done("theirs", status="cancelled"))
        assert len(asked_lines(ws)) == 2 and "tutor:Tell me more" not in seen(s)
    for scenario in (the_old_reply_ends_late, both_at_once):
        run(scenario, manual=False)


def test_a_second_task_line_waits_for_a_praise_that_is_owed():
    async def scenario(s, ws, server):
        await server(STARTED)
        await s.send_realtime_input(text="right", alone=PRAISE)
        await server(STOPPED, COMMITTED)
        assert await s.drop_unheard_answer() is False
    run(scenario, manual=False)


def test_through_the_endpoint_a_new_task_is_said_once_when_a_noise_was_being_answered(monkeypatch):
    """The whole path of the Kitty case: the gate, the adapter and what the page is sent."""
    got = []

    async def openai_side(ws):
        async def say(*events):
            for e in events:
                await ws.send(json.dumps(e))
        async for raw in ws:
            e = json.loads(raw)
            got.append(e)
            if e["type"] == "session.update":
                await say({"type": "session.created"}, {"type": "session.updated"})
            elif e["type"] == "input_audio_buffer.append" and sum(x["type"] == "input_audio_buffer.append" for x in got) == 1:
                await say(STARTED, STOPPED, COMMITTED, created("theirs"))
            elif e["type"] == "response.cancel":
                await say(audio("theirs"), words("Kitty wants to hide, so touch the cat.", "theirs"), done("theirs", status="cancelled"))
            elif e["type"] == "response.create":
                await say(created("ours", app=True), audio("ours", item="a2"), words("Which colour hides Kitty?", "ours"), done("ours"), heard(""))

    said, kinds = [], []
    with tutor_endpoint(monkeypatch, openai_side, "semantic_vad") as c:
        while c.receive_json()["type"] != "auth_success":
            pass
        c.send_json({"type": "activity_start"})
        c.send_json({"type": "audio", "data": base64.b64encode(BLOB.data).decode()})
        c.send_json({"type": "activity_end"})
        time.sleep(0.2)
        c.send_json({"type": "text", "content": "A task opened.", "end_of_turn": True, "say": "Which colour hides Kitty?"})
        while not kinds or kinds[-1] != "ai_turn_end":
            m = c.receive_json()
            kinds.append(m["type"])
            if m["type"] == "ai_transcription" and m["content"]:
                said.append(m["content"])
    assert said == ["Which colour hides Kitty?"] and "ai_interrupted" not in kinds
    assert [e["response_id"] for e in got if e["type"] == "response.cancel"] == ["theirs"]


def test_under_the_lesson_director_the_child_is_heard_and_only_the_apps_lines_are_said(monkeypatch):
    """Lesson director (2026-12-27): the child's words are written down and passed on, and nothing answers them on its own."""
    async def manual_turn(s, ws, server):
        await speak(s)
        assert ws.kinds() == ["input_audio_buffer.clear", "input_audio_buffer.append", "input_audio_buffer.commit"]
        await server({"type": "input_audio_buffer.committed", "item_id": "u1"}, heard("the bucket"))
        assert seen(s) == ["turn_complete", "child:the bucket"]
        await s.send_realtime_input(text="Say exactly this", alone={"instructions": "x", "text": "Yes, the bucket digs!"})
        assert ws.kinds()[-1] == "response.create"
    run(manual_turn, listen_only=True)

    async def server_turns(s, ws, server):
        await server({"type": "input_audio_buffer.speech_started", "audio_start_ms": 1000})
        await s.send_realtime_input(text="Say exactly this", alone={"instructions": "x", "text": "Look at the wheels!"})
        assert ws.kinds()[-1] == "response.create"  # the app's line is not held for a reply OpenAI will never start
    run(server_turns, manual=False, listen_only=True)
    for kind in ("semantic_vad", "server_vad"):
        monkeypatch.setattr(openai_live.settings, "LUMINA_OPENAI_TURNS", kind)
        heard_only = openai_live.session_config(config(), listen_only=True)["audio"]["input"]["turn_detection"]
        assert heard_only["type"] == kind and heard_only["create_response"] is False
    monkeypatch.setattr(openai_live.settings, "LUMINA_OPENAI_TURNS", "")
    assert openai_live.session_config(config())["audio"]["input"]["turn_detection"]["create_response"] is True


@pytest.mark.parametrize("child, again", [("", True), ("We go.", False)])
def test_a_director_line_cut_off_by_a_noise_is_said_again_and_by_the_child_is_not(child, again):
    """Excavator, 2026-12-28: a sound with no words in it cut a line, and nothing told the child what to do."""
    async def scenario(s, ws, server):
        await s.send_realtime_input(text="(the tutor's line)", alone=just_the_line("Tap the bucket.", "K"))
        await server(created(app=True), words("Tap the"), audio(ms=300))
        await server({"type": "input_audio_buffer.speech_started", "audio_start_ms": 1000}, done(status="cancelled"),
                     {"type": "input_audio_buffer.speech_stopped", "audio_end_ms": 1400}, {"type": "input_audio_buffer.committed", "item_id": "u1"},
                     {"type": "conversation.item.input_audio_transcription.completed", "item_id": "u1", "transcript": child})
        asked = [e for e in ws.sent if e["type"] == "response.create"]
        assert len(asked) == (2 if again else 1)
        assert all("Tap the bucket." in e["response"]["input"][0]["content"][0]["text"] for e in asked)
    run(scenario, manual=False, listen_only=True)


def test_the_director_closes_the_childs_turn_sooner(monkeypatch):
    monkeypatch.setattr(openai_live.settings, "LUMINA_OPENAI_TURNS", "semantic_vad")
    assert openai_live.turn_detection(None, listen_only=True)["eagerness"] == "high"
    assert openai_live.turn_detection(None)["eagerness"] == "auto"


def test_a_press_nobody_answered_says_how_loud_it_was():
    async def scenario(s, ws, server):
        notes = []
        s.note = lambda event, **fields: notes.append((event, fields))
        await s.send_realtime_input(activity_start=types.ActivityStart())
        await s.send_realtime_input(audio=types.Blob(data=(np.ones(1600) * 3000).astype("<i2").tobytes(), mime_type="audio/pcm;rate=16000"))
        await s.send_realtime_input(activity_end=types.ActivityEnd())
        assert notes[0][0] == "client-mic" and notes[0][1]["loudest"] > 0.05 and notes[0][1]["openai_open"] is False
    run(scenario, manual=False, listen_only=True)


@pytest.mark.parametrize("cut_in", [True, False])
def test_an_answers_line_stops_one_that_is_still_playing(cut_in):
    """A line is made in a second and plays for four: Pip's reply to a tap waited behind the rest of it (2026-12-28)."""
    async def scenario(s, ws, server):
        await s.send_realtime_input(text="(the tutor's line)", alone=just_the_line("The bucket scoops the dirt.", "K"))
        await server(created(app=True), words("The bucket scoops"), audio(ms=4000), done())
        seen(s)
        await s.send_realtime_input(text="(the tutor's line)", alone=just_the_line("Yes! The tracks!", "K"), cut_in=cut_in)
        assert ("interrupted" in seen(s)) is cut_in
        assert (s.plays_until < time.monotonic()) is cut_in
    run(scenario, manual=False, listen_only=True)


@pytest.mark.parametrize("line, said, over, astray", [
    ("sss", "Sss, whisper now... then clap!", True, True), ("A.", "A! Woo! Press the red button, A comes out to play!", True, True),
    ("/t/", "Yoo-hoo! That little sound is", False, True), ("sss", "Sssss.", True, False), ("sss", "Sss", False, None), ("sun", "Ssssuuunnn.", True, False),
    ("sss", "", True, False), ("The bucket digs the dirt.", "The bucket digs", False, False)])
def test_a_tapped_sound_is_only_that_sound(line, said, over, astray):
    """Letter S lesson, 2026-12-28: the voice made a game of single sounds, and told the child to press a button that was not there."""
    assert openai_live.strays(line, said, over) is astray


def test_a_tapped_sound_is_asked_for_in_the_activitys_words():
    ask = 'The learner tapped something on the screen to hear it. Say only the sound "sss", once, and not a letter name or a word.'
    short = just_the_line("sss", "K", ask)
    assert short["text"] == ask and "game" not in short["text"] and short["line"] == "sss"
    assert "These are your words" in just_the_line("Which one starts like sun?", "K", ask)["text"]


@pytest.mark.parametrize("level, unheard", [(3000, True), (300, False)])
def test_a_hum_with_no_words_in_it_is_still_the_childs_turn(level, unheard):
    """An "mmmm" was written down as nothing, so nobody answered it for fifteen seconds (2026-12-28). A quiet room is no turn."""
    async def scenario(s, ws, server):
        notes = []
        s.note = lambda event, **fields: notes.append((event, fields))
        await server({"type": "input_audio_buffer.speech_started", "audio_start_ms": 0})
        for _ in range(8):
            await s.send_realtime_input(audio=types.Blob(data=(np.ones(1600) * level).astype("<i2").tobytes(), mime_type="audio/pcm;rate=16000"))
        await server({"type": "input_audio_buffer.speech_stopped", "audio_end_ms": 800}, {"type": "input_audio_buffer.committed", "item_id": "u1"},
                     {"type": "conversation.item.input_audio_transcription.completed", "item_id": "u1", "transcript": ""})
        assert next(f for e, f in notes if e == "openai-turn-words").get("unheard", False) is unheard
    run(scenario, manual=False, listen_only=True)


# ── A spoken question: the tutor hears the recording and answers it (Chris, 2027-01-02) ──────────────────────────────

def mic(level, ms=100):
    return types.Blob(data=(np.ones(16 * ms) * level).astype("<i2").tobytes(), mime_type="audio/pcm;rate=16000")


def question(i="moon", last=False):
    return {"id": i, **for_a_spoken_answer(f'What is the first sound in "{i}"?', '"fff".', "K", "fff", last)}


def asked_for(ws):
    return [e["response"] for e in ws.sent if e["type"] == "response.create"]


async def press(s, level=6000, frames=6):
    """A sound only the client's detector found."""
    await s.send_realtime_input(activity_start=types.ActivityStart())
    for _ in range(frames):
        await s.send_realtime_input(audio=mic(level))
    await s.send_realtime_input(activity_end=types.ActivityEnd())


@pytest.mark.parametrize("level, answers", [(6000, 1), (1200, 0)])
def test_a_sound_openai_takes_for_no_speech_is_heard_and_answered(level, answers):
    """Five loud "fff"s opened no turn and got silence. The room (under 0.07) gets no reply."""
    async def scenario(s, ws, server):
        await s.ask(question())
        await press(s, level)
        assert len(asked_for(ws)) == answers
        if answers:
            [text, sound] = asked_for(ws)[0]["input"][0]["content"]
            assert sound["type"] == "input_audio" and len(base64.b64decode(sound["audio"])) > 20000
            assert "SOUND" in asked_for(ws)[0]["instructions"] and "fff" in asked_for(ws)[0]["instructions"]
            told = s.out.get_nowait().server_content.input_transcription
            assert told.unheard and told.question == "moon"  # the app learns that the child answered, before her words
    run(scenario, manual=False, listen_only=True)


def test_without_a_spoken_question_the_directed_tutor_answers_nobody():
    async def scenario(s, ws, server):
        await press(s)
        await s.ask(question())
        await s.ask(None)
        await press(s)
        assert not asked_for(ws)
    run(scenario, manual=False, listen_only=True)


def test_a_turn_openai_finds_gets_one_reply_and_her_words_follow_the_childs():
    async def scenario(s, ws, server):
        await s.ask(question())
        await s.send_realtime_input(activity_start=types.ActivityStart())
        await server({"type": "input_audio_buffer.speech_started", "audio_start_ms": 0})
        for _ in range(6):
            await s.send_realtime_input(audio=mic(6000))
        await s.send_realtime_input(activity_end=types.ActivityEnd())
        assert not asked_for(ws)  # OpenAI's turn is open: its end is the end of the answer
        await server({"type": "input_audio_buffer.speech_stopped", "audio_end_ms": 600}, {"type": "input_audio_buffer.committed", "item_id": "u1"})
        assert len(asked_for(ws)) == 1
        await server(created(app=True), words("Yes, fff!"), audio(), done(), heard("Er."))
        assert [x for x in seen(s) if x != "audio"][:2] == ["child:Er.", "tutor:Yes, fff!"]
        assert len(asked_for(ws)) == 1
    run(scenario, manual=False, listen_only=True)


def test_a_sound_begun_before_the_question_answers_the_one_before_it():
    """ "Mm." for moon ended a moment after sun opened, and was judged as sun."""
    async def scenario(s, ws, server):
        await s.ask(question("moon"))
        await server({"type": "input_audio_buffer.speech_started", "audio_start_ms": 0})
        await s.send_realtime_input(audio=mic(6000))
        await asyncio.sleep(0.01)
        await s.ask(question("sun"))
        await server({"type": "input_audio_buffer.speech_stopped", "audio_end_ms": 600}, {"type": "input_audio_buffer.committed", "item_id": "u1"}, heard("Mm."))
        assert not asked_for(ws)
        assert s.out.get_nowait().server_content.input_transcription.question == "moon"
    run(scenario, manual=False, listen_only=True)


def test_a_child_who_goes_on_talking_is_answered_about_all_of_it():
    async def scenario(s, ws, server):
        await s.ask(question())
        await press(s)
        await s.send_realtime_input(activity_start=types.ActivityStart())
        await server(created(app=True), {"type": "input_audio_buffer.speech_started", "audio_start_ms": 0}, done(status="cancelled"))
        for _ in range(6):
            await s.send_realtime_input(audio=mic(6000))
        await server({"type": "input_audio_buffer.speech_stopped", "audio_end_ms": 600}, {"type": "input_audio_buffer.committed", "item_id": "u1"})
        first, second = [len(r["input"][0]["content"][1]["audio"]) for r in asked_for(ws)]
        assert second > 1.8 * first
    run(scenario, manual=False, listen_only=True)


def test_an_unclear_verdict_has_her_hear_the_same_recording_again():
    async def scenario(s, ws, server):
        await s.ask(question())
        assert not await s.say_plainly()
        await press(s)
        await server(created(app=True), words("Oh, nice and long!"), audio(), done())
        assert await s.say_plainly()
        one, two = [r["input"][0]["content"] for r in asked_for(ws)]
        assert one[1] == two[1] and "plainly" in two[0]["text"]
    run(scenario, manual=False, listen_only=True)


def test_her_own_voice_from_the_speakers_does_not_answer_her():
    async def scenario(s, ws, server):
        await s.ask(question())
        s.plays_until = time.monotonic() + 5
        await press(s)
        assert not asked_for(ws)
    run(scenario, manual=False, listen_only=True)


def test_an_ordinary_lesson_keeps_openais_own_reply():
    async def scenario(s, ws, server):
        await s.ask(question())
        await server({"type": "input_audio_buffer.speech_started", "audio_start_ms": 0})
        await s.send_realtime_input(audio=mic(6000))
        await server({"type": "input_audio_buffer.speech_stopped", "audio_end_ms": 600}, {"type": "input_audio_buffer.committed", "item_id": "u1"})
        assert not asked_for(ws)
    run(scenario, manual=False)


def test_the_last_try_is_told_the_answer_and_the_others_never():
    assert "tell them the answer" in question(last=True)["instructions"] and "Never say the right answer" in question()["instructions"]
    assert "is a SOUND" not in for_a_spoken_answer("How many?", "4", "K")["instructions"]


def test_a_hissed_sound_reaches_pip_and_her_words_come_back_through_the_endpoint(monkeypatch):
    """The whole relay as the beta runs it: the app's question, a "fff" OpenAI's detector never reports, her reply, and a second look."""
    got = []

    async def openai_side(ws):
        async def say(*events):
            for e in events:
                await ws.send(json.dumps(e))
        n = 0
        async for raw in ws:
            e = json.loads(raw)
            if e["type"] == "session.update":
                await say({"type": "session.created"}, {"type": "session.updated"})
            elif e["type"] == "response.create":
                n += 1
                got.append(e["response"])
                await say(created(f"r{n}", app=True), words("Yes, fff!", f"r{n}"), audio(f"r{n}", item=f"a{n}"), done(f"r{n}"))

    with tutor_endpoint(monkeypatch, openai_side, "semantic_vad", session_mode="lesson", director=True) as c:
        def until(kind):
            while True:
                m = c.receive_json()
                if m["type"] == kind:
                    return m
        c.send_json({"type": "spoken_question", "question": {"id": "b|0:s", "task": "What is the first sound in fish?", "answer": '"fff".', "sound": "fff"}})
        time.sleep(0.3)
        c.send_json({"type": "activity_start"})
        for _ in range(6):
            c.send_json({"type": "audio", "data": base64.b64encode(mic(6000).data).decode()})
        c.send_json({"type": "activity_end"})
        child = until("user_transcription")
        assert child["unheard"] is True and child["question"] == "b|0:s"
        assert until("ai_transcription")["content"] == "Yes, fff!"
        until("ai_turn_end")
        c.send_json({"type": "text", "content": "not recorded", "source": "dialogue_open_assignment"})
        until("ai_turn_end")
    assert len(got) == 2 and all(r["input"][0]["content"][1]["type"] == "input_audio" for r in got)
    assert "is a SOUND" in got[0]["instructions"] and "fish" in got[0]["instructions"]


def test_a_wrong_try_and_an_unclear_one_get_the_apps_own_lines():
    """ "Say it nice and loud, fff!" gave the answer away, and "A short fff counts, too!" was the judging note read aloud (2027-01-02)."""
    told = for_a_spoken_answer("What sound?", '"fff". A short sound counts.', "K", "fff", wrong="Hmm, not quite! What sound?", unheard="Once more!")["instructions"]
    assert 'exactly: "Hmm, not quite! What sound?"' in told and 'exactly: "Once more!"' in told and "never say that anything counts" in told
    assert "tell them the answer" in for_a_spoken_answer("What sound?", "fff", "K", last=True, wrong="Hmm!")["instructions"]
