"""OpenAI's Realtime API behind the Live voice session the tutor endpoint already drives.

`connect(config)` takes the same LiveConnectConfig and yields a session with the four calls lumina_tutor.py makes
(`send_realtime_input`, `send_tool_response`, `receive`, `close`); `receive()` yields the same LiveServerMessage fields. The
endpoint, its floor gate, the tool bridges and the client know nothing about the company.

What differs, and where it is handled:
  * One response at a time. A request for speech while one runs waits here and is sent when that one ends.
  * Input audio is 24 kHz only, and the client records 16 kHz: `Upsampler`.
  * With manual turns the server keeps every frame it gets, so frames outside a turn stay here. The client opens a turn after sending
    the frame that crossed its bar, so the last LEAD_MS go in front of the turn; without them the first sound of each word was cut.
  * The child's words are transcribed beside the reply and can arrive after it starts. The client reads a transcript as the opening
    of a new exchange, so the tutor's words and turn end wait for it. Her voice does not wait.
  * The model may say a lead-in to the grown-up in the room ("Okay, got it. I'll say the task and then stop.") as an item of its own,
    marked `phase: commentary`. It waits here and is dropped when the real line follows. With nothing after it, it is dropped and the
    line is asked for once more; a second one in a row is played. Before a look at the screen or an action on it, it is dropped too: the
    look always gets a reply, and an action gets one unless the lesson speaks ("I'm going to pull a help lever" came before all four
    levers in a check, 2026-12-22). Before a slower tool, a drawn picture, it fills the wait and is played, unless it is about the tutor's own work ("Let me check the workspace").
    A lesson once opened with "let me talk through the lesson prompts out loud" and nothing after it (2026-12-22).
  * A call takes one result. Later updates to it (a watched workspace) go in as system messages, and each replaces the one before.
  * The API counts the whole conversation against the account's tokens per minute, before its own truncation. Every screen change used
    to add a copy of the workspace, and after six minutes each request alone was over the limit and refused (2026-12-22). Old items
    are deleted here (`_trim`), and a refused reply is asked for again.
  * A reply arrives in about a second and plays for five or more, and OpenAI only stops a reply it is still making. When a child talks
    over the rest, `_talked_over` stops it. OpenAI and the client's detector must both have a turn open, with TALK_OVER_MS of loud
    sound in it, because either one alone can be opened by a cough, a noise or the tutor's own voice from the speakers.
  * A child who talks just before one of the app's own lines (`alone`) starts stops it, and OpenAI then answers the talk instead: a right
    answer never got its praise (hide-by-color, 2026-12-24). Such a line is `owed`: it is said when the child stops, in place of that answer.
    A praise cut off near its start is owed once more.
  * With a spoken question on the board (`ask`) the tutor hears the child's recording itself and answers it, as the session before OpenAI's
    did: the recording is taken from the microphone here, whichever detector found the turn. OpenAI's own misses a hissed "fff".
  * No resumption handles and a 60 minute limit: the conversation is kept here as text and replayed into a new connection.
Docs: https://developers.openai.com/api/docs/guides/realtime-conversations
"""
import asyncio
import base64
import json
import logging
import re
import time
import uuid
from collections import deque
from contextlib import asynccontextmanager
from types import SimpleNamespace as N
from typing import Any, AsyncIterator, Callable, Deque, Dict, List, Optional, Tuple

import numpy as np
import websockets

from ..core.config import settings
from .ai_provider import LearnerDataNotAllowed, live_allowed
from .live_runtime_tools import WATCH
from .tutor_instructions import VOICE_RULES

logger = logging.getLogger(__name__)

URL = "wss://api.openai.com/v1/realtime?model="
OUT_RATE = 24000
# How long the tutor's words wait for the child's. A transcript later than this is dropped: it would open a new exchange over a
# reply the client is already reading.
TRANSCRIPT_WAIT_S = 4.0
# Shorter than this is a click, and the API refuses to take it as a turn.
MIN_TURN_MS = 100
LEAD_MS = 300
# Loud sound, with both detectors agreeing, before a child stops a line that is still playing. The client's detector has already
# waited for 250 ms of it, so a cough is over by then.
TALK_OVER_MS = 300
# A frame this much of the turn's loudest one counts as loud: the voice, not the room behind it.
LOUD_SHARE = 1 / 3
# A child's answer that OpenAI's detector took for no speech (a hissed "fff", a hummed "mmm"), found by the client's detector: this loud, with
# this much loud sound in it. In Chris's lesson of 2027-01-02 the room stayed under 0.068 and his sounds were 0.08 to 0.33.
ANSWER_LEVEL = 0.07
ANSWER_MS = 80
# The same when it began while she was still talking: her own voice from the speakers must not answer her.
ANSWER_OVER_MS = 250
ANSWER_MOST_S = 12.0
TOOL_WAIT_S = 5.0
# Reconnect between turns before the 60 minute limit cuts a sentence.
RECONNECT_AFTER_S = 55 * 60
HISTORY_CHARS = 12000
# The conversation the model keeps, in estimated tokens beside the instructions. Over the first number, the oldest items are deleted
# down to the second, in one go so the cached start is reused in between.
CONTEXT_MAX = 12000
CONTEXT_KEEP = 6000
# A message this long describes the activity on screen. The newest one stays, however old it gets.
BRIEF_CHARS = 1500
# A refused reply is asked for again this many times. Then the session reconnects with a short history.
REPLY_RETRIES = 3
RETRY_WAIT_S = (1.0, 15.0)
HANDLE_TTL_S = 2 * 60 * 60
# A line about what the tutor is going to do, not for the child. Read only on a lead-in before a tool call.
SELF_TALK = re.compile(r"\b(let me (?:take|check|get|look|see|watch|think|help|say|read)|i'?(?:ll| will) (?:say|read|check|watch|take|look)|"
                       r"i(?:'m| am) going to|we'?(?:ll| will) (?:check|watch)|for updates|get(?:ting)? ready to|workspace|canvas)\b", re.I)

# The model's own words when it turns a request down. Pip opened a preschool problem with "I can't do it exactly as written, but I can help with
# something fun instead" (fence-the-sheep, 2026-12-24): asked for one exact line, it had refused to repeat it. Only the ways an assistant
# declines, at the very start of a reply: "I can't hear you", "I can't tell you, but..." and "I can't do it for you" are Pip talking to the child.
_SORRY = r"(?:(?:i'm|i am) (?:really |so )?sorry|sorry|unfortunately),? (?:but )?"
_CANT = r"(?:i (?:can't|cannot|can not|won't|couldn't)|(?:i'm|i am) (?:not able|unable) to)"
DECLINES = re.compile(rf"\W*(?:(?:{_SORRY})?{_CANT} (?:(?:do|say|read|repeat|follow) (?:it|this|that|those|these)(?: \w+)? (?:exactly|as written|word for word|verbatim)|"
                      rf"(?:help|assist) with (?:that|this|it)\b|comply\b|do (?:that|this|it),? but i can\b)|"
                      rf"{_SORRY}{_CANT} (?:do|say|repeat|continue with) (?:that|this|it)(?:[.,!]| but\b)|as an ai\b)", re.I)
# A reply may still turn into one of those while its words so far fit this.
MAY_DECLINE = re.compile(rf"\W*(?:i|i'm|i am|i can|as|as an?|(?:i'm|i am) (?:not|unable|really|so|sorry)\b.*|(?:sorry|unfortunately)\b.*|{_CANT}\b.*)\W*", re.I)

def plain_words(text: str) -> List[str]:
    return re.findall(r"[a-z0-9]+(?:'[a-z]+)?", text.lower().replace("\u2019", "'"))


# How often one line is asked for again when the model answers it instead of saying it.
LINE_ASKS = 2
STRAY_WORDS = 5


def heard_as(text: str) -> List[str]:
    """The words with a held letter written once: "sss", "Sssss" and "S" are one sound, and "sssuuunnn" is "sun" said slowly."""
    return [re.sub(r"(.)\1+", r"\1", w) for w in plain_words(text)]


