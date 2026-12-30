"""Units for the lesson-tutor slice of 2026-08-06 (DI BACKLOG item 11):
curiosity-question carve-out, "(not set)" elimination, switch debounce, and
honest session counters. Each test names the live failure it pins.

Live evidence: qa/tutor-reports/lumina-session-review-2026-08-05.md.
"""
import json
from pathlib import Path

from app.api.endpoints.lumina_tutor import (
    STATE_NOTE_OPEN,
    FloorGate,
    PrimitiveState,
    SessionCounters,
    TextQueueEntry,
    build_lesson_system_instruction,
    build_lumina_system_instruction,
    get_primitive_specific_instructions,
    held_back,
    interpolate_line,
    reply_alone,
    interpolate_template,
    input_transcription_message,
    InputTranscriptBoundary,
    OutputTranscriptBoundary,
    should_queue_greeting,
    switch_tail,
)
from app.services.session_ledger import classify_cue
from app.services.tutor_instructions import OPEN_ACTIVITY


def test_input_transcription_preserves_empty_final_boundary():
    from types import SimpleNamespace
    assert input_transcription_message(None) is None
    assert input_transcription_message(SimpleNamespace(text="three", finished=False)) == {
        "type": "user_transcription", "content": "three", "finished": False}
    assert input_transcription_message(SimpleNamespace(text=None, finished=True)) == {
        "type": "user_transcription", "content": "", "finished": True}
    assert input_transcription_message(SimpleNamespace(text="", finished=False)) is None
    # Words written down after the reply went on without them (12-30) reach the app marked late.
    assert input_transcription_message(SimpleNamespace(text="the frog flips", finished=True, late=True)) == {
        "type": "user_transcription", "content": "the frog flips", "finished": True, "late": True}


def test_input_transcription_without_finished_closes_at_provider_response_not_fragments():
    from types import SimpleNamespace as N
    boundary = InputTranscriptBoundary()
    def fragment(text, finished=None):
        return N(server_content=N(input_transcription=N(text=text, finished=finished)))
    assert boundary.observe(fragment('one two'))[0]['finished'] is False
    assert boundary.observe(fragment(' three four five'))[0]['finished'] is False
    assert boundary.observe(N(server_content=N(interrupted=True, turn_complete=True))) == []
    assert boundary.observe(N(tool_call=N(function_calls=[1]))) == [
        {'type': 'user_transcription', 'content': '', 'finished': True}]
    assert boundary.observe(N(server_content=N(model_turn=N(parts=[1])))) == []
    # A late empty provider final marker must not create another learner stream.
    assert boundary.observe(fragment('', True)) == []
    assert boundary.observe(fragment('can you help me?', True))[0]['finished'] is True
    assert boundary.observe(N(server_content=N(turn_complete=True))) == []


# ---------------------------------------------------------------------------
# SessionCounters — the evening session logged turns: 3059 for a ~30-turn
# conversation because every audio FRAME incremented the turn counters.
# ---------------------------------------------------------------------------

def test_counters_ignore_audio_frames():
    c = SessionCounters()
    for _ in range(500):
        c.observe("audio")
    assert c.total_interactions == 0
    assert c.conversation_turns == 0
    assert c.voice_interactions == 0


def test_counters_count_voice_turns_at_activity_start_only():
    c = SessionCounters()
    # one spoken utterance: open bracket, 40 frames, close bracket
    c.observe("activity_start")
    for _ in range(40):
        c.observe("audio")
    c.observe("activity_end")
    assert c.voice_interactions == 1
    assert c.conversation_turns == 1
    assert c.total_interactions == 1


def test_counters_mixed_session_shape():
    c = SessionCounters()
    for _ in range(3):
        c.observe("text")
    for _ in range(2):
        c.observe("activity_start")
        for _ in range(25):
            c.observe("audio")
        c.observe("activity_end")
    c.observe("update_context")
    c.observe("switch_primitive")
    assert c.conversation_turns == 5          # 3 text + 2 voice
    assert c.voice_interactions == 2
    assert c.total_interactions == 7          # 3 text + 2 voice + ctx + switch


# ---------------------------------------------------------------------------
# "(not set)" elimination — the tutor spoke a literal "(not set)" as an entire
# turn (morning session 14:12:44, seq 584). Placeholder text must never enter
# outbound prompt text.
# ---------------------------------------------------------------------------

_SCAFFOLD = {
    "taskDescription": "Exploring a machine profile: {{machineName}} ({{category}}).",
    "contextKeys": ["machineName", "category", "era", "sectionsOpened"],
    "scaffoldingLevels": {
        "level1": '"What do you already know about {{machineName}}?"',
        "level2": '"What part surprises you most?"',
        "level3": '"This machine works by {{howItWorksSummary}}."',
    },
    "commonStruggles": [
        {"pattern": "Stuck", "response": "Talk about {{machineName}}."},
        {"pattern": "Lost", "response": "Re-read {{missingKey}} together."},
    ],
}


def test_scaffold_never_contains_not_set_marker():
    data = {"machineName": "Excavator", "category": "Construction"}
    out = get_primitive_specific_instructions("machine-profile", data, _SCAFFOLD)
    assert "(not set)" not in out


def test_scaffold_omits_unset_context_keys():
    data = {"machineName": "Excavator", "category": "Construction"}
    out = get_primitive_specific_instructions("machine-profile", data, _SCAFFOLD)
    assert "machineName: Excavator" in out
    assert "era" not in out.split("**RUNTIME STATE:**")[1].split("**SCAFFOLDING")[0]


def test_scaffold_drops_script_lines_with_unresolved_placeholders():
    data = {"machineName": "Excavator", "category": "Construction"}
    out = get_primitive_specific_instructions("machine-profile", data, _SCAFFOLD)
    # level3 references howItWorksSummary (absent) — the LINE is dropped, the
    # resolvable levels stay.
    assert "Level 1:" in out and "Level 2:" in out
    assert "Level 3:" not in out
    # struggle with the unresolved response is dropped; the resolvable one stays
    assert "Talk about Excavator." in out
    assert "Re-read" not in out


def test_scaffold_all_keys_unset_yields_placeholder_free_state_section():
    out = get_primitive_specific_instructions("machine-profile", {}, _SCAFFOLD)
    assert "(not set)" not in out
    assert "(no state reported yet)" in out


def test_interpolate_template_drops_unresolved():
    assert interpolate_template("by {{x}}.", {}) == "by ."
    assert interpolate_template("by {{x}}.", {"x": "pistons"}) == "by pistons."


