# Contract: counting-board

- **Derived:** 2026-07-20 · evidence window: eval report 2026-03-15 (+ CB-1/CB-2 notes 2026-07-03), topic-fidelity 2026-06-27, counting-board oracle, reader-fit direct-manipulation census 2026-07-16, catalog/generator/component source
- **Component:** `src/components/lumina/primitives/visual-primitives/math/CountingBoard.tsx` · **Generator:** `src/components/lumina/service/math/generate-counting-board.ts` · **Catalog:** `src/components/lumina/service/manifest/catalog/math.ts` (`id: 'counting-board'`, ~:2030)
- **Status:** ACTIVE (static derivation; no live census — the 2026-07-16 sibling census is declared complete and this run serves the item-13 display fix)

## Consumers (blast radius)

| Consumer (skill/band/topic family) | Channel | Evidence | Last seen |
|---|---|---|---|
| Pre-K — `subitize_perceptual` (flash 1–3, hand-image answer, no numerals) | catalog + generator + component | catalog evalMode β0.5; generator perceptual clamp `:556`; component hand picker `:1096` | ongoing |
| K PRE — `count_all` (tap each object, answer = counted set) | catalog + oracle + topic-fidelity | catalog `count` evalMode; oracle `checkCountChallenge` note; `qa/topic-fidelity/counting-board-2026-06-27.md` | 2026-06-27 |
| K PRE — `subitize` (recognize a quantity, say the number) | catalog + generator + component + reader-fit | catalog `subitize` evalMode β2.0; generator `subitize` `:68`; reader-fit BACKLOG item 13 | 2026-07-20 |
| Grade 1 — `count_on` (start from a known group, count on to total) | catalog + generator + oracle | catalog `count_on` β2.5; generator "Grade 1 only" `:90`; oracle startFrom range check | ongoing |
| Grade 1 — `group_count` (count by 2s/5s/10s) | catalog + generator | catalog `group` β2.0; generator group docs | ongoing |
| Grade 1 — `compare` (which group has more; answer = larger group) | catalog + generator + oracle | catalog `compare` β2.5; oracle compare independence rule; generator `:104` | ongoing |
| IRT/mastery + content-contract QA across all modes | eval-test + oracle + evaluation hooks | `qa/eval-reports/counting-board-2026-03-15.md`; counting-board oracle; `useChallengeProgress`/`usePrimitiveEvaluation` | ongoing |
| Topic/intent scope (counts ≤ objective bound, grade = ceiling) | topic-fidelity + oracle | `qa/topic-fidelity/counting-board-2026-06-27.md`; oracle `scope` check | 2026-06-27 |

## Requirements

### R1 — generated challenge type follows the selected eval mode · OBSERVED
- **Property:** each eval mode emits exactly its challenge type (`count` → `count_all`; `subitize` → `subitize`; `subitize_perceptual` → `subitize_perceptual`; `count_on`/`group`/`compare` likewise); ≥3 challenges per session (mastery-over-demo).
- **Demanded by:** manifest routing, IRT task identity, eval-test, oracle `schema`.
- **Evidence:** catalog `evalModes`; generator `validChallengeTypes` `:501`; oracle `KNOWN_TYPES` + `<3` check.
- **Probe:** all six modes PASS in `qa/eval-reports/counting-board-2026-03-15.md`; oracle `schema` fires on a missing/foreign type.

### R2 — the board renders exactly `count` objects and the answer is `count` (compare and the counting-out family excepted) · OBSERVED
- **Property:** `positions = generatePositions(challenge.count, …)` renders exactly `count` tappable objects; for every mode outside the exception list `targetAnswer === count`; for `compare`, `count` is both groups' total, `targetAnswer`/`groupSize` is the strictly-larger group, and `compareGroups` holds the two drawn sizes in board order, with the larger group on either side (half each way per session; never always first, CNB-2). The 2026-09-08 counting-out family (R9) adds four more exceptions, each with its own answer identity — the exception list is how a new task identity enters this primitive, never an in-place change to what `count` means for the modes above. The manipulative **is** the answer made visible (answer-leak is deliberately NOT checked).
- **Demanded by:** answer-key consistency, oracle `answer-key-desync`, cardinality pedagogy.
- **Evidence:** component `positions` memo `:382`, `checkCountChallenge` `:515`; generator `targetAnswer = count` `:456`; oracle `answer-key-desync`.
- **Probe:** oracle re-derives displayed count and asserts it equals `targetAnswer` (compare → `groupSize`); a `count 8 / target 7` board must fire. Compare: `compareGroups` must sum to `count` with its larger group = `groupSize`, and >70% of larger groups on one side fires `answer-leak`; `CountingBoard.capture.test.tsx` checks the drawn order on the mounted board.