# A turn this loud for this long with no words in it was a voice. In Chris's run of 2026-12-28 room sounds, clicks and Pip's own echo
# stayed under 0.03; an "mmmm" peaked at 0.042.
VOICE_LEVEL = 0.035
VOICE_MS = 400

# A line this short is a sound, a letter or a word the child tapped to hear. More than this many words beside it are her own.
SHORT_LINE = 3
SHORT_EXTRA = 2


def strays(line: str, said: str, over: bool) -> Optional[bool]:
    """Is the model answering the line instead of saying it? None while too little has been said to tell.
    Asked for one exact line, it said "I can't repeat that word-for-word. But I can say something like, ..." (Chris's run, 2026-12-28).
    A list of the ways it refuses is always one short, and here the right words are known, so they are what it is held to. A changed
    word or a cheer in front of the line is still the line."""
    want, got = heard_as(line), heard_as(said if over or not said or said[-1] in " .,!?" else said.rsplit(" ", 1)[0] if " " in said else "")
    if not want:
        return False
    if len(want) <= SHORT_LINE:
        # Held until it is over, a moment for so few words: "sss" came out as "Sss, whisper now... then clap!" (2026-12-28).
        return True if len(got) > len(want) + SHORT_EXTRA else False if over else None
    if len(got) >= min(2, len(want)) and got[:2] == want[:len(got[:2])]:
        return False
    if not over and len(got) < STRAY_WORDS:
        return None
    if not got:
        return False
    near = want[:len(got) + 4]
    return sum(w in near for w in got[:STRAY_WORDS + 3]) * 2 < min(len(got), STRAY_WORDS + 3)


# A reply is weighed over this many words at most, and its sound waits no longer than this.
DECLINE_WORDS = 9
DECLINE_WAIT_S = 3.0

# A praise stopped before this much of it, and before half of it, was not heard.
PRAISE_HEARD_MS = 2500
# Under the lesson director, a line this much heard before a sound cut it off has been said; less, and it is said again.
CUT_LINE_HEARD = 0.7
# OpenAI starts its reply to the child well within this. If it has not, an owed line is asked for here.
OWED_WAIT_S = 1.5

# Answered in about a second, so nothing needs saying first.
QUICK_TOOLS = ("observe_runtime", "perform_runtime_action")

# USD per 1M tokens: text in, cached text in, audio in, cached audio in, text out, audio out (pricing page, 2026-12-22).
PRICES = {"mini": (0.60, 0.06, 10.0, 0.30, 2.40, 20.0), "full": (4.0, 0.40, 32.0, 0.40, 24.0, 64.0)}