def test_interpolate_line_strict():
    assert interpolate_line("by {{x}}.", {}) is None
    assert interpolate_line("", {"x": 1}) is None
    assert interpolate_line("by {{x}}.", {"x": "pistons"}) == "by pistons."


# ---------------------------------------------------------------------------
# The floor gate (2026-08-08) — every cue source used to send the instant it
# fired. Live evidence, logs/lumina-sessions/2026-08-08-125623-…-8e5ef21b96fc:
# five sends inside 3.1s (13:01:29.5→32.7) of which only the last was spoken;
# three turns killed by our own text 40-55ms after it landed; and the switch
# announcement arriving 2.1s AFTER the activity it announced had spoken.
# ---------------------------------------------------------------------------

def test_floor_starts_free():
    """Nothing has spoken yet — the opening greeting must not wait on anyone."""
    assert not FloorGate().busy


def test_floor_is_held_while_a_reply_to_the_learner_is_expected(monkeypatch):
    # Session fc652416367e (2026-11-15): the learner said the answer, the tutor began to
    # credit it, and a state note sent 440ms into her reply cut her off, twice.
    import app.api.endpoints.lumina_tutor as tutor
    now = [100.0]
    monkeypatch.setattr(tutor.time, "monotonic", lambda: now[0])
    g = FloorGate()
    g.expect_reply(3.0)
    assert g.busy                 # activity_end: her reply is coming
    now[0] += 3.1
    assert not g.busy             # no reply came (a turn of noise): the gate does not wedge
    g.expect_reply(3.0)
    g.take()                      # her first audio frame
    now[0] += 10
    assert g.busy                 # a long reply still holds the floor
    g.release()                   # turn end, or a barge-in
    assert not g.busy
    g.expect_reply(3.0)
    g.release()                   # a turn end clears the expectation too
    assert not g.busy


def test_floor_is_taken_at_send_and_freed_at_turn_end():
    g = FloorGate()
    g.take()
    assert g.busy
    g.release()
    assert not g.busy


def test_the_watchdog_sits_far_above_any_real_utterance():
    """A read-aloud block ran 41s of audio. If the watchdog is anywhere near
    that, it becomes the policy timer this design removed."""
    from app.api.endpoints.lumina_tutor import FLOOR_WATCHDOG_S
    assert FLOOR_WATCHDOG_S >= 60


# --- who may cut in is DECLARED, never inferred -------------------------------

def _interrupting(batch):
    """The gate's step 1 predicate."""
    return any(e.interrupt for e in batch)


def test_a_cue_waits_by_default():
    """Silence is recoverable; a severed sentence is what the child hears."""
    assert TextQueueEntry(text="[ANSWER_CORRECT] nice one").interrupt is False
    assert not _interrupting([TextQueueEntry(text="[CURRENT STATE] streak: 2")])


def test_one_interrupting_cue_carries_the_whole_batch_in():
    """A cue that piled up behind an interrupting one goes out WITH it —
    otherwise it would land on the reply it just provoked, which is the
    original stampede wearing a different hat."""
    batch = [
        TextQueueEntry(text="[CURRENT STATE] streak: 2"),
        TextQueueEntry(text="[PRIMITIVE SWITCH]", interrupt=True),
        TextQueueEntry(text="[ACTIVITY_START] sorting-station"),
    ]
    assert _interrupting(batch)
    assert len(batch) == 3          # nothing is dropped to buy the interrupt


# --- supersession: what collapses, and what must NOT -------------------------

def _collapse(entries):
    """The gate's step 3, exactly as handle_text_to_ai runs it:
    delete-then-reinsert on an insertion-ordered dict moves the survivor to
    the end, so the newest claim speaks in its arrival position."""
    kept, superseded = {}, 0
    for index, item in enumerate(entries):
        key = item.supersedes_key(index)
        if key in kept:
            superseded += 1
            del kept[key]
        kept[key] = item
    return [e.text for e in kept.values()], superseded


def _switch(label):
    return TextQueueEntry(text="[PRIMITIVE SWITCH]", render=lambda: label)


def test_four_taps_are_one_switch():
    """The one drop the live evidence justifies: a child flipping tabs fires a
    switch per tap, and the tutor greeted activities they had already left."""
    texts, superseded = _collapse([_switch(x) for x in "abcd"])
    assert len(texts) == 1
    assert superseded == 3


def test_repeated_state_cues_ride_out_together_rather_than_being_dropped():
    """Two [CURRENT STATE]s a second apart are the pair where the second killed
    the reply to the first (13:05:16.289). Batching is what fixes that — they
    now leave as ONE turn. Dropping the older one is not required, and a rule
    broad enough to do it would also eat [ANSWER_CORRECT]."""
    texts, superseded = _collapse([
        TextQueueEntry(text="[CURRENT STATE] streak: 1"),
        TextQueueEntry(text="[CURRENT STATE] streak: 2"),
    ])
    assert texts == ["[CURRENT STATE] streak: 1", "[CURRENT STATE] streak: 2"]
    assert superseded == 0


def test_different_cues_all_survive_as_one_turn():
    """SCOPE FENCE. Batching is not deduplication: "[ANSWER_CORRECT] then
    [NEXT_ITEM]" is one coherent thing to say. If these collapse, the tutor
    stops celebrating right answers."""
    texts, superseded = _collapse([
        TextQueueEntry(text="[ANSWER_CORRECT] Hopper, first try."),
        TextQueueEntry(text="[NEXT_ITEM] Challenge 2 of 10."),
    ])
    assert texts == ["[ANSWER_CORRECT] Hopper, first try.",
                     "[NEXT_ITEM] Challenge 2 of 10."]
    assert superseded == 0


def test_the_connect_burst_of_activity_starts_survives_intact():
    """REGRESSION GATE. A lesson fires one [ACTIVITY_START] per activity at
    connect (four of them at 12:56:23.760). Same tag, different activities —
    collapsing by tag alone would have silently eaten three scaffolds."""
    starts = [TextQueueEntry(text=f"[ACTIVITY_START] activity {i}") for i in range(4)]
    texts, superseded = _collapse(starts)
    assert len(texts) == 4
    assert superseded == 0


def test_student_text_never_collapses():
    """A child who types twice said two things."""
    texts, superseded = _collapse([
        TextQueueEntry(text="why is it called a hopper"),
        TextQueueEntry(text="is it heavy"),
    ])
    assert texts == ["why is it called a hopper", "is it heavy"]
    assert superseded == 0


