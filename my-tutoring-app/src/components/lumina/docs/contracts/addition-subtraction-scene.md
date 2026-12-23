# Contract: addition-subtraction-scene

- **Derived:** 2026-07-16 · evidence window: reader-fit 2026-07-13 (STIMULUS/ORIENT) + 2026-07-14 (1b typing/create-story) + Pulse walk 2026-07-16 (item 11), eval-reports 2026-03/06, topic-fidelity 2026-06-27, tutor-reports 2026-07-13, oracle registry, support-tier + structural-difficulty campaigns
- **Component:** `src/components/lumina/primitives/visual-primitives/math/AdditionSubtractionScene.tsx` · **Boss:** `additionSubtractionScene.card.ts` + `additionSubtractionScene.boss.ts` (spoken preset; levers `additionSubtractionSceneLevers.ts`) · **Generator:** `src/components/lumina/service/math/generate-addition-subtraction-scene.ts` · **Catalog:** `service/manifest/catalog/math.ts:2850`
- **Status:** ACTIVE (static derivation — no live census this run; refresh with `--census K` when the dev server is up)

## Consumers (blast radius)

| Consumer (skill/band/topic family) | Channel | Evidence | Last seen |
|---|---|---|---|
| K PRE band — `act_out` ("add/subtract within 5", "count to tell number of objects up to 5") | reader-fit + live `--lesson` | `qa/reader-fit/addition-subtraction-scene-PRE-2026-07-13.md` + `-1b-2026-07-14.md`; Pulse 2026-07-16 | 2026-07-16 |
| K PRE band — `solve_story`, `create_story` (same K math census) | reader-fit 1b | `-PRE-1b-2026-07-14.md` | 2026-07-14 |
| Grade-1 (EMERGING+) — all four modes; count-the-scene + keyboard + equation tiles | catalog `constraints` + code (`gradeBand==='1'`) | component non-K branches | ongoing |
| Scope axis (`config.maxNumber` → objective number window → band default) — R8 | generator `effectiveMaxNumber` | `scripts/probe-objective-window-caps.mjs`; oracle `parseScopeCeiling` | 2026-09-08 |
| Support-tier axis (config.difficulty easy/medium/hard) — AXIS 1 scaffolding + AXIS 2 problem shape | support-tier + structural-difficulty campaigns | generator `resolveSupportStructure` / `resolveProblemShape` / `constrainStructuralEnums` | 2026-07 |
| Oracle (content-contract QA — arithmetic + scope + clustering) | oracle registry | `service/qa/oracles/addition-subtraction-scene.ts` | 2026-07 |
| Evaluation / IRT (per-type accuracy metrics) | `usePrimitiveEvaluation` | `AdditionSubtractionSceneMetrics` | ongoing |

## Requirements

### R1 — story text (the STIMULUS) is READ ALOUD by the tutor; on-screen text never gates · OBSERVED
- **Property:** On each challenge start (`[PRIMITIVE SWITCH]`/`[ACTIVITY_START]`/`[NEXT_ITEM]`) the tutor reads `{{storyText}}` word-for-word, then states `{{instruction}}` — as the durable catalog `aiDirectives` beat that overrides the lesson one-sentence cap. The K–1 child is a non-reader; the on-screen story is decorative to them.
- **Demanded by:** all K PRE modes (live K failure 2026-07-13).
- **Evidence:** catalog `math.ts:2875` aiDirective; `addition-subtraction-scene-PRE-2026-07-13.md`; live `--lesson` 3/3 `qa/tutor-reports/addition-subtraction-scene-live-lesson-2026-07-13.md`.
- **Probe:** `/tutor-test --probe` — `{{storyText}}`+`{{instruction}}` resolve `by component`; live `--lesson` `stimulus-not-read` oracle silent.

### R2 — `{{instruction}}` resolves from the COMPONENT bag (not generator-only) · OBSERVED
- **Property:** `aiPrimitiveData.instruction` forwards `currentChallenge.instruction` so the R1 directive interpolates a real string, never `(not set)`.
- **Demanded by:** R1 (the directive names `{{instruction}}`).
- **Evidence:** `-PRE-2026-07-13.md` `{{instruction}}`→`(not set)` bug fixed; component `aiPrimitiveData` line ~344.
- **Probe:** `/tutor-test --probe` var table shows `instruction` = `component`.