### R3 — count_all / count_on / group_count are concrete tap-to-count construction · OBSERVED
- **Property:** the child taps each rendered object exactly once (`handleObjectTap`); the produced answer is `countedObjects.size`, judged against `targetAnswer`; double-counting is blocked and coached, one-to-one correspondence is scored. `count_on` pre-counts `startFrom` objects and the child counts on to the total.
- **Demanded by:** K/Grade-1 number sense, `count_all`/`count_on`/`group_count` eval modes, one-to-one metrics.
- **Evidence:** component `handleObjectTap` `:476`, `checkCountChallenge` `:515`, count-on pre-count `:817`; oracle mode notes.
- **Probe:** count_all eval-test PASS; tapping every object reaches Next; double-tap surfaces the "already counted" coaching without advancing.

### R4 — subitize @ K is flash-then-hide recognition, not tap-counting · REQUIRED
- **Property:** at `gradeBand==='K'`, a `subitize` challenge briefly flashes the objects and then **hides** them before the spoken answer is accepted; the hidden objects cannot be tapped/counted, and the child may re-flash. The answer is the number said aloud, judged against `targetAnswer` (task identity unchanged — this is a DISPLAY fork, not a manipulation swap; enacted tap-counting would be the sibling `count_all` skill). A `subitize` challenge at reader grades (Grade 1) keeps objects visible.
- **Demanded by:** reader-fit BACKLOG item 13; `subitize` task identity (instant perceptual recognition); direct-manipulation census 2026-07-16 (objects were fully visible + tap-countable, defeating the skill). Mirrors ten-frame R4.
- **Evidence:** reader-fit census note (`CountingBoard.tsx:1120–1144`, judged `:547`); ten-frame `startSubitizeFlash` precedent; `qa/HANDOFF-direct-manipulation-fixes-2026-07-16.md` Task 2.
- **Probe:** jsdom (fake timers) — at K the objects are absent before the answer phase, appear only during the flash window, then hide as the "How many … do you see?" stepper enables; taps during K subitize never change any counted state; `count_all` @ K keeps objects visible + tappable; Grade-1 subitize is unchanged.

### R5 — subitize_perceptual (Pre-K) is a no-numeral hand-image answer over 1–3 objects · OBSERVED
- **Property:** count is clamped to [1,3]; the answer is a tap on one of three finger-count hand images ({1,2,3}, shuffled, correct never in a fixed slot); no feedback/instruction string contains a numeral; a correct answer > 3 is structurally unreachable.
- **Demanded by:** Pre-K perceptual subitizing, oracle reachability check, no-numeral rule.
- **Evidence:** generator perceptual clamp `:556`; component `handleHandPick` `:725`, `handOptions` `:391`, numeral-free feedback `:585`; oracle `PERCEPTUAL_MAX`.
- **Probe:** oracle fires when a perceptual board shows >3 objects; feedback strings assert no digit.

### R6 — magnitudes honor the objective scope ceiling (grade = ceiling, tighter topic wins) · OBSERVED
- **Property:** every displayed count and `targetAnswer` is ≤ the objective bound named by topic/intent, clamped to the grade band otherwise (K→20, Grade 1→30); the bound number never leaks into instruction/hint/narration.
- **Demanded by:** topic fidelity, oracle `scope`.
- **Evidence:** `qa/topic-fidelity/counting-board-2026-06-27.md` (Tier-1 `## TOPIC SCOPE`); generator clamps `:549`; oracle `scope`.
- **Probe:** "Counting to 5" yields all counts ≤ 5 across draws; "to 10"/"to 20" track; oracle `scope` fires on an over-ceiling magnitude.

### R7 — support/scaffold structure is code-owned, never leaking the answer · OBSERVED
- **Property:** in the untiered path `showLastNumber`/`highlightOnTap` are pinned true (per-object counter aid), while `showRunningCount` (the "N / total" tally that exposes the target) is left as-generated and hidden during subitize phases; tiered withdrawal at `hard` removes aids without changing magnitude.
- **Demanded by:** CB-2 fix, support-tier axis, pedagogy rule #1.
- **Evidence:** eval report CB-2 note 2026-07-03; component running-count gate `:1087`; generator untiered pin.
- **Probe:** count/subitize/group eval-tests return `showLastNumber: true`; running-count panel absent in any subitize phase.