def test_a_superseded_switch_leaves_no_trace():
    """Rendering happens at SEND time. Three of four taps are never rendered,
    so they never move `announced_primitive` — 'Previous activity' names where
    the student came from, not a screen they crossed in 300ms."""
    announced = {"value": "curator-brief"}
    rendered = []

    def make(target):
        def render():
            frm = announced["value"]
            announced["value"] = target
            rendered.append(target)
            return f"[PRIMITIVE SWITCH] {frm} -> {target}"
        return render

    entries = [TextQueueEntry(text="[PRIMITIVE SWITCH]", render=make(t))
               for t in ("a", "b", "c")]
    kept = {}
    for i, e in enumerate(entries):
        k = e.supersedes_key(i)
        if k in kept:
            del kept[k]
        kept[k] = e
    out = [e.render() for e in kept.values()]

    assert rendered == ["c"]                       # a and b were never said
    assert out == ["[PRIMITIVE SWITCH] curator-brief -> c"]
    assert announced["value"] == "c"


# ---------------------------------------------------------------------------
# Fix A — the curiosity carve-out must be present, and the unscoped rule the
# model over-generalized must be gone, in BOTH system-instruction builders.
# ---------------------------------------------------------------------------

def _lesson_prompt() -> str:
    return build_lesson_system_instruction(
        {"topic": "Excavators", "grade_level": "Kindergarten",
         "objectives": [], "ordered_components": []},
        {},
    )


def _standalone_prompt() -> str:
    return build_lumina_system_instruction(
        "machine-profile", {"machineName": "Excavator"},
        {"topic": "Excavators", "grade_level": "Kindergarten",
         "objectives": [], "ordered_components": []},
        {}, tutoring_scaffold=None,
    )


def test_lesson_prompt_carries_curiosity_carveout():
    p = _lesson_prompt()
    assert "QUESTIONS FROM THE STUDENT" in p
    assert "ANSWER IT FIRST" in p
    # the unscoped rule the model generalized into deflection is gone
    assert "Never give direct answers" not in p
    assert "active challenge's answer" in p


def test_standalone_prompt_carries_curiosity_carveout():
    p = _standalone_prompt()
    assert "QUESTIONS FROM THE STUDENT" in p
    assert "ANSWER IT FIRST" in p
    assert "Never give direct answers" not in p


def test_each_teaching_rule_is_said_once():
    """Two rules that pulled against each other made the OpenAI tutor praise a wrong answer (2026-12-22)."""
    for p in (_lesson_prompt(), _standalone_prompt()):
        assert p.count("# WHEN THE CHILD ANSWERS") == 1
        for old in ("encouraging, supportive tone", "Celebrate progress", "ENCOURAGE mistakes"):
            assert old not in p


def test_the_tutor_talks_to_the_child_it_has():
    """Age 3, Power Up Robot: "Could you tell me what you notice first on the canvas, and what might change?" (Chris, 2026-12-22)."""
    from app.services.tutor_instructions import EARLY, OLDER, PRESCHOOL, age_rules, tutor_rules
    want = {PRESCHOOL: ["preschool (age 3)", "preschool children (ages 3-5)", "PK", "Pre-K", "preschool (age 4 to 5, ready for kindergarten)"],
            EARLY: ["K", "Kindergarten", "kindergarten students (ages 5-6)", "1", "grade 2"], OLDER: ["3", "grade 4", "8"], "": ["K-6", "elementary", ""]}
    for rules, grades in want.items():
        for g in grades:
            assert age_rules(g) == rules, g
    # Words that ask for a quiet voice made Pip sound mellow in lessons (Chris, 2026-12-23).
    for grade in ("preschool (age 3)", "Kindergarten", "grade 4"):
        sound = tutor_rules(grade).split("\n\n")[0]
        assert "UPBEAT" in sound and not any(w in sound.lower() for w in ("gentle", "soft", "slow", "calm", "quiet"))
    from app.services import tutor_instructions
    # Cookie for Bear, 2026-12-23: "move one cookie toward Bear, gently" and "the screen showed the bear has a cookie".
    assert "# HOW YOU TALK WHILE YOU PLAY" in tutor_rules("preschool (age 3)") and "# HOW YOU TALK WHILE YOU PLAY" not in tutor_rules("grade 4")
    for state in ({"phase": "checked", "workspace": {"progression": "observer", "lastResponse": {"correct": ok}}} for ok in (True, False)):
        note = tutor_instructions.for_your_next_reply({"task": state}).lower()
        assert note and not any(w in note for w in ("gently", "screen checked", "softly", "slowly"))


def test_the_tutor_frames_then_asks():
    """A 2026-12-27 lesson: Pip talked 178 of 337 s, 96 s of it reading the screen out, and asked almost nothing. Chris had to ask
    "which side is the factory?" himself. Every age gets the teach, check, apply cycle, and nothing asks her to hold questions back or
    read captions out."""
    from app.services.tutor_instructions import tutor_rules
    for grade in ("preschool (age 3)", "Kindergarten", "grade 4"):
        rules = tutor_rules(grade)
        assert "teach, check, then the child applies it" in rules and "Never more than two short sentences" in rules
        assert "Never narrate the lesson" in rules
        assert "Keep questions for when" not in rules and "one short sentence for each caption" not in rules
        assert "Say aloud anything they need to read" not in rules


def test_a_teaching_screen_gets_one_short_teaching_step():
    """Trash truck lesson, 2026-12-27: on a deep dive section the note said the child's words were no answer, and she went quiet."""
    from app.services.tutor_instructions import for_your_next_reply, TEACH_TURN
    section = {"task": {"task": "Teach A Truck at Work", "phase": "working", "workspace": {"progression": "observer", "teaching": True}}}
    assert for_your_next_reply(section) == TEACH_TURN
    assert "next_section" in TEACH_TURN and "never one that asks back what you just said" in TEACH_TURN


def test_prompts_document_session_resumed_tag():
    assert "[SESSION RESUMED]" in _lesson_prompt()
    assert "[SESSION RESUMED]" in _standalone_prompt()