### R3 — no keyboard / no typing at K; answers are tap-native · OBSERVED (item 1b) — FORKED BY MODE (item 11)
- **Property:** At `gradeBand==='K'` no numeric keyboard input is offered.
  - **`solve_story` @ K:** answer via the tappable `NumberTileRow` (0…maxNumber), tap=choose, no Check button. *(1b — PRESERVED.)*
  - **`act_out` @ K:** DIRECT MANIPULATION — the scene is seeded with the story's `startCount` objects; the child TAPS to add objects (addition) or taps objects to send them away (subtraction); the challenge auto-judges the instant the enacted scene count equals `resultCount`. No number entry — **the scene count IS the answer** (item 11, 2026-07-16). *(FORK of 1b's act-out tap-a-number: the number was a proxy for an enactment the primitive promised but didn't provide.)*
  - **`create_story` @ K:** BUILD-the-story production task — add/remove objects to match the given equation, judged by construction, no Check. *(1b — PRESERVED.)*
  - **`act_out` @ Grade 1 — FORKED BY OPERATION (item 12, 2026-08-06):** the ANSWER stays the typed numeral + Check at both operations (this requirement is intact). The SCENE forks: **subtraction** is direct manipulation (seeded at `startCount`; taps send objects away, capped at `changeCount`; then the child counts the survivors and types the count — no auto-judge), **addition** keeps count-the-scene (start+change painted, `groupedReveal` shows the join). A static scene can show a join but not a departure, so subtraction had to be enacted at every band.
  - Grade 1 keeps keyboard input (act_out/solve_story), equation tiles (build_equation), and the scene+object picker (create_story).
- **Demanded by:** K PRE (reader-fit rule 6 no-typing + rule 8 instrument-over-quiz; direct-manipulation-first ruling).
- **Evidence:** `-PRE-1b-2026-07-14.md`; Pulse 2026-07-16 (act-out proxy-number finding); `AdditionSubtractionScene.reader-fit.test.tsx`.
- **Probe:** jsdom — at K no `input[type=number]`; act_out subtraction removes `changeCount` objects → complete; act_out addition adds `changeCount` → complete; solve_story number-tile tap completes.

### R4 — feedback lands on the object / by sound, not gated on reading · OBSERVED
- **Property:** Correct/complete is signalled by `SoundManager.playCorrect()` + a spoken tutor celebration; at K the enacted scene reaching `resultCount` IS the confirmation. No text card gates progress for a non-reader.
- **Demanded by:** K PRE (rule 5).
- **Evidence:** component `completeBuildStory` / `handleCheck*` sendText beats + SoundManager.
- **Probe:** jsdom completion path fires without reading a text card.

### R5 — arithmetic + equation are code-owned and self-consistent; answer derived from counts · OBSERVED
- **Property:** The generator recomputes `resultCount = startCount ± changeCount`, swaps operands so subtraction never goes negative, and rebuilds the `equation` string from the operands. The component judges act_out/create_story completion on the enacted count vs `resultCount`, solve_story on the `unknownPosition` slot, build_equation on the assembled tiles — never on a trusted stored key.
- **Demanded by:** oracle (answer-key-desync / scope), all consumers.
- **Evidence:** generator per-challenge validation (`gemini-…ts:659`); `service/qa/oracles/addition-subtraction-scene.ts` independence rule.
- **Probe:** `/oracle-test addition-subtraction-scene` — answer-key-desync + scope 0.