### R8 — evaluation records one result per challenge and submits once · OBSERVED
- **Property:** a challenge records a single correct result before advancing; all-complete auto-submits once with per-mode `CountingBoardMetrics`, whose `evalMode` is the CATALOG mode (`evalModeForKind`: `count_all` → `count`, `group_count` → `group`, CNB-3) (counting accuracy w/ retry penalty, one-to-one, subitize accuracy/speed, count-on/grouping flags). Subitize timing stays isolated to subitize challenges.
- **Demanded by:** mastery, IRT, K-stage lifecycle.
- **Evidence:** component `recordResult`, `advanceToNextChallenge` `:741`, auto-submit guard `:864`, `CountingBoardMetrics` build `:775`.
- **Probe:** behavioral completion reaches Next then a single evaluation submission with no duplicate.

### R9 — the K counting-out family has four answer identities of its own · OBSERVED
- **Property:** four modes break `targetAnswer === count` deliberately, and each closes its own way:
  `give_me_n` (`count` = the pile, `targetAnswer` = the number ASKED FOR, and the pile must be strictly larger);
  `recount_moved` (`targetAnswer === count`, but the board rearranges after the last tap, clears the count trace and stops accepting taps);
  `take_away` (`targetAnswer === count − changeBy`); `add_more` (`targetAnswer === count + changeBy`, where `count` is what STARTS on the board and the objective's bound caps the total).
  In `take_away`/`add_more` the ask SPEAKS `changeBy`, so a draw where `changeBy === targetAnswer` is refused — the question would recite its answer. `give_me_n` is a gesture item: the ask states the number and the child hands a set back, so its ask is exempt from the answer-leak rule and its `leakTokens` are empty by contract.
- **Demanded by:** K.CC.B.4b (conservation), K.CC.B.5 (count out a named number), K.OA.A.1 foundations; the five K rows in `qa/curriculum-coverage/math-k` item `counting-extensions`.
- **Evidence:** `countingBoardDomain.ts` (kinds, asks, `publicValuesFor`, build gate); `generate-counting-board.ts` (code-owned `changeBy`/pile/`movedCounts`, scope ceiling read in code); `CountingBoard.tsx` (handover commit, removal, faint extras, the move); `counting-board.ts` oracle (per-mode re-derivation + the `answer-leak` check on `changeBy === targetAnswer`).
- **Probe:** `scripts/probe-counting-board-k-family.mjs` — 15/15 live draws clean across three tiers; `CountingBoard.counting-out.test.tsx` drives the board on the real runner; `countingBoardScript.di-script.test.ts` 64/64.

### R10 — count_on at K covers the started group · OBSERVED
- **Property:** at `gradeBand === 'K'` the first `startFrom` objects are not drawn; a basket covers them, from FIRST PAINT (read from `challenge.startFrom`, never from the runner-populated pre-count). At Grade 1 they stay visible and pre-counted. The covered number is spoken by the tutor's ask and printed nowhere.
- **Demanded by:** the K "combine a hidden group with visible objects" row; count_on's own task identity — a visible started group can simply be counted from one.
- **Evidence:** `CountingBoard.tsx` `isKCountOnHidden` / `coveredCount`; catalog `count_on` description.
- **Probe:** `CountingBoard.counting-out.test.tsx` — K draws 3 of 8 objects plus the basket; Grade 1 draws all 8 and no basket.

### R11 — saved-observation adaptation rewrites one board and keeps every identity above · OBSERVED
- **Property:** with a delivered observation and a validated move, `take_away`/`add_more` rewrite one later board to its neighbour's start with a different change (1–3, never spoken as the answer, add_more total within the lesson bound and the session's largest board), and `count_on` shrinks one later board to `startFrom + 1` with its spoken start unchanged. R2/R6/R9/R10 hold on the rewritten board: the key is recomputed from start and change, the build gate accepts every board, the oracle stays clean. Abstention or no observation leaves the baseline byte-identical. Baseline add_more draws prefer a start unlike the previous board's, so the contrast is not already present by chance.
- **Demanded by:** misconception loop consumer (`qa/misconception/counting-board-2026-09-14.md`).
- **Evidence:** `service/math/countingBoardRemediation.ts`; `generate-counting-board.ts` selector block; catalog `learningObservations`.
- **Probe:** `countingBoardRemediation.test.ts`, `generate-counting-board.adaptation.test.ts` (fails with the selector removed), `scripts/probe-counting-board-applicability.mjs`.