# ---------------------------------------------------------------------------
# PrimitiveState (CTX-1, 2026-08-07) — the tutor is no longer NOTIFIED when the
# student moves something inside a primitive. It was pushed as a "silent"
# [CONTEXT UPDATE], but this transport has no silent mode: every realtime text
# send closes the turn and registers as user activity. In the 2026-08-06 lesson
# 9 of 17 barge-ins were the server interrupting itself, four of them these
# updates — one clipped a celebration at its first word — and on a turn longer
# than the gate's 8s ceiling the model took the floor with nothing to answer and
# read a prompt line aloud to a child.
#
# The state itself is kept and rides out on the next message that genuinely
# asks the model for a turn. These tests pin BOTH halves: the push is gone, and
# the model is still informed.
# Live evidence: logs/lumina-sessions/2026-08-06-113439-lumina-tutor-9afd09131cde.jsonl
# ---------------------------------------------------------------------------

def test_state_is_never_a_message_of_its_own():
    """The deleted channel. Merging state produces nothing to send — the only
    way it reaches the model is riding on a message that already wanted a turn."""
    s = PrimitiveState()
    s.merge({"slider": 3})
    assert s.attached == 0


def test_state_rides_out_on_the_next_message_that_asks_for_a_turn():
    s = PrimitiveState()
    s.merge({"problem": "3 + 4"})
    out = s.attach("[DI_ITEM] Judge the student's spoken answer.")
    assert out.startswith(STATE_NOTE_OPEN)
    assert "problem: 3 + 4" in out
    # the ask stays LAST so it is the most recent thing in the model's context
    assert out.rstrip().endswith("Judge the student's spoken answer.")
    assert s.attached == 1


def test_the_cue_tag_survives_attachment():
    """classify_cue reads the leading bracket tag. handle_text_to_ai
    classifies BEFORE attaching, so [DI_ITEM] stays [DI_ITEM] in the ledger and
    for fault-injection arming even though the sent text now leads with state."""
    s = PrimitiveState()
    s.merge({"problem": "3 + 4"})
    original = "[DI_ITEM] Judge this."
    assert classify_cue(original) == "[DI_ITEM]"
    # why order matters: the note in front is not a cue, so classifying after
    # attaching would file a [DI_ITEM] as student text
    assert classify_cue(s.attach(original)) == "text"


def test_any_bracket_tag_is_a_cue():
    """The roster used to be six hardcoded tags, so the 40+ others the client
    actually fires — the whole [ANSWER_CORRECT]/[NEXT_ITEM]/[READ_SECTION]
    family — were classified as student text and coalesced by position
    instead of by kind."""
    for tag in ("[READ_SECTION]", "[ANSWER_CORRECT]", "[NEXT_ITEM]",
                "[CONCEPT_SELECTED]", "[ACTIVITY_START]", "[PRIMITIVE SWITCH]"):
        assert classify_cue(f"{tag} body text") == tag


def test_student_text_is_not_a_cue():
    assert classify_cue("why is it called a hopper?") == "text"
    assert classify_cue("[lowercase] is not a tag") == "text"


def test_twenty_slider_positions_collapse_to_one_state():
    """A slider dragged across twenty positions is one state, not twenty — and
    costs one attachment, not twenty interruptions."""
    s = PrimitiveState()
    for i in range(20):
        s.merge({"slider": i})
    out = s.attach("The student asked a question.")
    assert "slider: 19" in out
    assert "slider: 18" not in out
    assert s.attached == 1


def test_unchanged_state_is_not_resent():
    s = PrimitiveState()
    s.merge({"slider": 3})
    first = s.attach("cue one")
    second = s.attach("cue two")
    assert first.startswith(STATE_NOTE_OPEN)
    assert second == "cue two"      # nothing changed; nothing to say
    assert s.attached == 1


def test_a_later_change_is_sent_again():
    s = PrimitiveState()
    s.merge({"slider": 3})
    s.attach("cue one")
    s.merge({"slider": 9})
    assert "slider: 9" in s.attach("cue two")
    assert s.attached == 2


def test_merge_is_a_delta_not_a_replacement():
    """Primitives push partial bags; a DI pack updating `problem` must not
    erase the `challengeType` the tutor still needs."""
    s = PrimitiveState()
    s.merge({"challengeType": "addition", "problem": "3 + 4"})
    s.merge({"problem": "5 + 2"})
    out = s.attach("cue")
    assert "challengeType: addition" in out
    assert "problem: 5 + 2" in out


def test_empty_state_attaches_nothing():
    s = PrimitiveState()
    assert s.attach("cue") == "cue"
    assert s.attached == 0


def test_switch_replaces_state_and_counts_as_already_conveyed():
    """REGRESSION GATE for the CTX-1 scope fence. A new primitive's data
    replaces the old — the last activity's state must never be described as
    this one's — and the [PRIMITIVE SWITCH] announcement already carries it in
    the scaffold, so it is not attached a second time."""
    s = PrimitiveState()
    s.merge({"slider": 3})
    s.reset({"word": "cat"})
    assert s.attach("cue") == "cue"          # scaffold already said it
    s.merge({"word": "dog"})
    out = s.attach("cue two")
    assert "word: dog" in out
    assert "slider" not in out               # the old activity is gone


def test_unserializable_state_still_attaches():
    """The signature is only a change-detector. A primitive pushing something
    JSON can't take must not kill the tutor's state channel."""
    class Opaque:
        def __repr__(self):
            return "<opaque>"

    s = PrimitiveState()
    s.merge({"thing": Opaque()})
    assert s.attach("cue").startswith(STATE_NOTE_OPEN)
    assert s.attach("cue two") == "cue two"   # and still de-dupes


def test_the_state_note_is_not_a_tagged_message():
    """The note used to open "[CURRENT STATE] ..." and the prompt listed it as
    "- [CURRENT STATE]: ...". The model FABRICATED that shape on turns where
    nothing was attached at all (state_attached=0 in every ledger:
    hundreds-chart 2026-09-05, formula-lab 2026-08-23), opening with
    "[CURRENT STATE]: {...json...}" before its first spoken word. A tagged
    message type is a template; a parenthetical note is not. No bracket tag
    anywhere in the note, and no "[CURRENT STATE]" left in the prompt for the
    model to borrow."""
    from app.services.tutor_instructions import tutor_rules
    s = PrimitiveState()
    s.merge({"challengeType": "count-by-2s", "attemptNumber": 1})
    out = s.attach("What should I do first here?")
    note = out[: out.index("What should I do first here?")]
    assert "[" not in note and "]" not in note
    assert note.startswith("(") and note.rstrip().endswith(")")
    assert "CURRENT STATE" not in tutor_rules("K")