### R6 — config.difficulty drives AXIS 1 (scaffolding) + AXIS 2 (problem shape), NOT magnitude · OBSERVED
- **Property:** For a pinned mode + tier, `difficulty` withdraws on-screen aids and hardens the problem SHAPE within the same number band:
  - `act_out` → AXIS 1 only: `showCountBadges` (ordinal-on-tap) + `groupedReveal` (change group animates separately). **These aids serve the Grade-1 count-the-scene model; at K, act_out is direct manipulation and the count-badge aid is moot (superseded by R3's enactment) — see Conflicts.** At Grade-1 **subtraction** (item 12) both aids keep a consumer: `showCountBadges` moves to the post-enactment taps (count the survivors — the group the answer is actually about), and `groupedReveal` was already inert for subtraction (every object is in the start group).
  - `build_equation` → AXIS 1 `allowedTiles` (exact→+distractors→full) + AXIS 2 `storyType` enum (join/separate→part-whole→compare).
  - `solve_story` → AXIS 2 `unknownPosition` enum (result→change→start).
  - `create_story` → no tier (open-ended).
  Magnitude stays inside `maxNumber` (K 5, G1 10) at every tier.
  - **Item space, other modes (2026-10-13):** `act_out` and `build_equation` with a tier take result-unknown, one-step items from the space at the tier's band; act_out keeps its scaffolding tier, build_equation keeps its story-situation ladder (part-whole takes additions, compare subtractions) and its tile palette. `create_story` has no tier; it takes varied equations from the whole space. When the lesson's scope cannot fill every tier's band (within 10 nothing is "hard"), every tier takes its third of what the scope holds, ranked by beta (`tierPick`), so easy < medium < hard still holds.
  - **Item space (2026-10-13, `/add-item-space`):** `solve_story` with a tier and an objective the resolver fits to a strand takes every story's counts and hidden slot from the item space (`addSubSceneItemSpace.ts`) at the tier's beta band, so the space, not the result→change→start ladder, sets the shape at every tier (medium can hold a start-unknown addition; hard can hold a crossing-ten result). Tellable items only: one step, every count within `maxNumber`. The LLM writes the stories; one that drops a given count, adds a number, states the hidden one or asks a question is replaced by the code template. Each challenge carries `itemSpace` {space, structure, beta} for calibration, never rendered or sent to the tutor. No tier, other modes, or no fitting strand → the paths above, unchanged.
- **Demanded by:** support-tier + structural-difficulty axes.
- **Evidence:** generator `resolveSupportStructure`/`resolveProblemShape`/`constrainStructuralEnums`; memory `structural-difficulty-story-primitives`.
- **Probe:** generator draws per tier — magnitude band constant; `allowedTiles`/`storyType`/`unknownPosition` flip per tier.

### R7 — instanceId eval-id stamping + mastery-over-demo · OBSERVED
- **Property:** ≥3 challenges/session; evaluation submits via `useChallengeProgress` on completion with per-type accuracy metrics (`equationBuildingAccuracy`, `storySolvingAccuracy`, …).
- **Demanded by:** oracle (schema ≥3), IRT, K-stage advance gate ([[kstage-instanceId-advance-gate]]).
- **Evidence:** oracle schema check; `advanceToNextChallenge` submit path.
- **Probe:** `/oracle-test` schema 0; jsdom completion reaches Next/submit.

### R8 — `maxNumber` is the scope CEILING (grade band sets it by default, the objective may raise it); instruction/story name no answer beyond the story's own operands · OBSERVED — SCOPE AXIS AMENDED 2026-09-08
- **Property:** Counts stay within `maxNumber`, and `maxNumber` resolves on ONE config axis: explicit `config.maxNumber` → the objective's own number scope (micro-LLM over topic + intent) → the grade band default (K 5, G1 10). **The band is the DEFAULT, not the authority:** a K objective that says "making 10" gets `maxNumber` 10, because a cap below what the objective asks for silently teaches a different lesson. The ceiling that remains is `SPOKEN_ANSWER_MAX` (20) — the benched `number_word_to_20` response class — floored at 3 so a scope has real arithmetic under it. Above a ceiling of 10 the ten frame is withdrawn (`showTenFrame` false): it has ten cells, so it cannot mirror the on-screen count, and a wrong mirror is worse than none. Spoken/displayed instruction never states `resultCount`. Story operands (start/change) ARE public by design ("2 frogs hop away") — cueing them is not a leak; stating the result to-be-discovered is. **The ten-frame aid mirrors the count ON SCREEN (`totalVisible`), never the stored `resultCount`** — on an enacted scene (K act_out, K create_story, G1 act_out subtraction) `resultCount` is the target the child is meant to reach, so filling the frame with it handed the answer over (item 12).
- **Demanded by:** oracle (scope), grade-fidelity, pedagogy rule #1, [[trust-intent-over-hardcoded-caps]].
- **Evidence:** the SHARED `service/objectiveNumberWindow.ts` resolver (extracted 2026-09-09 when strategy-picker was found carrying the identical K=5 policy) + this generator's `effectiveMaxNumber` axis and the per-challenge clamps that run off it; oracle scope + deliberately-not-answer-leak note. The oracle already derived its ceiling from the TOPIC (`parseScopeCeiling(ctx.topic)`), so it was already asserting the amended property — the generator was the side that disagreed.
- **Probe:** `/oracle-test` scope 0; K act_out spoken cue names `changeCount` (story-public), never `resultCount`; `scripts/probe-objective-window-caps.mjs` — K "making 10" reaches 10, K "within 5" still stops at 5.

### R9 — in-item levers never state what the learner must produce · BUILT 2026-10-09
- **Property:** `story_groups` (help, every mode) moves the start group into a dashed pen, joiners to its right, departures as faded outlines; never offered on a solve-story asking for the change or the start (the set-apart group IS the answer). `sentence_frame` (help, build_equation) draws five empty boxes the learner's own tiles fill. `smaller_story` (simplify) is an ungraded `<item>~simpler` story of the same mode, band and operation with one joining or going away, never the item's numbers, its hidden answer or another item's story; the full item comes back blank. A pull is recorded on the next attempt; levers draw on the session item only.
- **Evidence / probe:** `additionSubtractionSceneLevers.test.ts` (leak rules, builder over every in-band story), `AdditionSubtractionScene.levers.workspace.test.tsx`.

## Conflicts

_None open._ The item-11 `act_out` K rebuild is a **fork by band + mode**, assessed COMPATIBLE — see changelog. R6's `act_out` count-badge/grouped-reveal aids still apply to **Grade 1** act_out (unchanged count-the-scene model); at K those aids are superseded by the R3 enactment, and no consumer depends on K act_out count badges (reader-fit already flagged the proxy count as the failure). R3's solve_story tap-a-number and create_story build are untouched.

## Catalog projection

- **description:** "act out stories by counting objects" is now imprecise for K (the mode is manipulate-not-count-then-answer). Softened to "act out stories by adding and taking away objects" 2026-07-16. Otherwise faithful.
- **constraints:** faithful (maxNumber 5 K / 10 G1; four challenge types).
- **evalModes:** `act_out` description "Manipulate objects in scene" was ALREADY the intended contract — the pre-item-11 count-a-number implementation betrayed it; item 11 restores it. No evalMode change.

## Changelog

- 2026-10-13 — **Item space for every mode** (`/add-item-space`, all four modes measured). Before: act_out and build_equation numbers did not move with the tier and repeated across runs (within 10, hard = easy: 3+2, 6−3, 4+4; build_equation compare always 5−3, 6−4, 7−4…); create_story repeated 10+3, 12+4, 15−5 every run. Now each takes the space's items (R6 clause above). Probes `qa/difficulty-demo/2026-10-13/scene-<mode>-probe.txt`. R1, R3, R5, R8, R9 hold; act-out instructions are rebuilt from the item's numbers. Compatible.
- 2026-10-13 — **Item space for `solve_story`** (`/add-item-space`). The 2026-10-13 difficulty demo found the tier moved the unknown slot but not the numbers (easy runs opened with the same four problems; one run in nine crossed ten twice). With a tier, code now picks the six stories from add-sub-20 (R6 item-space clause). R1, R3, R5, R8 (counts within `maxNumber`, hidden value never stated: the gate still runs and the template passes it), R9 hold. Probe `scripts/difficulty-lab/scene-tier-wiring-probe.mjs` (2 runs × 7 cases, `qa/difficulty-demo/2026-10-13/scene-probe.txt`): every story keeps its item, 0 of 60 needed the template, easy = result-unknown within ten, medium = change-unknown and crossing ten, hard = start-unknown crossing ten; no tier and "Count objects" keep the old path. Pins: `addSubSceneItemSpace.test.ts`. Known gap: the scene has no lower bound, so "numbers 11 to 20" still gets some within-ten stories. Compatible.
- 2026-08-14 — **DI JUDGED-LOOP PORT** (`/add-di-loop`, qa/di/BACKLOG.md item 18 P2). Assessed
  **COMPATIBLE / fork-by-modality**; no requirement is reversed and one is strengthened.
  - **R1 RE-BASED, stronger.** Reading the story aloud was a catalog `aiDirective` the tutor
    could drop; it is now INSIDE the quoted line of every cue the pack emits, including every
    correction, so it is the only thing the tutor is given to say. The directive survives as a
    defence against summarising rather than as a command to act first.
  - **R2 RETIRED WITH ITS MECHANISM.** `{{instruction}}`/`{{storyText}}` no longer exist in the
    tutoring block — `contextKeys` is the family standard `['challengeType', 'stimulus']` and
    the ask is code-owned. The requirement existed so the directive could interpolate a real
    string; there is no interpolation left to fail. `checkDiCatalogEntry` now pins what R2 used
    to probe by hand.
  - **R3 HELD AND EXTENDED — read carefully, because one clause LOOKS reversed.** "No keyboard
    at K" becomes no keyboard at ANY band. K `act_out` (direct manipulation, item 11) and K
    `create_story` (build the story) are UNTOUCHED. **`solve_story` @K's `NumberTileRow` is
    DELETED** — that is a fork onto what R3 protected (no typing at K), not a reversal of it: a
    numeral menu is recognition, floors a guess at 1-in-6, and the letter-spotter ruling
    (2026-08-13) struck exactly this shape. The answer there is now unaided speech, which is
    also not typing. G1 `create_story`'s scene+object picker is deleted because it accepted ANY
    selection as correct — it could not produce a wrong answer, so a judged loop has nothing to
    do with it; G1 now does K's construction.
  - **R4 HELD, stronger.** The tutor's spoken verdict IS the feedback; the text feedback card is
    gone.
  - **R5 HELD** on both sides of the wire — and the pack re-checks the triple, because a judged
    ask STATES the arithmetic aloud and an inconsistent one would be spoken as fact.
  - **R6 HELD.** `showCountBadges` / `groupedReveal` (AXIS 1) and `allowedTiles` / `storyType` /
    `unknownPosition` (AXIS 2) all survive as render and problem-shape levers. `groupedReveal`
    additionally now waits on the tutor's voice rather than a wall clock.
  - **R7 HELD** — the runner's summary feeds the same per-type metrics.
  - **R8 HELD AND EXTENDED TO PIXELS.** New build gate on both sides of the wire: a story that
    STATES the value under `unknownPosition` is DROPPED (a publicly stated operand is not a
    leak). The ten-frame aid now mirrors what is ACTUALLY VISIBLE, so it cannot fill to the
    total while the change group is still waiting on her voice.
  - **What CLOSES a hands turn changed, and it is the pedagogic gain.** K `act_out` and
    `create_story` used to auto-judge the instant the enacted count MATCHED — a Check button
    that presses itself, so the child could not produce a wrong answer and the tutor could not
    teach. They now close on STILLNESS (`build_equation` also on a finished sentence shape),
    neither of which is correctness-gated. This is a strict addition to R3, not a reversal.
  - Verified: `typecheck:lumina` 0 · full `tsc` 803 = exact baseline, 0 in touched files ·
    census greps 0 · own suites 79 (55 di-script + 24 stage) · full vitest 3120 · 6-run live
    pipeline probe, both bands, **40/40 items kept, zero drops**.
- 2026-09-08 — **P1 cap below the objective** (`/eval-fix`). `maxNumber` came from the grade band
  alone and the prompt said so in three places, so a K "making 10" lesson got a scene that
  could not reach 10 — the cap rewrote the objective into a different one. Assessed
  **COMPATIBLE / fork-by-config-axis**: the resolved scope feeds the SAME `maxNumber` axis
  `config.maxNumber` already drove, and the resolver returns null for general practice or a
  scope equal to the band default, so every lesson that names no scope of its own is
  byte-identical to before. **R8 AMENDED** (band = default, not ceiling; `SPOKEN_ANSWER_MAX`
  is the ceiling that remains). **R5/R6/R7 HELD** — the arithmetic, both difficulty axes and
  the ≥3-challenge floor all read `maxNumber` rather than a band constant, so they follow the
  axis without change; R6's "magnitude stays inside `maxNumber`" is unchanged, since magnitude
  still never moves with `difficulty`. One render consequence: above a ceiling of 10 the ten
  frame is withdrawn, which is R8's own "mirror what is visible" rule applied to a frame that
  has no cells left to mirror with. Verified: own suites 182 · live probe, both generators,
  window + no-window control.
- 2026-07-16 — derived (initial). 8 requirements, 0 open conflicts.
- 2026-07-16 — item 11 (K `act_out` → direct manipulation). Assessed **COMPATIBLE / fork-by-band+mode**: replaces 1b's K act_out `NumberTileRow` (a proxy number) with seed-startCount + tap-add/remove + auto-judge-on-count. Preserves R3 solve_story tiles + create_story build (band+mode scoped), R1/R2 read-aloud (instruction rewritten tap-accurate, still voiced), R5 code-owned arithmetic (no schema change — `startCount`/`changeCount`/`resultCount` already model the scene), R6 Grade-1 act_out aids. No new data fields required.
- 2026-07-16 — runtime fix (browser-reported): scene objects were unclickable — SVG `<g onClick>` with a `pointer-events:none` `<text>` and no hit area. Added a transparent hit-target `<circle pointerEvents:all>` per object. Real-browser proof (playwright-core + Chrome): old variant 0 hits, fixed 2 hits. jsdom is blind to this class (see memory [[svg-g-unclickable-jsdom-blind]]).
- 2026-08-06 — item 12 (Grade-1 `act_out` wires crossed, browser-reported). The mode promised manipulation at every band (evalMode "Manipulate objects in scene"; the LLM-authored instruction read "Tap 2 frogs to send them away") while Grade 1 implemented counting: the scene painted `startCount` frogs that never left and each tap stamped an ordinal badge, so the aid rehearsed 1…6 when the answer was 4. Assessed **COMPATIBLE / fork-by-operation**: (a) G1 subtraction becomes an enacted scene — seeded at `startCount`, tap removes, capped at `changeCount`, then taps fall through to the count aid on the survivors; (b) the G1 answer channel is UNCHANGED (typed numeral + Check — no auto-judge, R3 intact); (c) G1 addition untouched (count-the-scene + `groupedReveal`, R6 intact); (d) the act-out instruction is now code-owned at every band (K strings byte-identical), so it can never again name an action the band doesn't implement; (e) the ten frame mirrors the on-screen count, closing an answer leak that also affected K. Verified: 12/12 jsdom (7 K regression + 5 new G1) + a 10-check real-Chrome run (taps remove: 6→5→4, cap holds at 4, badge on the 3rd tap, ten frame 4, typed 4 completes, addition still 7-and-non-removing).
- 2026-07-16 — follow-on (user-requested): `solve_story` @ K `unknownPosition==='result'` gains a **tap-to-count aid** (ordinal badge in tap order + highlight; `tappedObjects` is now an ordered array). Answer surface stays the number tiles (R3 count-and-report identity intact). Not enabled for change/start unknowns (scene count ≠ answer). Additive AXIS-1 scaffold; no conflict with R6.
- 2026-09-27 — a wrong picture or number sentence names its miss (`addSubMiss` in `additionSubtractionSceneWorkspace.ts`, handoff 20 A3) on act_out (K), create_story and build_equation. Compatible: no requirement changed, no verdict changed (the miss reads the same count and tiles the check compares; build_equation's four faults are `equationFaultOf`'s). Occasion: `/add-support-tiers` handoff 20.
- 2026-09-27 — handoff 19 (shared runtime, `/add-live-tutor-tools`): the workspace reads the eval mode from the wrapper's lesson pin, not a mode rebuilt in this primitive (slice 1), and publishes the scene after every render, so the scene setter drops its publish call and default fields (slice 3). Wiring only: no content, check, miss, verdict or tutor input changed; the sweep over saved payloads (J1-J8) and this primitive's tests pass. Compatible: no requirement changed.
- 2026-10-09 — `/add-support-tiers` (class sweep): R9 added. Compatible: no check, miss, verdict or tier changed. One render fix rides along: an enacted scene now lays out a place for every object up to `maxNumber` (scattered positions are drawn in order, so existing ones do not move); before, an object brought in past the story's count had no position and was counted but not drawn.
- 2026-10-20 — moved onto a boss (wave 3). `additionSubtractionScene.card.ts` + `additionSubtractionScene.boss.ts` (spoken preset) describe the wiring: solve_story and Grade 1 act_out are judged against `additionSubtractionKey` (the scripted pack's accept and echo clauses); K act_out, create_story and build_equation have no key and the activity checks them (R3 unchanged). `adapters/additionSubtractionSceneLive.ts`, the catalog `tutoring` block and hand-written `teachingWorkspace`, the `DI_PORTS` row and the hand Pip pose (`pip/additionSubtractionScenePipPose.ts`) are deleted; Hear the story again goes through the runner's `requestHear`. `additionSubtractionSceneScript.ts` keeps its cue builders for `__tests__/AdditionSubtractionScene.di-script.test.ts` and re-exports the new `additionSubtractionSceneDomain.ts`. R9: one lever set (`ADD_SUB_LEVERS`), same ids, answers, leak rules, offers and carriers. Changed on purpose: a spoken item's `expectedAnswer` is the key sentence, not "five (5). ..."; the scene drops its `constraints` sentence (the card's moves say it).