### R12 — the board's object vocabulary is a complete triple, and the enum is its floor · OBSERVED
- **Property:** the six enum types are the FALLBACK, never the ceiling. When the lesson intent names a concrete thing to count, `objects.type` is `'custom'` carrying ALL THREE of `emoji` (exactly one grapheme cluster, no ASCII), `word` (1-2 lowercase words, plural) and `wordSingular`. The three travel together or not at all: the emoji is what the board DRAWS and the two words are what the tutor SAYS on every ask, so a partial triple is refused back to a random enum type rather than shipped as ⬤ / "objects". An enum board never carries the themed fields. The singular ARRIVES with the plural and is never derived — `SINGULAR` in `countingBoardScript.ts` is an exact map over closed enums, and a themed noun is open by construction.
- **Demanded by:** the student-interests path (`qa/HANDOFF-student-interests-themed-lessons-2026-09-16.md` slice 2) — interests reach this generator only as an intent string, and a board that ignores it is the one place the whole personalization chain dies. Pedagogy rule: the manipulative a four-year-old will stay for.
- **Evidence:** generator schema `objects.emoji/word/wordSingular` + the themed-triple validation block; `CountingBoard.tsx` `objects.emoji ?? OBJECT_EMOJI[type]` and `objectSingularFor(objectWord, objects.wordSingular)`; `countingBoardScript.ts` `CountingItem.objectSingular` and the `singular` override on `objectSingularFor`/`countedNoun`.
- **Probe:** `scripts/probe-counting-board-themed-objects.mjs` — 12/12 live draws clean 2026-09-16 (themed → complete triple, tutor says the themed noun and its singular, never "objects"; an unthemed intent still lands on the enum). Full pipeline: `qa/topic-traces/counting-board-student-interests-2026-09-16.json` (interests → persona → manifest intent → 🚛 "dump trucks" / "dump truck").
- **Interaction with R2/R6/R9:** none of them read an object field — counts, answer identities and the scope ceiling are all numeric — so theming is orthogonal by construction, and the probe re-runs the oracle and the pack gates on every themed draw to keep it that way.

### R13 — earlier scripted runtime adapter · SUPERSEDED by R14, 2026-09-19