# --- scripted cues own their floor: no state preamble ------------------------
# Found live 2026-08-14 (ten-frame --di drive): the runner's per-item context
# update rode out on the next [TF_ITEM] cue and the model NARRATED the state
# block — "[CURRENT STATE]: … The target answer for this new item is 'four'" —
# answer included, before speaking its say-exactly line. Every state-attached
# cue in that run was narrated (6/6); every clean cue was not (0/2). The fix is
# the transport's, not the prompt's (the prompt already forbade reading it, and
# lost): a judged cue declares `scripted`, and the gate never attaches state to
# a batch made only of scripted cues.
# ---------------------------------------------------------------------------

def _attach_allowed(batch):
    """The gate's attach predicate: state rides out unless EVERY entry in the
    batch declared itself a scripted, self-contained cue."""
    return any(not e.scripted for e in batch)


def test_a_cue_is_unscripted_by_default():
    """An ordinary primitive's cue keeps the state channel — the improvised
    reply it asks for NEEDS to know where the student is."""
    assert TextQueueEntry(text="[READ_SECTION] intro").scripted is False
    assert _attach_allowed([TextQueueEntry(text="[READ_SECTION] intro")])


def test_a_batch_of_scripted_cues_refuses_the_state_preamble():
    assert not _attach_allowed([
        TextQueueEntry(text='[TF_ITEM] Say exactly: "How many did you see?"',
                       scripted=True),
    ])


def test_one_unscripted_entry_keeps_the_state_channel_for_the_batch():
    """A [PRIMITIVE SWITCH] coalescing with a judged opener still wants the
    model told where the student is — the announcement is not a script."""
    assert _attach_allowed([
        TextQueueEntry(text="[PRIMITIVE SWITCH]", render=lambda: "switch"),
        TextQueueEntry(text='[TF_ITEM] Say exactly: "…"', scripted=True),
    ])


def test_skipped_state_is_pending_not_lost():
    """Suppression defers, never drops: the gate simply does not call attach()
    for a scripted batch, so the change still rides the next unscripted
    floor-giving message (a student's typed question, a hint request)."""
    s = PrimitiveState()
    s.merge({"stimulus": "four dots"})
    out = s.attach("why is it called a ten frame?")
    assert "stimulus: four dots" in out


# --- the prompt no longer advertises a channel that does not exist ----------

def test_prompts_do_not_mention_the_deleted_context_update_channel():
    for p in (_lesson_prompt(), _standalone_prompt()):
        assert "[CONTEXT UPDATE]" not in p


def test_prompts_document_the_state_note_without_naming_a_tag():
    """Both prompts still tell the model the note exists and is not for the
    child -- and neither hands it a "[CURRENT STATE]" tag to reproduce (the
    fabricated-block defect, see test_the_state_note_is_not_a_tagged_message)."""
    for p in (_lesson_prompt(), _standalone_prompt()):
        assert "note in parentheses" in p
        assert "Never open a turn with a bracketed tag" in p
        assert "[CURRENT STATE]" not in p


def test_lesson_prompt_still_announces_the_primitive_switch_channel():
    """SCOPE FENCE: navigation and within-primitive state are different
    channels. CTX-1 deletes only the second. If the model stops being told it
    will hear about activity changes, the wrong channel was deleted."""
    p = _lesson_prompt()
    assert "[PRIMITIVE SWITCH]" in p
    assert "start the new one at once" in p


# ---------------------------------------------------------------------------
# DI-GREET-1 — the improvised greeting turn vs. a pack that scripts its opener.
#
# Found live 2026-08-10 (word-flip, session 5269fc87d6da). The greeting is
# queued with end_of_turn=True, so the model takes a turn AT CONNECT — while the
# client is still waiting for the microphone and has not sent a cue. On a DI
# pack the turn arrives ~15s before the scripted opener and, in the observed
# run, ended with the tutor asking its OWN question; the child answered that,
# which barged in over the real ask, and item 1 ran with no question at all.
#
# This is also the true root of residual SWAP-1 — an earlier fix deleted the
# CATALOG directive that asked the same turn to compose a how-to-play, which
# took one job off the turn but could not remove the turn.
# ---------------------------------------------------------------------------

def test_a_pack_that_owns_its_opening_is_not_told_to_greet():
    """The whole point: a DI pack must be SILENT until its first cue."""
    assert should_queue_greeting(owns_opening=True, resumption_handle=None) is False


def test_owns_opening_beats_a_warm_resume_too():
    """Belt and braces — neither reason to stay quiet may cancel the other."""
    assert should_queue_greeting(owns_opening=True, resumption_handle="h-1") is False


def test_a_warm_reconnect_still_skips_the_greeting():
    """Pre-existing behaviour, pinned so the DI change cannot regress it:
    The model restored the conversation, so a greeting would be a duplicate."""
    assert should_queue_greeting(owns_opening=False, resumption_handle="h-1") is False


def test_an_ordinary_surface_on_a_fresh_connect_still_gets_an_opening_turn():
    """SCOPE FENCE. Every ordinary tutoring surface still gets a first turn at connect; DI-GREET-1 removes that turn only
    where a script replaces it. What the turn asks for is OPEN_ACTIVITY (principle 10): the activity starts at once,
    no "I'm ready to help you explore"."""
    assert should_queue_greeting(owns_opening=False, resumption_handle=None) is True


# ---------------------------------------------------------------------------
# DI-GREET-1 at the SWITCH boundary (lesson-bench sitting b833c0f89475,
# 2026-09-03). `owns_opening` was honored at session-init only; the
# [PRIMITIVE SWITCH] into a judged pack still closed with "Greet the student
# briefly" and took a turn of its own. The model filled it: a greeting, "Put 5
# circles onto the frame", a fabricated "[CUE_1] Say exactly: …" and the whole
# stage direction voiced — 200 words, ~57s — while the real [TF_ITEM] opener
# waited 52.7s for the floor.
# ---------------------------------------------------------------------------

def test_a_pack_that_owns_its_opening_is_not_asked_to_greet():
    tail = switch_tail(owns_opening=True, from_type="counting-board")
    assert "greet" in tail.lower()
    assert "Do not greet" in tail
    assert "Greet the student briefly" not in tail
    assert "quoted line" in tail