class Upsampler:
    """16 kHz to 24 kHz PCM16 across chunk edges: three times up, low-pass at 8 kHz, every second sample."""
    TAPS = 96

    def __init__(self):
        n = np.arange(self.TAPS) - (self.TAPS - 1) / 2
        h = np.sinc(n / 3) * np.kaiser(self.TAPS, 8.0)
        self.h = 3 * h / h.sum()
        self.tail = np.zeros(self.TAPS - 1)
        self.phase = 0

    def __call__(self, pcm: bytes) -> bytes:
        x = np.frombuffer(pcm[:len(pcm) // 2 * 2], dtype="<i2").astype(np.float64)
        if not len(x):
            return b""
        up = np.zeros(len(x) * 3)
        up[::3] = x
        joined = np.concatenate([self.tail, up])
        y = np.convolve(joined, self.h, mode="valid")
        self.tail = joined[-(self.TAPS - 1):]
        out = y[self.phase::2]
        self.phase = (self.phase + len(y)) % 2
        return np.clip(np.rint(out), -32768, 32767).astype("<i2").tobytes()


# One sound held this long may be a stuck voice, so the child does not get it until it changes.
KEEP_BACK_S = 1.0
# The least time a spoken word takes.
WORD_MS = 220


class StuckSound:
    """Notices a voice that has stopped talking and only holds one sound, or none. The model, asked for "sss", once hissed for 25
    seconds, and once said "Listen." and then sent 5 seconds of silence, under a transcript of the whole line."""
    FRAME = OUT_RATE // 5
    # A teacher holds a sound for a second or two.
    LIMIT_S = 3.0

    def __init__(self):
        self.rest = np.zeros(0)
        self.last: Optional[np.ndarray] = None
        self.loud = False
        self.held = 0.0

    def __call__(self, pcm: bytes) -> bool:
        x = np.concatenate([self.rest, np.frombuffer(pcm[:len(pcm) // 2 * 2], dtype="<i2").astype(np.float64)])
        while len(x) >= self.FRAME:
            frame, x = x[:self.FRAME], x[self.FRAME:]
            loud = np.sqrt(np.mean(frame ** 2)) > 150
            # Energy in 24 bands: the shape of the sound, whatever its fine grain.
            bands = np.log1p(np.array([np.mean(b) for b in np.array_split(np.abs(np.fft.rfft(frame * np.hanning(self.FRAME)))[4:], 24)]))
            same = self.last is not None and np.mean(np.abs(bands - self.last)) < 0.45
            # Silence is one sound too. A change between the two starts the count again.
            going = same if loud else not self.loud
            self.held = self.held + 0.2 if going else 0.0
            self.last, self.loud = bands, loud
            if self.held >= self.LIMIT_S:
                return True
        self.rest = x
        return False


def json_schema(schema: Any) -> Dict[str, Any]:
    """A Schema as JSON Schema."""
    raw = schema.model_dump(exclude_none=True, mode="json") if hasattr(schema, "model_dump") else dict(schema or {})

    def walk(s):
        out = {}
        for k, v in s.items():
            if k == "type":
                out["type"] = str(v).lower()
            elif k == "properties":
                out["properties"] = {p: walk(x) for p, x in v.items()}
            elif k == "items":
                out["items"] = walk(v)
            elif k in ("any_of", "anyOf"):
                out["anyOf"] = [walk(x) for x in v]
            elif k in ("description", "enum", "required", "minimum", "maximum", "pattern"):
                out[k] = v
            elif k in ("min_items", "max_items", "minItems", "maxItems"):
                out[{"min_items": "minItems", "max_items": "maxItems"}.get(k, k)] = int(v)
        if s.get("nullable") and "type" in out:
            out["type"] = [out["type"], "null"]
        return out
    result = walk(raw)
    result.setdefault("type", "object")
    if result["type"] == "object":
        result.setdefault("properties", {})
    return result


def turn_detection(realtime_input_config: Any, listen_only: bool = False) -> Optional[Dict[str, Any]]:
    """None when the client brackets each turn itself. LUMINA_OPENAI_TURNS hands every session's turns to OpenAI instead.
    `listen_only`: the child's turn is heard and written down, and nothing answers it on its own (the lesson director answers)."""
    found = _turn_detection(realtime_input_config)
    if not found or not listen_only:
        return found
    # Nothing answers by itself here, so a turn closed a little early costs nothing, and one closed late is silence: "auto" waited
    # 5.7 s after a child's last word (2026-12-28). "high" waits two seconds at the most.
    quick = {"eagerness": settings.LUMINA_OPENAI_DIRECTED_EAGERNESS} if found["type"] == "semantic_vad" else {}
    return {**found, **quick, "create_response": False, "interrupt_response": True}


def _turn_detection(realtime_input_config: Any) -> Optional[Dict[str, Any]]:
    if settings.LUMINA_OPENAI_TURNS == "semantic_vad":
        return {"type": "semantic_vad", "eagerness": settings.LUMINA_OPENAI_EAGERNESS, "create_response": True, "interrupt_response": True}
    if settings.LUMINA_OPENAI_TURNS == "server_vad":
        return {"type": "server_vad", "threshold": 0.5, "silence_duration_ms": 900, "prefix_padding_ms": 300,
                "create_response": True, "interrupt_response": True}
    vad = getattr(realtime_input_config, "automatic_activity_detection", None)
    if vad is None:
        # Waits longest for a child who stops to think.
        return {"type": "semantic_vad", "eagerness": "low", "create_response": True, "interrupt_response": True}
    if vad.disabled:
        return None
    start = str(getattr(vad.start_of_speech_sensitivity, "value", "") or "")
    end = str(getattr(vad.end_of_speech_sensitivity, "value", "") or "")
    silence = vad.silence_duration_ms or (500 if end.endswith("HIGH") else 1200)
    return {"type": "server_vad", "threshold": 0.4 if start.endswith("HIGH") else 0.7 if start.endswith("LOW") else 0.5,
            "silence_duration_ms": silence, "prefix_padding_ms": vad.prefix_padding_ms if vad.prefix_padding_ms is not None else 300,
            "create_response": True, "interrupt_response": True}


def session_config(config: Any, rules: str = "", listen_only: bool = False) -> Dict[str, Any]:
    """The `session` of session.update, from the endpoint's LiveConnectConfig. `rules` follow its own instructions."""
    system = config.system_instruction
    parts = getattr(system, "parts", None) or []
    text = system if isinstance(system, str) else "\n".join(p.text for p in parts if p.text)
    tools = [{"type": "function", "name": d.name, "description": d.description or "", "parameters": json_schema(d.parameters)}
             for t in (config.tools or []) for d in (t.function_declarations or [])]
    language = (getattr(config.speech_config, "language_code", None) or "en-US").split("-")[0]
    pcm = {"type": "audio/pcm", "rate": OUT_RATE}
    session = {
        "type": "realtime", "output_modalities": ["audio"], "instructions": f"{text}\n\n{rules}" if rules else text,
        "audio": {
            "input": {"format": pcm, "turn_detection": turn_detection(config.realtime_input_config, listen_only),
                      "noise_reduction": {"type": "far_field"},
                      "transcription": {"model": settings.LUMINA_OPENAI_TRANSCRIBE_MODEL, "languages": [language]}},
            "output": {"format": pcm, "voice": settings.LUMINA_OPENAI_VOICE},
        },
        "reasoning": {"effort": settings.LUMINA_OPENAI_LIVE_EFFORT},
        # Old turns are dropped in one step, so the cached start of the conversation is reused between drops.
        "truncation": {"type": "retention_ratio", "retention_ratio": 0.7, "token_limits": {"post_instructions": 24000}},
    }
    if tools:
        session.update(tools=tools, tool_choice="auto", parallel_tool_calls=False)
    return session


# handle -> the conversation so far, for a reconnect. In memory: a restarted server starts the conversation cold.
_HISTORY: Dict[str, Dict[str, Any]] = {}


def _server(**fields) -> N:
    return N(server_content=N(**fields))


def _b64(data: Any) -> str:
    return data if isinstance(data, str) else base64.b64encode(data).decode()


class OpenAILiveSession:
    def __init__(self, ws: Any, manual: bool, handle: Optional[str] = None, listen_only: bool = False):
        self.ws = ws
        self.manual = manual
        # The lesson director speaks through this session: the child's words are written down and passed on, and only the app's
        # lines are said. A reply of the model's own to the child is never asked for.
        self.listen_only = listen_only
        self.handle = handle or uuid.uuid4().hex
        self.history: List[Dict[str, str]] = (_HISTORY.get(self.handle) or {}).get("turns", [])
        self.opened_at = time.monotonic()
        self.usage = {"responses": 0, "usd": 0.0}
        self.up = Upsampler()
        self.out: asyncio.Queue = asyncio.Queue()
        self.reader: Optional[asyncio.Task] = None
        self.lock = asyncio.Lock()
        # The learner's turn.
        self.speaking = False
        self.deaf = False                      # the app wants no turns from the learner's voice now
        self.turn_ms = 0.0
        self.lead: List[bytes] = []            # the newest frames outside a turn
        self.cut = False                       # this turn stopped a reply before any of it was heard
        self.voiced = False                    # the running reply has made a sound
        self.levels: List[float] = []          # loudness of each frame, 0 to 1
        # With OpenAI finding the turns: (arrived at, ms, loudness) of the last minute or so of frames, and when each detector's turn opened.
        self.frames: Deque[Tuple[float, float, float]] = deque(maxlen=800)
        self.sound: Deque[Tuple[float, bytes]] = deque()  # the last ANSWER_MOST_S of the microphone: the answer is heard from it
        # The spoken question on the board, written by the app: {id, text, instructions, ...}. The tutor answers the child's recording herself.
        self.question: Optional[Dict[str, str]] = None
        self.asked_at = 0.0
        self.heard_from = 0.0                  # where the recording answered last began
        self.heard_to = 0.0                    # the sound up to here has had its reply
        self.answered_clip = ""                # the recording she answered last, to be asked about it once more
        self.turn_question: Optional[str] = None  # the question that was open when the running turn began
        self.turn_questions: Dict[str, Optional[str]] = {}
        self.on_answer: Callable[[], None] = lambda: None  # a reply to the child is on its way; the endpoint holds the floor for it
        self.opened: Optional[float] = None
        self.client_opened: Optional[float] = None
        self.turn_began = 0.0
        self.opened_by_client = 0.0            # manual turns: when the running one began
        self.note: Callable[..., None] = lambda event, **fields: None  # the lesson log; the endpoint sets it
        # The model's response.
        self.active: Optional[str] = None      # id of the running response, or "asked" between the request and its start
        self.wanted = False                    # another response is due when this one ends
        self.alone: Optional[Dict[str, str]] = None  # the next reply gets only this: its own `instructions` and one `text`
        self.mine = False                      # the running response was asked for here, not started by OpenAI
        self.voice = False                     # the turn that just ended was somebody's voice, whatever is written down of it
        self.owed: Optional[Dict[str, str]] = None   # an `alone` line asked for and not heard yet
        self.line: Optional[Dict[str, str]] = None   # the `alone` line of the newest reply, None for a reply of OpenAI's own
        self.cut_off: Optional[Dict[str, str]] = None  # listen_only: a line the child's sound cut off, until their words are in
        self.replaced = False                  # OpenAI's reply to this turn was already dropped for the owed line
        self.owed_timer: Optional[asyncio.TimerHandle] = None
        self.stopped: set = set()              # responses reported as interrupted; their leftovers are dropped
        self.item: Optional[str] = None        # the spoken item, for truncation
        self.item_ms = 0.0
        self.item_started = 0.0
        self.plays_until = 0.0                 # when the client runs out of the tutor's sound
        self.stuck = StuckSound()
        self.kept: List[bytes] = []            # sound that may be a stuck voice, kept back until it changes
        self.retried = False                   # a stuck line is said again once
        self.said = ""
        self.lead_in: Optional[str] = None     # a commentary item whose sound and words are waiting in `lead_events`
        self.lead_events: List[Dict[str, Any]] = []
        self.owes_line = False                 # this turn's only words so far were a dropped lead-in
        self.weighed = False                   # the running reply's first words are known not to turn the request down
        self.opening: List[Dict[str, Any]] = []  # its sound and words, waiting until that is known
        self.declined = 0                      # how often in a row the last request was turned down, and asked for again
        self.asked_again = False               # the last reply was only a lead-in, and its line has been asked for once more
        # Calls with no result yet, and the timer of a turn that waits for one before it ends.
        self.open_calls: Dict[str, str] = {}
        self.answered: set = set()
        self.held: Optional[asyncio.TimerHandle] = None
        # The learner's words still being transcribed, and the tutor's messages waiting behind them.
        self.transcribing: Dict[str, bool] = {}
        # Turns whose words came after the tutor's reply went on without them: still delivered, marked late, so the app can judge them.
        self.late: Dict[str, str] = {}
        self.waiting: List[N] = []
        self.wait_timer: Optional[asyncio.TimerHandle] = None
        self.handle_sent = False
        self.frame: Optional[str] = None       # the item holding the newest picture of the screen
        # The conversation as the API holds it: item id -> [estimated tokens, call id]. Oldest first.
        self.items: Dict[str, List[Any]] = {}
        self.brief: Optional[str] = None       # the item describing the activity on screen
        self.notes: Dict[str, str] = {}        # a watched tool's newest update, not sent yet
        self.note_items: Dict[str, str] = {}   # and the item holding the last one sent
        self.refusals = 0                      # in a row
        self.retry: Optional[asyncio.TimerHandle] = None

    # ── Sending ───────────────────────────────────────────────────────────────

    async def _send(self, kind: str, **fields) -> None:
        await self.ws.send(json.dumps({"type": kind, **fields}))

    async def _message(self, role: str, text: str) -> str:
        kind, item = "output_text" if role == "assistant" else "input_text", uuid.uuid4().hex
        await self._send("conversation.item.create", item={"id": item, "type": "message", "role": role, "content": [{"type": kind, "text": text}]})
        self._holds(item, len(text) / 3)
        if role == "user" and len(text) >= BRIEF_CHARS:
            self.brief = item
        return item

    def _holds(self, item: Optional[str], tokens: float, call: Optional[str] = None) -> None:
        if item:
            entry = self.items.setdefault(item, [0.0, None])
            entry[0] += tokens
            entry[1] = call or entry[1]

    async def _forget(self, item: str) -> None:
        self.items.pop(item, None)
        await self._send("conversation.item.delete", item_id=item)

    async def _update_notes(self) -> None:
        """The newest state of what the model watches, in place of the last one it got."""
        notes, self.notes = self.notes, {}
        for name, body in notes.items():
            old = self.note_items.pop(name, None)
            if old in self.items:
                await self._forget(old)
            self.note_items[name] = await self._message("system", f"Update from {name}: {body}")

    async def _trim(self, most: float, keep: float) -> None:
        size = sum(tokens for tokens, _ in self.items.values())
        if size <= most:
            return
        before, stays = size, {self.brief, self.frame, next(reversed(self.items)), *self.note_items.values()}
        for item in list(self.items):
            if size <= keep:
                break
            if item not in self.items or item in stays or self.items[item][1] in self.open_calls:
                continue
            call = self.items[item][1]  # a call and its result go together
            for i in [i for i, (_, c) in self.items.items() if i == item or (call and c == call)]:
                size -= self.items[i][0]
                await self._forget(i)
        logger.info("Trimmed the tutor's conversation from about %d to %d tokens", before, size)

    async def _respond(self) -> None:
        if not self.manual:
            self.owed = None if self.alone and "audio" in self.alone else self.alone
        if self.speaking and not self.manual and not self.listen_only:
            self.wanted = False
            return  # OpenAI replies when the child stops, with this message already in the conversation
        self._stop_retry()
        if self.active:
            self.wanted = True
            if self.owed and not self.mine:
                self._watch_owed()
            return
        self.active, self.wanted, self.voiced, self.mine, self.line = "asked", False, False, True, self.alone
        await self._trim(CONTEXT_MAX, CONTEXT_KEEP)
        # `input` here stands in for the conversation, for this reply only; the reply still joins the conversation.
        sound = [{"type": "input_audio", "audio": self.alone["audio"]}] if self.alone and "audio" in self.alone else []
        only = {"response": {"metadata": {"asked_by": "app"}, "instructions": self.alone["instructions"], "tools": [], "tool_choice": "none", "input": [
            {"type": "message", "role": "user", "content": [{"type": "input_text", "text": self.declined and self.alone.get("again") or self.alone["text"]}, *sound]}]}} if self.alone else {}
        await self._send("response.create", event_id="ask", **only)

    async def ask(self, question: Optional[Dict[str, str]]) -> None:
        """The spoken question now on the board (`for_a_spoken_answer`), or None. The same `id` again is the same question, worded for the next try."""
        async with self.lock:
            if (question or {}).get("id") != (self.question or {}).get("id"):
                self.asked_at, self.answered_clip = time.monotonic(), ""
            self.question = question

    async def say_plainly(self) -> bool:
        """Her last answer was not clear to the judge: she hears the same recording again and says whether it is right."""
        async with self.lock:
            if not self.question or not self.answered_clip or self.speaking or self.active:
                return False
            await self._answer(self.answered_clip, self.question["again"])
            return True

    async def _answer(self, clip: str, text: str = "") -> None:
        if self.active:
            await self._stop_speaking()
        elif time.monotonic() < self.plays_until:
            await self._stop_playing()
        self.cut_off, self.answered_clip = None, clip
        # `text` stands in front of the recording, which is the whole conversation this reply gets.
        self.alone = {"instructions": self.question["instructions"], "text": text or self.question["text"], "audio": clip}
        self.on_answer()
        await self._respond()

    async def _child_spoke(self, since: float, found: bool) -> bool:
        """The child finished a sound while a spoken question is open: the tutor hears the recording and answers it (Chris, 2027-01-02). Judged from
        its transcript, every sound was wrong: "Mm." for mmm, "Er." for rrr, nothing at all for sss and fff. `found`: OpenAI's detector took the
        turn. Otherwise it is the client's, and has to be loud enough to be the child."""
        if not self.question or self.deaf or since < self.asked_at:
            return False  # a sound begun before this question answers the one before it
        start, now = max(since - 0.5, self.heard_to, self.asked_at), time.monotonic()
        self.heard_from = start
        over = start < self.plays_until
        most, loud_ms, last = self._loud(start, max(start, min(now, self.plays_until)) if over else start)
        if over and loud_ms < ANSWER_OVER_MS or not found and (most < ANSWER_LEVEL or loud_ms < ANSWER_MS):
            return False
        loud = [at for at, _, level in self.frames if at >= start and level > 0 and level >= most * LOUD_SHARE]
        first, end = (loud[0], loud[-1]) if loud else (start, now)
        clip = b"".join(pcm for at, pcm in self.sound if max(start, first - 0.4) <= at <= end + 0.4)
        if len(clip) < MIN_TURN_MS * 32:
            return False
        self.heard_to = now
        self.note("tutor-hears", question=self.question["id"], ms=round(len(clip) / 32), loudest=round(most, 4), found_by="openai" if found else "client")
        if not found:
            # Nothing will be written down for it. The app learns that the child answered, and the reply pairs with that.
            self._deliver(_server(input_transcription=N(text="", finished=True, unheard=True, question=self.question["id"])))
        await self._answer(base64.b64encode(Upsampler()(clip)).decode())
        return True

    def _watch_owed(self) -> None:
        if self.owed_timer:
            self.owed_timer.cancel()
        self.owed_timer = asyncio.get_running_loop().call_later(OWED_WAIT_S, lambda: asyncio.ensure_future(self._ask_owed()))

    async def _ask_owed(self) -> None:
        """OpenAI started no reply after the child's turn, so there is none to replace with the owed line."""
        async with self.lock:
            if self.owed and not self.speaking and (self.active is None or self.active == "asked" and not self.mine):
                self.stopped.discard("asked")
                self.active, self.alone = None, self.owed
                await self._respond()

    def _line_cut(self) -> None:
        """Under the director every line is the lesson: one cut off by a noise is said again (`_words_in`). One nearly over is not."""
        heard = (time.monotonic() - self.item_started) * 1000 if self.item else 0.0
        if self.listen_only and self.line and "audio" not in self.line and (self.active or heard < self.item_ms * CUT_LINE_HEARD):
            self.cut_off = self.line

    async def _words_in(self, text: str) -> None:
        cut, self.cut_off = self.cut_off, None
        if cut and not text and not self.speaking:
            async with self.lock:
                if self.active or self.wanted or time.monotonic() < self.plays_until:
                    return
                self.note("openai-line-again")
                self.alone = cut
                await self._respond()

    def _praise_missed(self) -> None:
        """Called when a line is cut off. The copy that is owed has no `praise`, so a child who keeps talking hears it once more at most."""
        heard = (time.monotonic() - self.item_started) * 1000
        if self.line and self.line.get("praise") and self.item and heard < min(PRAISE_HEARD_MS, self.item_ms / 2):
            self.owed = {k: v for k, v in self.line.items() if k != "praise"}

    async def drop_unheard_answer(self) -> bool:
        """A new task's line is waiting. OpenAI's answer to the child's last words would name the new task too, and the child heard it twice
        (hide-by-color, 2026-12-24). True when the line can go now: that answer is dropped, unless the child already hears it."""
        async with self.lock:
            if self.manual or self.owed or self.open_calls or self.active and (self.mine or self.voiced and self.active != "asked"):
                return False
            if self.active and self.active not in self.stopped:
                self.stopped.add(self.active)
                self.opening = []
                if self.active != "asked":
                    await self._send("response.cancel", response_id=self.active)
            return True

    async def _stop_speaking(self) -> None:
        """End the running response and cut what the child has not heard from the model's memory of it."""
        if self.active and self.active not in self.stopped:
            self.stopped.add(self.active)
            await self._send("response.cancel")
            self._interrupted()
        self._hold_turn(False)
        await self._truncate()

    async def _truncate(self) -> None:
        # Audio arrives faster than it plays. The client plays it as it comes, so the clock says how much was heard.
        heard = max(0.0, (time.monotonic() - self.item_started) * 1000)
        if self.item and heard < self.item_ms:
            await self._send("conversation.item.truncate", item_id=self.item, content_index=0, audio_end_ms=int(heard))
        self.item = None

    def _stop_retry(self) -> bool:
        waiting, self.retry = self.retry, None
        if waiting:
            waiting.cancel()
        return waiting is not None

    async def _refused(self, error: Dict[str, Any]) -> None:
        """The API would not make this reply. The turn stays open while it is asked for again, so the child is not left in silence."""
        self.refusals += 1
        if self.refusals > REPLY_RETRIES:
            raise ConnectionError(f"OpenAI refused {self.refusals} replies in a row: {error.get('message') or error.get('code')}")
        await self._trim(0, CONTEXT_KEEP / 2 ** self.refusals)
        told = re.search(r"try again in ([\d.]+)(ms|s)", error.get("message") or "")
        wait = float(told[1]) / (1000 if told[2] == "ms" else 1) + 0.25 if told else 2.0
        wait = min(max(wait, RETRY_WAIT_S[0]), RETRY_WAIT_S[1])
        logger.warning("Asking for the refused reply again in %.1fs (%d of %d)", wait, self.refusals, REPLY_RETRIES)
        self.retry = asyncio.get_running_loop().call_later(wait, lambda: asyncio.ensure_future(self._ask_again()))

    async def _ask_again(self) -> None:
        async with self.lock:
            if self.retry:
                await self._respond()

    def _hold_turn(self, on: bool) -> None:
        """A turn that made a call ends with the tool's answer. A tool that never answers must not keep the floor."""
        if self.held:
            self.held.cancel()
        self.held = asyncio.get_running_loop().call_later(TOOL_WAIT_S, self._end_held_turn) if on else None

    def _end_held_turn(self) -> None:
        self._hold_turn(False)
        self._deliver(_server(turn_complete=True))

    def _interrupted(self) -> None:
        self._hold_turn(False)
        self.plays_until, self.kept, self.opening, self.declined = 0.0, [], [], 0
        # Her words still waiting for the last transcript belong to the turn that just ended.
        self.waiting = [m for m in self.waiting if m.server_content is None]
        self._remember("assistant", self.said)
        self.said = ""
        self._deliver(_server(interrupted=True))

    async def send_realtime_input(self, *, text: Optional[str] = None, audio: Any = None, activity_start: Any = None, activity_end: Any = None,
                                  video: Any = None, blip: bool = False, alone: Optional[Dict[str, str]] = None, cut_in: bool = False) -> None:
        """`cut_in`: this text's line also stops one that is finished here and still playing there."""
        async with self.lock:
            if video is not None:
                await self._look(video)
                return
            if text is not None:
                if self.active:
                    await self._stop_speaking()
                elif cut_in and time.monotonic() < self.plays_until:
                    await self._stop_playing()
                self.alone, self.cut_off = alone, None
                self._remember("user", text)
                await self._update_notes()
                await self._message("user", text)
                await self._respond()
            elif not self.manual and (activity_start is not None or activity_end is not None):
                # OpenAI finds the turns. The client's detector drives its screen, and has a say in stopping a line (`_talked_over`).
                if activity_end is not None and self.client_opened is not None:
                    # Says whether a press nobody answered was the child or the room.
                    most, loud_ms, _ = self._loud(self.client_opened - 0.5, self.client_opened - 0.5)
                    self.note("client-mic", ms=round((time.monotonic() - self.client_opened) * 1000), loudest=round(most, 4),
                              loud_ms=round(loud_ms), openai_open=self.opened is not None)
                    # With a turn of OpenAI's open, its end is the end of the answer.
                    if self.opened is None and not blip:
                        await self._child_spoke(self.client_opened, found=False)
                self.client_opened = time.monotonic() if activity_start is not None else None
            elif activity_start is not None:
                self.speaking, self.turn_ms, self.up, self.levels = True, 0.0, Upsampler(), []
                self.opened_by_client = time.monotonic()
                self.wanted = False
                self.cut = self._stop_retry()
                if self.cut:
                    self._interrupted()
                self.cut = self.cut or bool(self.active and self.active not in self.stopped and not self.voiced)
                await self._stop_speaking()
                await self._send("input_audio_buffer.clear")
                if self.lead:
                    await self._send("input_audio_buffer.append", audio=base64.b64encode(self.up(b"".join(self.lead))).decode())
                self.lead = []
            elif activity_end is not None:
                if not self.speaking:
                    return
                self.speaking = False
                logger.info("The child's turn: %d ms, average level %.4f, loudest 100 ms %.4f", self.turn_ms, *self._levels())
                if blip or self.turn_ms < MIN_TURN_MS:
                    await self._send("input_audio_buffer.clear")
                    if self.cut:
                        await self._respond()  # a bump must not cost the child the answer they were waiting for
                    else:
                        self._deliver(_server(turn_complete=True))
                    return
                self.alone = None
                await self._update_notes()
                await self._send("input_audio_buffer.commit")
                if self.listen_only and await self._child_spoke(self.opened_by_client, found=True):
                    return
                if self.listen_only:
                    self._deliver(_server(turn_complete=True))
                else:
                    await self._respond()
            elif audio is not None and self.manual and not self.speaking:
                self._keep(audio.data)
                self.lead.append(audio.data)
                while sum(map(len, self.lead)) - len(self.lead[0]) >= LEAD_MS * 32:
                    self.lead.pop(0)
            elif audio is not None and not self.deaf:
                pcm = audio.data
                level = self._keep(pcm)
                if self.manual:
                    self.turn_ms += len(pcm) / 32
                    self.levels.append(level)
                await self._send("input_audio_buffer.append", audio=base64.b64encode(self.up(pcm)).decode())
                if self._talked_over():
                    await self._stop_playing()

    def _keep(self, pcm: bytes) -> float:
        """The newest frame of the microphone, and how loud it is."""
        now = time.monotonic()
        level = float(np.sqrt(np.mean((np.frombuffer(pcm[:len(pcm) // 2 * 2], "<i2") / 32768.0) ** 2))) if len(pcm) > 1 else 0.0
        self.frames.append((now, len(pcm) / 32, level))
        self.sound.append((now, pcm))
        while now - self.sound[0][0] > ANSWER_MOST_S:
            self.sound.popleft()
        return level

    def _loud(self, since: float, counted_from: float) -> Tuple[float, float, float]:
        """The loudest frame since `since`, the ms of loud frames after `counted_from`, and when the last of them arrived."""
        frames = [f for f in self.frames if f[0] >= since]
        most = max((level for _, _, level in frames), default=0.0)
        loud = [f for f in frames if f[0] >= counted_from and f[2] > 0 and f[2] >= most * LOUD_SHARE]
        return most, sum(ms for _, ms, _ in loud), loud[-1][0] if loud else counted_from

    def _talked_over(self) -> bool:
        if not settings.LUMINA_OPENAI_TALK_OVER or self.opened is None or self.client_opened is None or time.monotonic() >= self.plays_until:
            return False
        return self._loud(min(self.opened, self.client_opened), max(self.opened, self.client_opened))[1] >= TALK_OVER_MS

    async def _stop_playing(self) -> None:
        """The reply is finished here and still playing there: silence the rest, and cut it from the model's memory."""
        self._praise_missed()
        self._line_cut()
        self.note("openai-talked-over", unplayed_ms=round((self.plays_until - time.monotonic()) * 1000))
        self.plays_until = 0.0
        self._hold_turn(False)
        self._deliver(_server(interrupted=True))
        await self._truncate()

    async def hold_turns(self, held: bool) -> None:
        """While held, the learner's voice opens no turn: a task done by hand, where the tutor must stay silent."""
        async with self.lock:
            if self.manual or held == self.deaf:
                return
            self.deaf = held
            if held:
                self.speaking, self.opened = False, None
                await self._send("input_audio_buffer.clear")

    def _levels(self) -> tuple:
        return (sum(self.levels) / len(self.levels), max(self.levels)) if self.levels else (0.0, 0.0)

    async def _look(self, frame: Any) -> None:
        """The newest picture of the screen. The one before it is taken out, so a long session does not pay for every frame."""
        last, self.frame = self.frame, uuid.uuid4().hex
        await self._send("conversation.item.create", item={"id": self.frame, "type": "message", "role": "user", "content": [
            {"type": "input_image", "image_url": f"data:{frame.mime_type};base64,{_b64(frame.data)}"}]})
        self._holds(self.frame, 1000)
        if last in self.items:
            await self._forget(last)

    async def send(self, *, input: Any, end_of_turn: bool = False) -> None:
        """The older pages' call: text, or a chunk of the learner's voice as {data, mime_type}."""
        if isinstance(input, str):
            await self.send_realtime_input(text=input)
        else:
            data = input["data"]
            await self.send_realtime_input(audio=N(data=base64.b64decode(data) if isinstance(data, str) else data, mime_type=input.get("mime_type")))

    async def send_tool_response(self, *, function_responses: List[Any]) -> None:
        async with self.lock:
            for r in function_responses:
                body = json.dumps(r.response, default=str)
                first = r.id not in self.answered and r.id != WATCH
                if not first:
                    # Kept until the model is next asked to speak. A child's taps change the screen many times between two replies.
                    self.notes[r.name] = body
                    if self.speaking and not self.manual:
                        await self._update_notes()  # there the server asks, the moment the child stops
                else:
                    self.answered.add(r.id)
                    self.open_calls.pop(r.id, None)
                    await self._update_notes()
                    item = uuid.uuid4().hex
                    await self._send("conversation.item.create", item={"id": item, "type": "function_call_output", "call_id": r.id, "output": body})
                    self._holds(item, len(body) / 3, r.id)
                silent = str(getattr(r.scheduling, "value", r.scheduling) or "").upper() == "SILENT"
                # Only for the first answer to a look at the screen, not its later updates: after an action the lesson may be the one to speak, and says so by SILENT.
                owed = first and self.owes_line and r.name == "observe_runtime"
                if first:
                    self.owes_line = False
                if (owed or not silent) and not self.speaking:
                    self._hold_turn(False)
                    self.alone = getattr(r, "alone", None)
                    await self._respond()
                elif self.held and not self.open_calls:
                    self._end_held_turn()  # answered quietly

    # ── Receiving ─────────────────────────────────────────────────────────────

    async def receive(self) -> AsyncIterator[N]:
        """The messages of one tutor turn."""
        while True:
            message = await self.out.get()
            if isinstance(message, Exception):
                raise message
            yield message
            if getattr(getattr(message, "server_content", None), "turn_complete", False):
                return

    def _deliver(self, message: N) -> None:
        sc = getattr(message, "server_content", None)
        # Her voice and an interruption go now. Her words, tool calls and turn end wait for the child's words.
        if self.transcribing and not getattr(sc, "model_turn", None) and not getattr(sc, "input_transcription", None) and not getattr(sc, "interrupted", False):
            self.waiting.append(message)
            return
        self.out.put_nowait(message)

    def _release(self) -> None:
        if self.transcribing:
            return
        if self.wait_timer:
            self.wait_timer.cancel()
            self.wait_timer = None
        waiting, self.waiting = self.waiting, []
        for m in waiting:
            self.out.put_nowait(m)

    def _transcript_late(self) -> None:
        logger.warning("The learner's transcript did not arrive in %.0fs; the tutor's words go on without it", TRANSCRIPT_WAIT_S)
        self.wait_timer = None
        self.note("openai-transcript-late", wait_s=TRANSCRIPT_WAIT_S, turns=len(self.transcribing))
        self.late.update(self.transcribing)
        while len(self.late) > 8:
            self.late.pop(next(iter(self.late)))
        self.transcribing.clear()
        self._release()

    def _remember(self, role: str, text: str) -> None:
        text = (text or "").strip()
        if not text:
            return
        self.history.append({"role": role, "text": text[:1500]})
        while sum(len(t["text"]) for t in self.history) > HISTORY_CHARS:
            self.history.pop(0)
        now = time.monotonic()
        for k in [k for k, v in _HISTORY.items() if now - v["at"] > HANDLE_TTL_S]:
            del _HISTORY[k]
        _HISTORY[self.handle] = {"turns": self.history, "at": now}

    async def _read(self) -> None:
        try:
            async for raw in self.ws:
                await self._on(json.loads(raw))
            self.out.put_nowait(ConnectionError("OpenAI closed the live connection"))
        except asyncio.CancelledError:
            raise
        except Exception as e:
            self.out.put_nowait(e)

    async def _on(self, e: Dict[str, Any]) -> None:
        kind = e.get("type")
        if kind == "response.created":
            # Every `alone` request is marked, because OpenAI may start its own reply between the request and its start.
            self.mine = ((e["response"].get("metadata") or {}).get("asked_by") == "app" if self.line and not self.manual
                         else self.mine and self.active == "asked")
            self.active = e["response"]["id"]
            self.said = ""
            self.lead_in, self.lead_events, self.owes_line = None, [], False
            self.weighed, self.opening, self.voiced = False, [], False
            if not self.mine:
                self.line = None
            # Stopped between the request and its start.
            if "asked" in self.stopped:
                self.stopped.discard("asked")
                self.stopped.add(self.active)
                await self._send("response.cancel", response_id=self.active)
            elif self.owed and not self.mine and not self.replaced and not self.manual:
                async with self.lock:
                    self.replaced = True
                    self.stopped.add(self.active)
                    self.alone, self.wanted = self.owed, True
                    self.note("openai-owed-line")
                    await self._send("response.cancel", response_id=self.active)
        elif e.get("response_id") in self.stopped:
            return
        elif kind == "response.output_item.added":
            if await self._weigh(over=True):
                return
            lead = self._lead_words()
            line_follows = e["item"].get("type") == "message" and e["item"].get("phase") != "commentary"
            call = e["item"].get("type") == "function_call"
            if self.lead_in and (line_follows or call and (e["item"].get("name") in QUICK_TOOLS or SELF_TALK.search(lead.replace("\u2019", "'")))):
                logger.info("Dropped the tutor's lead-in: %s", lead)
                self.lead_in, self.lead_events = None, []
                self.owes_line = not line_follows and not self.said
            else:
                await self._play_lead_in()
                if e["item"].get("phase") == "commentary":
                    self.lead_in = e["item"]["id"]
        elif self.lead_in and e.get("item_id") == self.lead_in and kind in ("response.output_audio.delta", "response.output_audio_transcript.delta"):
            self.lead_events.append(e)
        elif not self.weighed and kind in ("response.output_audio.delta", "response.output_audio_transcript.delta"):
            self.opening.append(e)
            await self._weigh()
        elif kind == "response.output_audio.delta":
            pcm = base64.b64decode(e["delta"])
            self.voiced, self.owed = True, None
            if e["item_id"] != self.item:
                self._play_kept()
                self.stuck = StuckSound()
                # A line that comes while the last one still plays waits its turn.
                self.item, self.item_ms, self.item_started = e["item_id"], 0.0, max(time.monotonic(), self.plays_until)
            self.item_ms += len(pcm) / (OUT_RATE * 2) * 1000
            self.plays_until = max(time.monotonic(), self.plays_until) + len(pcm) / (OUT_RATE * 2)
            self._holds(e["item_id"], len(pcm) / (OUT_RATE * 2) * 20)
            if self.stuck(pcm):
                await self._unstick()
                return
            self.kept.append(pcm)
            if self.stuck.held < KEEP_BACK_S:
                self._play_kept()
        elif kind == "response.output_audio_transcript.delta":
            self.said += e["delta"]
            self._holds(e.get("item_id"), len(e["delta"]) / 3)
            self._deliver(_server(output_transcription=N(text=e["delta"])))
        elif kind == "response.output_item.done" and e["item"].get("type") == "function_call":
            await self._called(e["item"])
        elif kind == "response.done":
            r = e["response"]
            if await self._weigh(over=True):
                await self._done(r)
                return
            self._play_kept()
            if self.lead_in and not self.said and not self.asked_again and r.get("status") == "completed" and r["id"] not in self.stopped:
                logger.info("The reply was only a lead-in; asking for the line: %s", self._lead_words())
                await self._forget(self.lead_in)  # else the model believes it has spoken
                self.lead_in, self.lead_events = None, []
                self.asked_again = self.wanted = True
            else:
                self.asked_again = False
                await self._play_lead_in()
            await self._done(e["response"])
        elif kind == "input_audio_buffer.speech_started":
            # Automatic turns: the server has already cancelled the response.
            async with self.lock:
                self.speaking, self.turn_ms, self.opened = True, -float(e.get("audio_start_ms") or 0), time.monotonic()
                self.turn_began = min(self.opened, self.client_opened or self.opened)
                if self.active and self.line and "audio" in self.line and not self.voiced:
                    # The child had not finished: the reply she had not begun is asked for again, about all of it.
                    self.heard_to = self.turn_began = self.heard_from
                # "" is a turn begun before the question on the board: it answers the one before it.
                self.turn_question = None if not self.question else self.question["id"] if self.turn_began >= self.asked_at else ""
                playing = max(0.0, self.plays_until - self.opened)
                self.note("openai-turn-start", audio_start_ms=e.get("audio_start_ms"), tutor_playing_ms=round(playing * 1000),
                          client_open=self.client_opened is not None)
                if self._stop_retry():
                    self._interrupted()
                if self.active and self.active not in self.stopped:
                    if self.voiced:
                        self._praise_missed()
                    self._line_cut()
                    self.stopped.add(self.active)
                    self._interrupted()
                if not (settings.LUMINA_OPENAI_TALK_OVER and self.plays_until > self.opened):  # else it plays on until `_talked_over`
                    await self._truncate()
                await self._trim(CONTEXT_MAX, CONTEXT_KEEP)
                await self._update_notes()
        elif kind == "input_audio_buffer.speech_stopped":
            self.speaking = False
            self.turn_ms = max(0.0, self.turn_ms + float(e.get("audio_end_ms") or 0))
            logger.info("The child's turn, found by OpenAI: %d ms", self.turn_ms)
            now = time.monotonic()
            if self.opened is not None:
                # OpenAI reports a start a moment late, so a short word is already over.
                most, loud_ms, last = self._loud(self.opened - 0.5, self.opened - 0.5)
                self.voice = most >= VOICE_LEVEL and loud_ms >= VOICE_MS
                self.note("openai-turn-end", audio_end_ms=e.get("audio_end_ms"), turn_ms=round(self.turn_ms), quiet_ms=round((now - last) * 1000),
                          loudest=round(most, 4))
            self.opened = None
        elif kind == "input_audio_buffer.committed":
            self.transcribing[e["item_id"]] = "voice" if self.voice else "quiet"
            self.voice = False
            self.turn_questions[e["item_id"]] = self.turn_question
            self._holds(e["item_id"], self.turn_ms / 100)
            if self.wait_timer:
                self.wait_timer.cancel()
            self.wait_timer = asyncio.get_running_loop().call_later(TRANSCRIPT_WAIT_S, self._transcript_late)
            if not self.manual and not self.listen_only:
                self.alone, self.replaced = self.owed, False
                if not self.active:
                    self.active, self.mine = "asked", False  # the server starts this one itself
                if self.owed:
                    self._watch_owed()
                self.heard_to = time.monotonic()  # OpenAI answers this one itself
            elif not self.manual:
                async with self.lock:
                    if await self._child_spoke(self.turn_began, found=True):
                        self.transcribing[e["item_id"]] = "voice"  # answered, so it is the child's turn whatever is written down
        elif kind in ("conversation.item.input_audio_transcription.completed", "conversation.item.input_audio_transcription.failed"):
            if kind.endswith("failed"):
                logger.warning("OpenAI could not write down the child's words: %s", e.get("error"))
            turn = self.transcribing.pop(e["item_id"], None)
            question = self.turn_questions.pop(e["item_id"], None)
            late = self.late.pop(e["item_id"], None) if not turn else None
            if late:
                # The tutor already answered the audio (12-30: "frog do a handstand" came back after 4 s and was thrown away, so
                # nothing judged it while Pip had said yes). The words still go to the app, marked late, and pair with that reply.
                text = (e.get("transcript") or "").strip()
                self.note("openai-turn-words", words=len(text.split()), late=True)
                self._remember("user", text)
                if text:
                    self._deliver(_server(input_transcription=N(text=text, finished=True, late=True, question=question)))
            elif turn:
                text = (e.get("transcript") or "").strip()
                # A held "mmmm" has no words to write down. Under the director it is still the child's turn: the app has the clip heard.
                unheard = self.listen_only and not text and turn == "voice"
                self.note("openai-turn-words", words=len(text.split()), **({"unheard": True} if unheard else {}))
                self._remember("user", text)
                self._deliver(_server(input_transcription=N(text=text, finished=True, unheard=unheard, question=question)))
                self._release()
                # A hum over her line is the child's turn too: the line is not said again over the answer to it.
                await self._words_in(text or ("(a sound)" if unheard else ""))
        elif kind == "error":
            await self._error(e.get("error") or {})

    def _lead_words(self) -> str:
        return "".join(x["delta"] for x in self.lead_events if x["type"].endswith("transcript.delta"))

    async def _weigh(self, over: bool = False) -> bool:
        """Play the reply once its first words show it is meant for the child. One that turns the request down is never heard: it is taken out
        of the conversation and the line is asked for once more, in other words when the app has them. `over`: no more words are coming. True when the
        reply was turned down and dropped."""
        if self.weighed or not self.opening:
            return False
        said = "".join(x["delta"] for x in self.opening if x["type"].endswith("transcript.delta")).replace("\u2019", "'")
        line = (self.line or {}).get("line") if self.mine else None
        astray = strays(line, said, over) if line else False
        if astray or DECLINES.match(said) and not (line and astray is False and plain_words(line)[:2] == plain_words(said)[:2]):
            again = self.declined < (LINE_ASKS if line else 1)
            self.note("openai-line-refused", said=said[:200], asked=(self.line or {}).get("text"), again=again)
            logger.warning("The tutor turned the request down; %s: %s", "asking again" if again else "ending the turn", said)
            item = next((x["item_id"] for x in self.opening if x.get("item_id")), None)
            self.opening = []
            async with self.lock:
                self.stopped.add(self.active)
                if not over:
                    await self._send("response.cancel")
                if item:
                    await self._forget(item)
                self.declined = self.declined + 1 if again else 0
                if again:
                    self.wanted = True
                else:
                    self._deliver(_server(turn_complete=True))
            return True
        sound = sum(len(x["delta"]) for x in self.opening if x["type"] == "response.output_audio.delta") * 3 / 4 / (OUT_RATE * 2)
        if not over and sound < DECLINE_WAIT_S and len(said.split()) < DECLINE_WORDS and (not said.strip() or astray is None or MAY_DECLINE.fullmatch(said)):
            return False
        self.weighed, self.declined = True, 0
        events, self.opening = self.opening, []
        for e in events:
            await self._on(e)
        return False

    async def _play_lead_in(self) -> None:
        events, self.lead_in, self.lead_events = self.lead_events, None, []
        for e in events:
            await self._on(e)

    def _play_kept(self) -> None:
        kept, self.kept = self.kept, []
        for pcm in kept:
            self._deliver(_server(model_turn=N(parts=[N(text=None, inline_data=N(data=pcm))])))

    async def _unstick(self) -> None:
        """Stop a line stuck on one sound. A line that had been said already just ends there; any other is taken out of the conversation and
        said again, once. Said again after its last word, a praise reached the child twice (say-or-show, 2026-12-23)."""
        held, self.kept = self.stuck.held * 1000, []
        spoken = self.item_ms - held
        # A transcript can run ahead of the voice, so the sound has to be long enough for the words.
        if re.search(r"[.!?][\"\u201d']?\s*$", self.said) and spoken >= len(self.said.split()) * WORD_MS:
            logger.warning("The tutor's voice stuck on one sound after the line; ending the line")
            async with self.lock:
                self.stopped.add(self.active)
                await self._send("response.cancel")
                await self._send("conversation.item.truncate", item_id=self.item, content_index=0, audio_end_ms=int(spoken))
                self.plays_until -= held / 1000
                self.item, self.retried = None, False
                self._remember("assistant", self.said)
                self.said = ""
                if self.open_calls:
                    self._hold_turn(True)
                elif not self.wanted:
                    self._deliver(_server(turn_complete=True))
            return
        logger.warning("The tutor's voice stuck on one sound; %s", "ending the turn" if self.retried else "saying the line again")
        async with self.lock:
            self.stopped.add(self.active)
            await self._send("response.cancel")
            self._interrupted()
            if self.retried:
                self._deliver(_server(turn_complete=True))
            else:
                await self._forget(self.item)
                self.retried = self.wanted = True
            self.item = None

    async def _called(self, item: Dict[str, Any]) -> None:
        try:
            args = json.loads(item.get("arguments") or "{}")
        except ValueError:
            args = {}
        self.open_calls[item["call_id"]] = item["name"]
        self._holds(item.get("id"), len(item.get("arguments") or "") / 3 + 20, item["call_id"])
        self._deliver(N(server_content=None, tool_call=N(function_calls=[N(id=item["call_id"], name=item["name"], args=args)])))

    async def _done(self, r: Dict[str, Any]) -> None:
        self._count(r.get("usage") or {})
        async with self.lock:
            stopped = r["id"] in self.stopped
            self.stopped.discard(r["id"])
            self.active = None
            if r.get("status") == "failed":
                error = ((r.get("status_details") or {}).get("error") or {})
                logger.error("OpenAI response failed: %s", error)
                if error.get("code") in ("insufficient_quota", "session_expired"):
                    raise ConnectionError(error.get("message") or error["code"])
                if not stopped and not self.wanted and not self.speaking and error.get("code") in ("rate_limit_exceeded", "server_error"):
                    await self._refused(error)
                    return
            elif not stopped:
                self.refusals = 0
            if not stopped:
                self._remember("assistant", self.said)
                self.retried = False
                if not self.wanted and self.open_calls:
                    self._hold_turn(True)
                elif not self.wanted:
                    self._deliver(_server(turn_complete=True))
                    self._between_turns()
            self.said = ""
            if self.wanted:
                await self._respond()

    def _between_turns(self) -> None:
        if not self.handle_sent:
            self.handle_sent = True
            self._deliver(N(server_content=None, session_resumption_update=N(new_handle=self.handle)))
        if time.monotonic() - self.opened_at > RECONNECT_AFTER_S:
            self.opened_at = time.monotonic()
            self._deliver(N(server_content=None, go_away=N(time_left="300s")))

    async def _error(self, error: Dict[str, Any]) -> None:
        code = error.get("code") or ""
        if code in ("session_expired", "insufficient_quota", "invalid_api_key"):
            raise ConnectionError(f"OpenAI live: {error.get('message') or code}")
        # A cancel or cut that lost a race with the end of the response is harmless.
        level = logging.INFO if "cancel" in code or "truncat" in str(error.get("message", "")).lower() else logging.ERROR
        logger.log(level, "OpenAI live refused an event: %s", error)
        if code == "conversation_already_has_active_response":
            self.wanted = True
        elif error.get("event_id") == "ask" and self.active == "asked":
            # A turn that never starts must not hold the floor.
            self.active = None
            self._deliver(_server(turn_complete=True))

    def _count(self, u: Dict[str, Any]) -> None:
        i, o = u.get("input_token_details") or {}, u.get("output_token_details") or {}
        cached = i.get("cached_tokens_details") or {}
        ct, ca = cached.get("text_tokens", 0), cached.get("audio_tokens", 0)
        p = PRICES["mini" if "mini" in settings.LUMINA_OPENAI_LIVE_MODEL else "full"]
        amounts = (i.get("text_tokens", 0) - ct, ct, i.get("audio_tokens", 0) - ca, ca, o.get("text_tokens", 0), o.get("audio_tokens", 0))
        if u:
            logger.info("Tutor reply: %d tokens in (%d cached), %d out; the conversation is about %d in %d items", u.get("input_tokens", 0),
                        i.get("cached_tokens", 0), u.get("output_tokens", 0), sum(t for t, _ in self.items.values()), len(self.items))
        self.usage["responses"] += 1
        self.usage["usd"] += sum(a * b for a, b in zip(amounts, p)) / 1e6

    async def close(self) -> None:
        for timer in (self.wait_timer, self.held, self.retry, self.owed_timer):
            if timer:
                timer.cancel()
        if self.reader:
            self.reader.cancel()
        await self.ws.close()


@asynccontextmanager
async def connect(config: Any, rules: str = "", listen_only: bool = False):
    """An open session, ready to talk. A handle nobody remembers raises, and the endpoint then starts cold."""
    handle = getattr(config.session_resumption, "handle", None)
    if handle and handle not in _HISTORY:
        raise LookupError("this conversation is no longer remembered")
    session = session_config(config, rules, listen_only)
    async with websockets.connect(URL + settings.LUMINA_OPENAI_LIVE_MODEL, max_size=None,
                                  additional_headers={"Authorization": f"Bearer {settings.OPENAI_API_KEY}"}) as ws:
        await ws.send(json.dumps({"type": "session.update", "session": session}))
        while True:
            e = json.loads(await asyncio.wait_for(ws.recv(), 15))
            if e["type"] == "session.updated":
                # What OpenAI says it will use, so a log answers "which voice was that?".
                used = e.get("session") or {}
                logger.info("OpenAI live session: model %s, voice %s, delivery rules %s", used.get("model"),
                            ((used.get("audio") or {}).get("output") or {}).get("voice"),
                            "sent" if "# HOW YOU SOUND" in session["instructions"] else "not sent")
                break
            if e["type"] == "error":
                raise ConnectionError(f"OpenAI live refused the session: {e['error'].get('message')}")
        live = OpenAILiveSession(ws, manual=session["audio"]["input"]["turn_detection"] is None, handle=handle, listen_only=listen_only)
        for turn in live.history if handle else []:
            await live._message(turn["role"], turn["text"])
        live.reader = asyncio.create_task(live._read())
        try:
            yield live
        finally:
            await live.close()


def open_live(config: Any, token: Dict[str, Any]):
    """The live session for one signed-in account. `token` is its verified Firebase token."""
    if not live_allowed(token):
        raise LearnerDataNotAllowed()
    return connect(config, VOICE_RULES)