The following records the 2026-09-17 implementation, not the current live contract.
- **Property:** mounted under `LiveRuntimeContext`, the board advertises exactly `replay`, `scaffold` (each mode's method reminder, plus the misstep aids from `countingScaffoldsFor` whose evidence fits, each with its own `-1` fade) and — where the surface can state the task truthfully — one `request_support` prepared example with `return`. `advance`, `retry` and `point` are never advertised: the judged runner owns progression and correction, and on this board the tap IS the answer gesture. `subitize` and `subitize_perceptual` advertise NOTHING (`canYieldForHelp` false), because the K flash is the runner's stimulus and the Pre-K item is number-free by R5 while every artifact sentence carries numerals. `recount_moved` keeps its re-ask and conservation reminder but is withheld from the detour (`supportArtifacts`), since a hidden board destroys the number it asks the child to hold. `compare` and `give_me_n` are withheld from the detour too — one row of counters cannot state two groups or a handover. Suspension clears BOTH `flashTimeoutRef` and `noteTimerRef` synchronously; without a runtime the board behaves exactly as before.
- **Demanded by:** `/add-live-tutor-tools` adoption (live-activity host, LA-04); `LiveLessonRuntime` policy, which blocks every affordance while the runner owns the turn and `canYieldForHelp()` is false.
- **Evidence:** `useCountingBoardRuntime.ts`; `CountingBoard.tsx` runtime wiring (`useLiveRuntime`, runner `runtime` option, `cancelPresentation`, the `data-runtime-hint` slot); `activityContract.ts` `LIVE_ADAPTERS['counting-board']` (`teachingOwner: 'di-runner'`, `canAdvance: false`).
- **Probe:** `CountingBoard.runtime.test.tsx` — 25 cases, including misstep routing (an aid is not offered before its misstep is made; each appears when its evidence fits) and a sweep asserting no advertised aid states the item's answer — on the real component, runner, runtime, transport and rendering shell: the advertised set, reminder paint/fade with retained assistance history, counted work preserved across example and return, the `subtract`/`make-ten`/`count` artifact sentences, the withheld kinds, stale item/revision/duplicate/unsupported refusals, a committed handover awaiting its verdict, flash quiescence on stop, planned closing-speech settlement, and refusal after unmount.
- **Interaction with R4/R5/R9:** none is relaxed. R4's flash lifecycle keeps its runner gate and gains synchronous cancellation; R5's no-numeral Pre-K item is excluded from every numeric surface this runtime can draw; R9's four answer identities keep their own board behavior, and the two the example renderer cannot state honestly are withheld rather than approximated.

### R14 — live tutor owns teaching over shared workspace state · IMPLEMENTED, 2026-09-19

- **Property:** under `LiveRuntimeContext`, the same board uses `useCountingTutorController` and shared `useTeachingWorkspace` / `TeachingSession`. It publishes scene facts and attempts. Help, parametrized tutor-owned object demonstrations, explicit response checks, retry, and checked-success advance replace scripted corrections and miss-cap progression. Spoken tutor wording has no grading authority. The live adapter opts out of the legacy catalog scaffold.
- **Invariants:** help does not submit an attempt; demonstration never changes learner selection; assistance survives retry; a fresh item has fresh work; partial or old audio cannot become a response; hidden stimuli stay absent from the visible scene; completion waits for the visible receipt and speech settlement.
- **Domain constraints:** flash, hand matching, count-on, compare, removal/addition and conservation mechanics remain in the renderer. These define the task; they do not prescribe teaching language.
- **Re-based 2026-10-19 (boss migration):** the workspace is the ONLY path. `countingBoard.card.ts` + `countingBoard.boss.ts` (spoken preset) describe the wiring: eight spoken modes judged against `countingKey` (a count said aloud that ends on the answer is the answer, each kind's fluent miss as `signatureError`); `subitize_perceptual` (`TAP_ONE`), `give_me_n` and `build_n` checked by the board with no key reaching the tutor. A mount with no tutor shows the shared "needs the tutor" card; the standalone scripted controller, its cues, mic panel and hand Pip are deleted, and Pip comes from the runner (`<PipDock />`, `<PipWorkspace>`). Every runner-era requirement (R3-R5, R8-R10, R15-R16) now holds on the workspace and is probed there (`CountingBoard.workspace.test.tsx`, `CountingBoard.levers.workspace.test.tsx`, `CountingBoard.runtime.test.tsx`).
- **Evidence:** `CountingBoard.runtime.test.tsx`, shared session/workspace tests, and real-model mounted-component handover/counting journeys. See [architecture](../TEACHING_WORKSPACE.md) and [results/limits](../../../../../qa/tutor-reports/counting-board-teaching-2026-09-19.md). All ten kinds have deterministic runtime coverage; only two modes have real-model journey coverage. Browser/microphone acceptance remains open.
- **Student data:** the live sandbox records session-local attempts only. No legacy drill mastery score is synthesized from tutor-assisted work.

### R15 — in-item levers on the gesture items · IMPLEMENTED, 2026-09-28

- **Property:** give_me_n and subitize_perceptual items publish levers (`countingBoardLevers.ts`) with a synchronous `pullLever`. give_me_n: `running_count` ("Counted: k", k = objects taken), `count_tags` (order tags on taken objects), `line_up` (the pile in a single row), `smaller_give` (ungraded practice asking about half as many from the same pile, then the full item). subitize_perceptual: `line_up` (a hand one off), `two_hands` (the hand farthest from the group taken away) and, after a wrong hand, `pair_up` (the group in a row over the fingers of the learner's last wrong hand, joined pair by pair; answers a hand one off on every item, including a single object and a group already in a row). Each lever declares the `countMiss` ids it answers; every catalog miss on both modes is answered (J9).
- **Leak rules (code, `countingBoardLevers.test.ts`):** the running count never shows the ask or "k of N"; tags only the learner's own taken objects; the row keeps the pile's size; the easier ask is never the ask, at least 2 and smaller than the pile; `two_hands` never removes the matching hand and only exists for a group of 1 or 3; `pair_up` exists only after a wrong pick on the item and only draws that wrong hand (`pairedHand`), never the matching one, and its fact describes what is drawn, not which side has a partner left over; no lever text or scene fact carries a digit, and hand-match lever text carries no number word (the tutor repeats it: replay 09-28).
- **Starting positions:** `showRunningCount` and `showLastNumber` start `running_count` and `count_tags` pulled on give_me_n; a starting position is not a pull and is never recorded. On the spoken counting kinds these flags stay as they were and are never levers: the child's tally there ends on the spoken answer (R9).
- **Credit:** a pull is recorded on the item; the next attempt carries it and is assisted, never a first-response success. A removed hand is assisted work on the same item (handoff 21 ruling 3).
- **Evidence:** `countingBoardLevers.test.ts` (50), `CountingBoard.levers.workspace.test.tsx` (4), sweep J1-J9 on the give_me_n, count and subitize_perceptual payloads, replay 3 payloads x 5 clean (`qa/tutor-reports/replay/counting-board-2026-09-28.json`). No real-learner evidence; spoken kinds declare no levers yet.

### R16 — in-item levers on the spoken kinds · IMPLEMENTED 2026-09-29
- **Property:** the spoken kinds publish levers from `countingBoardSpokenLevers.ts`. Help: `line_up` (count, count_on, take_away, add_more; not on a board already in a row), `five_groups` (subitize: rows of five; at K the pull also shows the hidden set again for one flash), `tag_one_group` (group, on a board that draws its groups: the first group numbered one to its size), `rows_apart` (compare: each group in its own row, left edges lined up). Simplify (an ungraded easier board of the same kind, through the family's own item gate): `smaller_set` (count), `change_of_one` (take_away, add_more), `small_count_on` (count_on), `fewer_groups` (group). recount_moved (2026-10-08): `line_up` (the count BEFORE the move; pulled after the move, the same set comes back uncounted in a row and the last tap moves it again, scattered) and `smaller_set` (an easier board of at least three that moves after its last tap like the full one). No lever acts across the move: holding the number is the task.
- **Leak rules (code, `countingBoardSpokenLevers.test.ts`):** no scene fact carries a digit; the recount row fact is dropped once the set has moved; group tags stop at one group's size; the rows show no numeral; an easier board is the same kind, never the item's own answer, and avoids every session answer where one is free (the saved add_more session leaves none, so it falls back to avoiding the item's own).
- **Credit:** a stuck-first help request now pulls `line_up` on count_all (handoff 21 ladder). The runtime test that pinned "help changes nothing" was updated to that rule. `CountingBoard.levers.workspace.test.tsx` covers the row, the easier board and its return, the rows, the group tags and the K re-look.

### R17 — name_numeral: count a set of 0-10 and tap its numeral · OBSERVED (2026-11-11)
- **Property:** a board of `count` objects (0-10; `targetAnswer === count`) and four numeral cards (`numeralOptions`):
  the answer and its neighbours, in an order seeded by the item id, none picked until the child taps. The tap is the
  commit; a wrong card names an off-by miss (`countMiss`). Code sets every count: distinct, inside the objective's
  window within 0-10, one board EMPTY when 0 is in range (its numeral is 0). The objects stay tap-countable; a retry
  keeps the count and clears the card. The ask names no number. The item gate admits target 0 for this kind only.
- **Demanded by:** math-k COUNT001-01-A ("count and recognize numbers 0-10", including 0 for an empty set).
- **Compatibility:** a new eval mode (fork by mode): R2's `targetAnswer === count` holds; no other kind admits 0.
- **Probe:** `generate-counting-board.k-window.test.ts`, `CountingBoard.workspace.test.tsx` name_numeral block.

### R18 — the K windows come from the objective, and recount_moved changes size · OBSERVED (2026-11-11)
- **Property:** give_me_n, group_count and name_numeral read the objective's window through `resolveObjectiveRange`
  (capacity 0 to the band ceiling; null keeps each mode's default). give_me_n requests come from the window, upper
  half first, and the pile grows to request + 2 or more within the scope ceiling (so "count out teens" asks for
  teens); the 2-6 / pile-of-12 default stands otherwise. group_count counts by the step the lesson names (2, 5, 10;
  explicit `config.groupSize` wins) with up to ten groups, reaching the window's top (by 2s to 20); otherwise 2-3
  groups of 2-5. recount_moved carries `sizeChange` (bigger | smaller, half each way, shuffled): after the move every
  object is drawn 1.3x or 0.65x and re-scattered at that size; the screen says nothing about the size, and the
  tutor's scene fact `objectSize` names only that it is bigger or smaller than before.
- **Demanded by:** math-k COUNT001-02-D (count out into the teens), COUNT001-02-F (count by 2s to 20),
  COUNT001-02-C (the count does not change when objects are bigger or smaller).
- **Compatibility:** R6 holds (the scope ceiling still caps every pile); R9's identities hold (pile > request;
  recount `targetAnswer === count`, freeze after the move); R16's recount levers act before the move, at full size.
- **Probe:** `generate-counting-board.k-window.test.ts`, `CountingBoard.workspace.test.tsx` recount size case.

## Conflicts

_None open._ Item 13 (R4) is **COMPATIBLE / fork-by-band+mode**. It changes only the K `subitize` display lifecycle. R2/R3 keep `count_all` tap-to-count and the `count`↔`targetAnswer` identity; R5 keeps Pre-K perceptual untouched; the reader-grade branch of R4 preserves Grade-1 subitize. No generator schema or catalog change is justified — `count`/`targetAnswer` already carry everything the flash needs, and display timing is a component concern.

## Gap requirements (close matches — the improvement queue)

### G1 — `count_on` @ Grade 1 has the same visible-scene defect · OPEN
- **Near-consumer:** Grade-1 `count_on` (`CountingBoard.tsx:1146–1173`, judged `:609`) — objects stay visible and tap-countable while the answer is entered on a stepper.
- **Shortfall:** the count-on total is entered via a numeric proxy over a fully visible, tappable board, one band above K. Whether this is a defect depends on the EMERGING-band pedagogy (count-on legitimately keeps the pre-counted head visible), so it is noted, not pre-ruled.
- **Path:** band gate → `/reader-fit --lesson` at EMERGING, then `/reader-fit --fix` if confirmed.
- **2026-09-08:** the K half of this question is now answered by R10 (covered at K, visible at Grade 1). The Grade-1 question this gap actually names is untouched and still open.
- **Relation to R-series:** adjacent to R4 but a different band + task identity; do not fold into the K fix (reader-fit census 2026-07-16 explicitly deferred it to the EMERGING re-audit).

### G2 — `subitize_perceptual` (Pre-K) does not actually flash/hide · OPEN
- **Near-consumer:** Pre-K perceptual subitize — the catalog promises "Flash 1–3 objects" but the component shows them persistently (same class of defect as item 13, one band down).
- **Shortfall:** Pre-K perceptual recognition should also flash-then-hide before the hand-image answer, per its own catalog description.
- **Path:** band+mode gate → reuse the K `subitize` flash lifecycle for the `subitize_perceptual` render at Pre-K.
- **Relation to R-series:** extends R4's flash lifecycle to R5's answer surface; a clean follow-up once the K subitize fork is proven.

## Catalog projection

- **description:** faithful as of 2026-07-20. The subitize clause ("recognize and type the numeral") stays accurate; the flash-then-hide behavior is a band-scoped display detail below the curator's routing altitude.
- **constraints:** faithful. No change for the K display fork.
- **evalModes:** faithful. `subitize` remains "quickly recognize quantity without counting"; the K flash lifecycle enacts exactly that recognition. `subitize_perceptual` description already says "Flash 1-3 objects" (see G2 — the component owes that behavior at Pre-K).

## Changelog

- 2026-11-11 — R17 (name_numeral, beta 1.7) and R18 (objective windows for give_me_n, group_count and name_numeral;
  recount_moved size change) added. Fork by mode for R17; R18 is a config axis whose default is the old behavior
  when the lesson names no window or step. Occasion: math-k audit caps and gaps.

- 2026-10-19 — boss migration (`/add-live-tutor-tools`, wave 2 pilot). R14 re-based: the scripted standalone path is deleted, so R3/R4/R5/R8/R9/R10 are held on the bound workspace mount (the scripted-path suites `CountingBoard.di`, `.capture`, `__tests__/CountingBoard.reader-fit`, `__tests__/CountingBoard.counting-out` moved their still-true assertions into `CountingBoard.workspace.test.tsx`). R8: the submission comes from the workspace's scored session (`onFinished`), evalMode still the catalog mode (CNB-3). R15/R16: one lever set (`COUNTING_LEVERS`, `countingBoardSpokenLevers.ts` merged into `countingBoardLevers.ts`), same ids, answers, leak rules and starting positions; the simplify levers' carrier is the type default (`both`). Changed on purpose: a board-checked item (hand, handover, build) no longer sends `expectedAnswer` to the tutor; a spoken item's `expectedAnswer` is the key sentence, not the bare digit. The catalog `tutoring` block, the `DI_PORTS` row and `adapters/countingBoardLive.ts` are deleted; `countingBoardScript.ts` keeps its cue builders only for the generation probes. No other requirement changed.
- 2026-10-09 — R15 amended: subitize_perceptual gains `pair_up` (help, shown), closing the J12 per-item gap (a hand one too many on a single object had no lever). Additive: the strip draws only after a wrong pick and a pull; picks, checks and misses unchanged. Verified: CountingBoard suites 263/263, sweep on the subitize_perceptual payload with its J12 baseline entry removed.
- 2026-10-08 — R16 amended: recount_moved gains `line_up` (pre-move count) and `smaller_set` (a smaller moving set); its catalog `unanswered` entry is removed. build_n levers (R15 family, `countingBoardLevers.ts`) now have unit and mounted tests. Compatible: an unpulled recount board renders and checks as before. Verified: CountingBoard suites 292/292.
- 2026-09-29 — the board SVG carries `data-lever` (`line-up`, `five-groups`, `rows-apart`) while a layout lever is pulled, so a pull that only moves objects is findable on screen (LB-14, M1 Live gate). Markup only: no layout, fact, check or verdict changed. Verified: CountingBoard suites 208/208.
- 2026-09-29 — R16 added (spoken-kind levers). Compatible: unpulled boards render as before; the spoken kinds' tier flags are unchanged (R9).
- 2026-09-28 — R15 added (in-item levers, `/add-support-tiers`, handoff 21 M1). Additive: the give_me_n running count and tags become levers whose tier flags are their starting positions, so an untiered or easy board renders as before; a pulled `line_up` overrides the challenge's arrangement; hand buttons gain `data-pip-object="hand-N"` for the driver. No check, miss, verdict or spoken-kind rendering changed.

- 2026-09-27 — handoff 19 (shared runtime, `/add-live-tutor-tools`): the workspace reads the eval mode from the wrapper's lesson pin, not a mode rebuilt in this primitive (slice 1), and publishes the scene after every render, so the scene setter drops its publish call and default fields (slice 3). Wiring only: no content, check, miss, verdict or tutor input changed; the sweep over saved payloads (J1-J8) and this primitive's tests pass. Compatible: no requirement changed.
- 2026-09-27 — a wrong handover or hand pick names its miss (`countMiss` in `countingBoardDomain.ts`, handoff 20 A2) on give_me_n and subitize_perceptual. Compatible: no requirement changed, no verdict changed (the miss reads the same committed number the check compares). Occasion: `/add-support-tiers` handoff 20.
- 2026-09-17 — R13 (live-runtime actions) added; the board becomes controllable by the Live tutor inside the `/lumina/live-activity` host. Additive: without a `LiveRuntimeContext` the hook's `usePrimitiveRuntime` returns no runtime, no hint renders, and every existing mode, gate and grading path is byte-identical. `askFor` is now exported from `countingBoardScript.ts` so the mounted tutor state reports the question the child was asked rather than the bracketed cue. Occasion: `/add-live-tutor-tools counting-board`.

- 2026-09-16 — R12 (themed object triple) added; the object vocabulary widens from a closed six-emoji enum to enum-or-complete-triple. A fork by VALUE, not an edit in place: every enum board renders and speaks exactly as before (the themed fields are absent, and the component falls back to `OBJECT_EMOJI` / `objectWordFor`), and no other requirement reads an object field. `objectSingularFor`/`countedNoun` gained an optional override; without it they behave identically, so the di-script suite's "unknown word keeps what shipped" assertion still holds. Occasion: student-interests handoff slice 2.

- 2026-09-14 — R2 amended (compare's drawn order is `compareGroups`, larger group on either side) and R8 amended (submitted `evalMode` is the catalog mode). Compatible: boards without `compareGroups` render as before, group_count layouts identical (300/300), no other mode's fields changed. Occasion: `/eval-fix` CNB-2/CNB-3.

- 2026-09-14 — R11 (saved-observation adaptation for take_away/add_more/count_on) added; capture evidence now states each board from its own fields (a take_away board was described as "count N"). Compatible: no requirement changed. Occasion: `/add-misconception-loop counting-board`.
- 2026-09-08 — R9 (K counting-out family: `give_me_n`, `recount_moved`, `take_away`, `add_more`) and R10 (count_on covered at K) added; R2's exception list amended to name them. A fork by eval mode, not an edit in place: every existing mode keeps `targetAnswer === count` and its own board behavior. Occasion: math-k atlas slice 7, `counting-extensions` (five K rows).
- 2026-07-20 — derived (initial). 8 requirements, 0 open conflicts, 2 gaps (G1 count_on@EMERGING, G2 perceptual flash@Pre-K). Occasion: reader-fit item 13, K `subitize` flash-then-hide display fork.