def test_an_improvising_primitive_opens_like_cookie_for_bear():
    """Principle 10 (PRINCIPLES.md, 2026-12-26): the switch into a non-pack still gets a turn, and that turn starts the
    activity at once: what to do first, in one short line. No greeting, nothing about Pip, no "tell me about" opener,
    and no talk of the activity the child just left."""
    tail = switch_tail(owns_opening=False, from_type="ten-frame")
    assert tail == OPEN_ACTIVITY
    assert "Give Bear the cookie" in tail
    assert "No greeting" in tail and "tell me about" in tail
    assert "ten-frame" not in tail


def _held_switch(label="ten-frame"):
    return TextQueueEntry(text="[PRIMITIVE SWITCH]", held=True, scripted=True,
                          render=lambda: f"[PRIMITIVE SWITCH] -> {label}")


def test_a_held_switch_never_ships_alone():
    assert held_back([_held_switch()])


def test_an_ordinary_switch_ships_as_before():
    assert not held_back([TextQueueEntry(text="[PRIMITIVE SWITCH]",
                                          render=lambda: "x")])


def test_an_empty_batch_is_not_held():
    assert not held_back([])


def test_the_packs_first_cue_carries_the_held_switch_out_in_front():
    """The gate prepends `pending` to the next batch, so the announcement is
    context at the top of the opener's turn — not a prompt of its own."""
    pending = [_held_switch()]
    cue = TextQueueEntry(text='[TF_ITEM] Say exactly: "Hi! Time to work with the ten frame!"',
                         scripted=True)
    batch = pending + [cue]
    assert not held_back(batch)
    texts, superseded = _collapse(batch)
    assert texts == ["[PRIMITIVE SWITCH]", cue.text]
    assert superseded == 0


def test_a_held_switch_keeps_the_state_channel_closed():
    """The pack's per-item context update lands between switch and cue. The
    opener is say-exactly; if the held announcement were unscripted the batch
    would reopen the [CURRENT STATE] preamble and the model would narrate the
    item, target answer included (the defect `scripted` exists for)."""
    batch = [_held_switch(), TextQueueEntry(text="[TF_ITEM] Say exactly: ...", scripted=True)]
    assert all(e.scripted for e in batch)


def test_a_child_who_walks_on_never_hears_the_held_switch():
    """Held + a later switch: same tag, so the later one supersedes it and its
    render is never called — no ghost 'Previous activity'."""
    rendered = []

    def make(label):
        def render():
            rendered.append(label)
            return f"[PRIMITIVE SWITCH] -> {label}"
        return render

    held = TextQueueEntry(text="[PRIMITIVE SWITCH]", held=True, scripted=True,
                          render=make("ten-frame"))
    later = TextQueueEntry(text="[PRIMITIVE SWITCH]", render=make("take-home-activity"))
    batch = [held, later]
    assert not held_back(batch)
    kept = {}
    for i, e in enumerate(batch):
        k = e.supersedes_key(i)
        if k in kept:
            del kept[k]
        kept[k] = e
    out = [e.render() for e in kept.values()]
    assert rendered == ["take-home-activity"]
    assert out == ["[PRIMITIVE SWITCH] -> take-home-activity"]


def _spoken(chunks):
    """(text, audio frames received so far) per chunk -> the chunks that reach the client (LB-15)."""
    boundary = OutputTranscriptBoundary()
    return [text for text, frames in chunks if boundary.spoken(text, frames)]


def test_output_transcript_drops_unspoken_markup_and_the_rest_of_its_turn():
    # Session 2026-09-29-115635: the spoken line, then the system instruction with no audio behind it.
    assert _spoken([("Let's count them together ", 4), ('and touch each butterfly', 7), (' as we go.', 10),
                    ('---\n\n**LESSON ACTIVITIES (0 total):**\nNone\n\n**YOUR ROLE:**\n1. **Provide', 10),
                    ('scaffolded hints** - Never give away the answer', 10)]) \
        == ["Let's count them together ", 'and touch each butterfly', ' as we go.']
    # 2026-09-24-230229: an answer key after the question.
    assert _spoken([('Look at the picture and ', 3), ('tell me what you see.', 7),
                    ('---\n\n### Answer Key & Explanation:\n- **Correct Answer:** Bowl', 7)]) \
        == ['Look at the picture and ', 'tell me what you see.']
    assert _spoken([('What word do you ', 5), ('see on the card?', 10), ('---', 10)]) == ['What word do you ', 'see on the card?']


def test_output_transcript_keeps_spoken_words_including_inline_bold_and_line_breaks():
    # DI era: the transcript bolds a spoken word; audio carries it.
    assert _spoken([('The first sound in', 3), (' **ant**', 5), (' is aaa.', 8)]) == ['The first sound in', ' **ant**', ' is aaa.']
    assert _spoken([(' I see\nfive fish.', 4), (' Great!', 4)]) == [' I see\nfive fish.', ' Great!']
    # Markup with new audio behind it is left alone: only text no audio carries is dropped.
    assert _spoken([('Step one', 2), ('\n1. **count**', 5)]) == ['Step one', '\n1. **count**']


def test_output_transcript_boundary_resets_each_turn():
    boundary = OutputTranscriptBoundary()
    assert boundary.spoken('Nice.', 3) and not boundary.spoken('---', 3) and not boundary.spoken('more', 3)
    boundary.turn_start()
    assert boundary.spoken('Next one!', 2)


def test_output_transcript_drops_transcriber_placeholders_only():
    # Session 2026-10-07-110428 (counting-board build_n): a turn of wordless audio transcribed as "<no speech>{pause}",
    # split across two chunks, reached the screen as the tutor's words.
    assert _spoken([('<no ', 0), ('speech>{pause}', 17)]) == []
    # Words around a placeholder in the same turn are kept.
    assert _spoken([('Ooh, look ', 3), ('{pause}', 5), ('at your butterflies!', 9)]) == ['Ooh, look ', 'at your butterflies!']


# ── What the child's next words count as (2026-12-22) ─────────────────────────

def _packet(progression, **task):
    key = task.pop("key", None)
    workspace = {"progression": progression, **({"expectedAnswer": key} if key else {})}
    return {"task": {"phase": "working", "task": "t", **task, "workspace": workspace}}


def test_the_note_says_what_the_next_words_count_as():
    from app.services.tutor_instructions import for_your_next_reply as next_words
    assert "The right answer is: three" in next_words(_packet("observer", key="three"))
    by_hand = next_words(_packet("observer"))
    assert "not an answer" in by_hand and "The right answer is" not in by_hand
    assert "every choice" in by_hand and "letters" not in by_hand
    assert "letters" in next_words(_packet("observer", task="Read the tag. Put it on its picture."))
    assert "This screen teaches; nothing on it is graded" in next_words(_packet("learner"))
    # A script owns the words: say nothing.
    for state in (_packet(None), {"task": None}, {}, None):
        assert next_words(state) == ""


