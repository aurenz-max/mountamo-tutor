# Pulse canvas offers on real picks (2026-11-29)

Checks commit b6fd85ae (Pulse items are offered matched canvases and studio plans) on a real session's items, without login.

**Method.** `PulseEngine.assemble_session` for student 1004 (the pilot student), built as `tests/pulse_agent/run_scenarios.py` builds it on the real Firestore, with `save_pulse_session` stubbed so no session doc was written: 5 items each for LANGUAGE_ARTS, SCIENCE, MATHEMATICS, SOCIAL_STUDIES. Each subject's items were POSTed to `/api/lumina/pulse-stream` with the renderer's payload (`gradeLevel: kindergarten`, `studentId: 1004`). A separate call to `practiceCandidates` listed what the matcher offers for the same items.

**Pool.** 220 canvases for 1004 (32 pilot).

| Subject | Served on a canvas | Offered by the matcher (separate call) |
|---|---|---|
| Language arts | rhyme-house (pilot) for "produce a rhyming word" | rhyme-house only |
| Science | none | none |
| Math | none (length-lab, measure-lab, coin-counter natives) | none |
| Social studies | town-errands for "common buildings and their purposes" | town-errands, pen-pal-day, care-for-it, safe-walk (pilot) |

2 of 20 items were served on canvases, both with the canvas the matcher offered. In the stream runs, social studies items 001 and 003 became text problems: either the manifest declined the offer or that run's matcher call did not offer them (the matcher is a model call and varies between runs).

**Reading.** The wiring works end to end on real picks: backend selection → matcher → manifest pick → `agent-canvas` with `canvasId` (+ pilot vote) → content built. How many Pulse items get a canvas is set by coverage: most real picks (letter groups, onset-rime, phoneme substitution, plant parts, push/pull/roll/slide, coins, digit word names) have no canvas built for that skill, and the matcher correctly declines near misses (push-to-park teaches "a bigger push goes further", not naming push/pull/roll/slide).

**Not covered.** The canvas rendering inside `PulseActivityRenderer` in a browser, and the result POST after Check.

**Spend.** $0.33 Gemini for the four pulse-stream runs plus the matcher call (app source; not counted against the agent cap).