def test_a_hint_starts_from_what_the_child_just_did():
    # A real session, 2026-12-22: after four popped balloons the hint was "try counting them one by one".
    from app.services.tutor_instructions import for_your_next_reply as next_words
    said = next_words(_packet("observer", task="Bunny wants a little balloon."))
    assert "Start from what they just did" in said and "count" not in said.lower()
    assert "counting each one" in next_words(_packet("observer", task="How many bugs are on the leaf?"))
    assert "counting each one" in next_words(_packet("observer", demand={"question": "Count the fish."}))


def test_the_note_rides_with_the_state():
    s = PrimitiveState()
    s.reset({})
    s.merge({"liveRuntime": _packet("observer")})
    note, _, ask = s.attach("The next task is on screen.").partition("\n)\n\n")
    assert "For your next reply: The child answers this with their hands" in note
    assert ask == "The next task is on screen."


def test_every_boss_mode_says_what_the_next_words_count_as():
    """boss_modes.json: one real activity for each way a child answers, with what the app sends. A wrong tap left the tutor with no
    note at the moment children say "I'm stuck", in all seven modes the screen checks."""
    import json
    from pathlib import Path
    from app.services.tutor_instructions import for_your_next_reply as next_words
    modes = json.loads((Path(__file__).parent / "tutor_live/boss_modes.json").read_text(encoding="utf-8"))
    assert len(modes) == 10
    for mode in modes:
        for m in mode["moments"]:
            said, key = next_words(m["packet"]), (m["packet"]["task"].get("workspace") or {}).get("expectedAnswer")
            assert ("not right yet" in said) == (m["packet"]["task"]["phase"] == "checked" and m["kind"] != "credit"), (mode["mode"], m["kind"])
            if m["kind"] == "stuck":
                offered = "pull_lever" in json.dumps(m["packet"]["choices"])
                assert ("call pull_lever first" in said) == offered and ("Do not say the screen changed" in said) != offered
            if m["kind"] == "credit" and not key:
                assert said.startswith("Their try is right."), mode["mode"]
            else:
                assert ("This screen teaches; nothing on it is graded" if mode["mode"] == "not graded" else "The child answers this out loud" if key
                                       else "The child answers this with their hands") in said, (mode["mode"], m["kind"])


# ── A preschooler who stops: the task again, with joy (2026-12-23) ──────────

PAUSED = "The learner changed their work and has stopped for 5 seconds without submitting it."


def _paused_state(preschool=True, expected=None, **demand):
    s = PrimitiveState(preschool=preschool)
    s.merge({"liveRuntime": {"task": {"task": "Give Bear the cookie.", "phase": "working", "demand": demand},
                             "workspace": {}}})
    s._state["liveRuntime"]["task"]["workspace"] = {"progression": "observer", "expectedAnswer": expected}
    return s


def test_a_preschooler_who_stops_hears_the_task_again_and_no_made_up_step():
    said = _paused_state().attach(PAUSED)
    assert 'in its own words: "Give Bear the cookie."' in said
    assert "no left, right, up or down, no new step" in said
    assert "Their last hold" not in said
    assert said.count("For your next reply:") == 1 and said.endswith(PAUSED)


def test_a_pause_after_a_hold_says_how_the_hold_went():
    assert "Their last hold: too short." in _paused_state(lastHold="too short").attach(PAUSED)
    assert "Their last hold" not in _paused_state(lastHold="none yet").attach(PAUSED)


def test_only_a_preschoolers_pause_gets_the_cheer():
    cheer = "The child has stopped for a moment."
    assert cheer not in _paused_state(preschool=False).attach(PAUSED)
    assert cheer not in _paused_state().attach("The learner asked for help.")
    assert cheer not in _paused_state(expected="cookie").attach(PAUSED)


def test_each_pause_opens_differently():
    s = _paused_state()
    said = []
    for n in range(3):
        s.merge({"pause": n})
        said.append(s.attach(PAUSED))
    assert '"Keep going!"' in said[0] and '"You can do it!"' in said[1] and '"Let\'s go!"' in said[2]


def test_a_half_done_task_gets_the_rest_and_never_the_whole_task_beside_it():
    said = _paused_state(restOfTask="Now the other one!").attach(PAUSED)
    note = said[said.index("For your next reply:"):]
    assert '"Keep going! Now the other one!"' in note
    assert "Give Bear the cookie" not in note


# Replies the app can frame alone (real screens, 2026-12-23).

def _moment(payload, kind):
    path = Path(__file__).parent / "tutor_live" / "boss_modes.json"
    modes = json.loads(path.read_text(encoding="utf-8"))
    return next(m["packet"] for x in modes if x["payload"] == payload for m in x["moments"] if m["kind"] == kind)


def test_a_task_that_opens_is_said_word_for_word_and_nothing_else_is_sent():
    opening = TextQueueEntry(text="The next task is on screen.", say="Find the letter S.")
    alone = reply_alone([_held_switch(), opening], None, "K")
    assert '"Find the letter S."' in alone["text"] and "liveRuntime" not in alone["text"] + alone["instructions"]
    # An answer and the next task in one breath need the whole conversation.
    assert reply_alone([TextQueueEntry(text="The board checked it: right."), opening], None, "K") is None
    assert reply_alone([TextQueueEntry(text="The child asked why.")], None, "K") is None


def _tap(line):
    return TextQueueEntry(text="The learner tapped a picture.", say=line, tapped=True)


def test_a_tapped_part_is_said_alone_and_only_the_last_tap_counts():
    kept, superseded = _collapse([_tap("Boom. It lifts the arm up high."), _tap("Bucket. It scoops up the dirt.")])
    assert len(kept) == 1 and superseded == 1
    assert '"Bucket. It scoops up the dirt."' in reply_alone([_tap("Bucket. It scoops up the dirt.")], None, "preschool")["text"]
    # Tapped while the tutor was still talking, with the task waiting too: the task is heard last.
    task = TextQueueEntry(text="Activity mounted.", say="Tap the bucket.")
    assert '"Boom. It lifts the arm up high. Tap the bucket."' in reply_alone([task, _tap("Boom. It lifts the arm up high.")], None, "preschool")["text"]
    # An answer to talk about still needs its own reply.
    assert reply_alone([TextQueueEntry(text="The board checked it: right."), _tap("Boom.")], None, "preschool") is None


def test_a_tap_cuts_off_an_earlier_tap_and_nothing_else():
    floor = FloorGate()
    floor.take()
    assert not floor.let_in([_tap("Boom.")])                 # the task is being said
    floor.tap = True
    assert floor.let_in([_tap("Bucket.")])
    assert not floor.let_in([_tap("Bucket."), TextQueueEntry(text="The board checked it: right.")])
    floor.release()
    floor.take()
    assert not floor.let_in([_tap("Bucket.")])


def test_a_checked_answer_gets_the_facts_and_no_guess_about_the_work():
    said = TextQueueEntry(text='The learner submitted "x". The board checked it: not right.')
    young = reply_alone([said], _moment("time-sequencer.sequence-3", "miss"), "K")["text"]
    assert '"Uh-oh, not yet! Try again! Put the cards in order.' in young and "Eat breakfast, Brush teeth" not in young
    assert "Eat breakfast, Brush teeth" in reply_alone([said], _moment("time-sequencer.sequence-3", "miss"), "4")["text"]
    # The screen has moved on from what this message says: no framed reply.
    assert reply_alone([said], _moment("time-sequencer.sequence-3", "credit"), "K") is None
    said.text = said.text.replace("not right", "right")
    assert "Their try is right" in reply_alone([said], _moment("time-sequencer.sequence-3", "credit"), "K")["text"]


def test_help_on_the_screen_a_solved_example_is_the_tutors_own_turn():
    pulled = TextQueueEntry(text="The learner said they were stuck, so the host pulled model_roll (help). It is on screen now")
    text = reply_alone([pulled], _moment("di-dice-roll.count_pips", "lever"), "K")["text"]
    assert "My turn!" in text and "one dot" in text
    pulled.text = pulled.text.replace("model_roll", "sky_strip")
    text = reply_alone([pulled], _moment("time-sequencer.sequence-3", "lever"), "K")["text"]
    assert "sky strip" in text and "My turn!" not in text
    packet = json.loads(json.dumps(_moment("time-sequencer.sequence-3", "lever")))
    packet["task"]["workspace"]["levers"][0]["say"] = "Look at the little sun on every card!"
    assert '"Look at the little sun' in reply_alone([pulled], packet, "K")["text"]


# ── The child agent's line for a problem (lumina/service/childAgent, 2026-12-26) ──────────

LINE = "Touch each fish and count out loud."


def test_after_a_miss_a_pause_says_the_agents_line_once_and_then_the_task():
    s = _paused_state(afterAMiss=LINE, missed="yes")
    s._state["liveRuntime"]["task"]["itemId"] = "canvas-2"
    first = s.attach(PAUSED)
    assert f'"Keep going! {LINE}"' in first and "Give Bear the cookie" not in first[first.index("For your next reply:"):]
    s.merge({"pause": 1})
    assert 'in its own words: "Give Bear the cookie."' in s.attach(PAUSED)


def test_before_a_miss_the_line_waits():
    said = _paused_state(afterAMiss=LINE).attach(PAUSED)
    said = said[said.index("For your next reply:"):]
    assert LINE not in said and 'in its own words: "Give Bear the cookie."' in said


def test_a_checked_miss_gets_the_line_once_and_a_stuck_child_gets_it_when_there_is_no_help_lever():
    from app.services.tutor_instructions import for_your_next_reply, just_the_facts
    task = {"task": "Feed the tank that has more fish.", "phase": "checked", "demand": {"afterAMiss": LINE}, "evidence": {"attemptNumber": 1},
            "workspace": {"progression": "observer", "lastResponse": {"correct": False, "response": "x"}}}
    assert just_the_facts({"task": task}, "preschool")["text"].endswith(f'"Uh-oh, not yet! Try again! {LINE}"')
    again = {**task, "evidence": {"attemptNumber": 2}}
    assert LINE not in json.dumps(just_the_facts({"task": again}, "preschool"))
    working = {**task, "phase": "working"}
    assert f'say this in your happy voice: "{LINE}"' in for_your_next_reply({"task": working})
    lever = {"task": {**working, "workspace": {**working["workspace"], "levers": [{"id": "h1"}]}}, "choices": [{"action": {"operation": "pull_lever"}}]}
    assert LINE not in for_your_next_reply(lever)
    spoken = {**working, "workspace": {**working["workspace"], "expectedAnswer": "3"}}
    assert f'Say only: "Hmm, not quite! {LINE}"' in for_your_next_reply({"task": spoken})


def test_under_the_lesson_director_pip_only_says_her_lines():
    """Director mode (2026-12-27): the app decides every step; Pip's prompt gives her no lesson to run and no screen to read."""
    from app.services.tutor_instructions import director_voice
    voice = director_voice("K")
    assert "Say the line you are given" in voice
    assert "never judge an answer" in voice and "never describe the screen" in voice
    assert "lesson map" not in voice.lower() and "go_to_activity" not in voice


def test_the_directors_lines_go_one_at_a_time_and_an_answers_line_first():
    """2026-12-28: every line waited half a second for company it did not want, and two together were not said word for word."""
    from app.api.endpoints.lumina_tutor import exact_lines, next_line
    task, praise = TextQueueEntry(text="t", say="Tap the bucket."), TextQueueEntry(text="t", say="Yes! The tracks!", interrupt=True)
    assert exact_lines([task, praise])
    assert not exact_lines([task, TextQueueEntry(text="The board checked it: right.")]) and not exact_lines([_tap("Boom.")]) and not exact_lines([])
    assert next_line([task, praise]) == (praise, [task])
    assert next_line([task, TextQueueEntry(text="t", say="Look!")])[0] is task


def test_a_turn_with_no_words_reaches_the_app_only_when_it_was_a_voice():
    from types import SimpleNamespace as N
    from app.api.endpoints.lumina_tutor import InputTranscriptBoundary
    turn = lambda unheard: N(server_content=N(input_transcription=N(text="", finished=True, unheard=unheard), model_turn=None, output_transcription=None, turn_complete=False, interrupted=False), tool_call=None)
    assert InputTranscriptBoundary().observe(turn(True)) == [{"type": "user_transcription", "content": "", "finished": True, "unheard": True}]
    assert InputTranscriptBoundary().observe(turn(False)) == []
