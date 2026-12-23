# Contract: number-line

- **Derived:** 2026-08-03 · evidence window: G1 census 2026-08-01 + eval-reports 2026-03-17→2026-06-27 + authored map (live backend) + git to 2026-03
- **Component:** `primitives/visual-primitives/math/NumberLine.tsx` · **Generator:** `service/math/generate-number-line.ts` · **Catalog:** `service/manifest/catalog/math.ts:104`
- **Boss:** `primitives/visual-primitives/math/numberLine.card.ts` + `numberLine.boss.ts` (levers: `NUMBER_LINE_LEVERS`, `numberLineLevers.ts`; scene: `numberLineWorkspace.ts`)
- **Status:** COMPATIBLE (C1 RESOLVED 2026-08-04 by the scoped Grade-1 magnitude + exact-between fork)

Derived as the contract-first step of reader-fit **14m** (systemic grade-resolver pilot).
Channel [4] (calibration) unavailable this run (`/api/calibration/items` → Not authenticated —
same limitation as the coin-counter 2026-07-25 run). Channel [1] = the saved 2026-08-01
G1 census (census of record; not re-run).

## Consumers (blast radius)

| Consumer (skill/band/topic family) | Channel | Evidence | Last seen |
|---|---|---|---|
| **8 authored subskills — ALL Grade 1** (only authored consumers): OPS001-03-a count-on ≤20 · OPS001-04-a count-back ≤20 · NBT001-01-a missing numbers ≤120 · NBT001-01-b count backward ≤120 · NBT001-04-b order two-digit · NBT001-05-d two-digit addition · NBT001-07-b subtract multiples of 10 on a linear scale · PTRN001-05-b doubles patterns | authored map [3] | `GET /api/curriculum/primitive-mappings/mathematics` (inverted 2026-08-03) | live |
| G1 EMERGING census — `between` @ NBT001-01-a (1/42 routes; the 14k failure) | census [1] | `qa/topic-traces/g1-count-forward-to-120-2026-08-01.md:3,13,38-41` | 2026-08-01 |
| G1–2 counting-back — resolver pins `jump` | trace [2] | `qa/topic-traces/subtraction-within-20-2026-06-14.md:16,50` | 2026-06-14 |
| K counting topics (identify + resolver-narrowed ranges) — synthetic only; **K census routed number-line 0/42** | eval [2] | `qa/eval-reports/number-line-2026-06-27.md` · `k-*-2026-07-14.md` (absent) | 2026-07-14 |
| G3–5 fractions/decimals band — catalog claim + G4 sweeps (synthetic; **unreachable in production**, see R2) | eval [2] | `qa/eval-reports/number-line-2026-06-20.md` · `evalmode-pin-health-2026-06-13.md:25` | 2026-06-20 |
| Adaptive session (θ-driven `plot` difficulty) | eval [2] | `qa/eval-reports/difficulty-sweep-rollout-2026-06-11.md:16-28` | 2026-06-11 |
| Personalization engine — number-line = the *harder* representation slot (struggling → number-sequencer); theme-neutral | trace [2] | `qa/topic-traces/personalization-ab-counting-2026-06-11.md:22,32` · `persona-voice-ab-counting-2026-06-11.md:39-41` | 2026-06-11 |
| Live tutor loop (gradeBand/range/mode context keys; `useLuminaAI gradeLevel`) | code + sweep [2] | `NumberLine.tsx:398-440` · `qa/tutor-reports/sweep-2026-07-08.json` (passing) | 2026-07-08 |

Real-usage channel [4]: unknown (auth), not zero.

## Requirements

### R1 — Topic/intent range resolution · OBSERVED
- **Property:** When the manifest omits `numberRange` (always — the catalog never emits it), the resolved range tracks topic+intent via `resolveTopicNumberRange` (micro-LLM, `generate-number-line.ts:693-727`); scope only **narrows** the band default, never widens; `null`/failure → grade-band default with no regression. All targets ≤ the resolved ceiling in every mode.
- **Demanded by:** K/G1 counting topics; every scope-bounded objective (scope-audit class).
- **Evidence:** `qa/eval-reports/number-line-2026-06-27.md:3-6,22-38` (5/5); pre-resolver FAIL `qa/eval-reports/scope-audit-batch.md:10` ("Counting to 10" emitted max 20); reference-implementation status `qa/topic-fidelity/_RESWEEP-2026-06-28.md:42-45`.
- **Probe:** `GET /api/lumina/eval-test?componentId=number-line&evalMode=plot&topic=Counting%20to%205&grade=K` → every target ≤ 5; generic topic → band default, no error.

### R2 — Grade band from canonical grade · OBSERVED (violated until 2026-08-03; the 14m edit zone)
- **Property:** `data.gradeBand` derives from canonical `ctx.grade` when present (K/1/2 → `K-2`; 3+ → `3-5`); `ctx.gradeContext` prose is **fallback only**. The band drives: numberType (K-2 integer / 3-5 decimal), jump-size table (`[1..5]` vs `[2,3,5,7,10]`), order set size (3 vs 4), band default ranges, the K-2 clamp, the header badge, and the tutor `gradeLevel` handoff (`NumberLine.tsx:424`).
- **Demanded by:** all 8 authored G1 consumers (need K-2); G3-5 fraction/decimal topics (need 3-5, currently unreachable: every production prose sentence matches the old K-2 substring test — `"grades 1-5"` contains `1`, middle/high-school prose contains `k` in "thinking"; bare band keys like `elementary` invert to `3-5`).
- **Evidence:** defect `generate-number-line.ts:890-893` + call sites `:905,1007,1132,1204,1429`; `ctx.grade` read nowhere (whole-file audit 2026-08-03); 14e replay did NOT clear it (`qa/topic-traces/g1-numeric-grade-14e-replay-2026-08-01.md:12-14`); class + template `qa/reader-fit/BACKLOG.md` 14m (calendar-explorer `423c58f`).
- **Probe:** eval-test `evalMode=plot&grade=1` → `gradeBand:"K-2"`; `grade=4` → `gradeBand:"3-5"` + decimal numberType; **no `grade` param** → legacy prose path unchanged.

### R3 — `identify` K floor is a pinned separate path · OBSERVED
- **Property:** `targetEvalMode:'identify'` bypasses band resolution entirely: `gradeBand='K-2'`, integers, range hard-pinned `{0,10}`, every tick labeled, pool `uniqueIntegerPool(0,10)` (`generate-number-line.ts:904-914`). Semantically distinct from `plot` (β0.5 vs β1.5).
- **Demanded by:** K identify consumers (catalog `math.ts:144-150`).
- **Evidence:** `qa/eval-reports/number-line-2026-06-27.md:38`; `number-line-2026-05-19.md:17`; `number-line-2026-04-06.md:13`.
- **Probe:** eval-test `evalMode=identify&grade=K` → range `{0,10}`, integer targets only, `gradeBand:"K-2"` — must hold regardless of any grade/topic param.

### R4 — `jump` = operation-as-movement, arithmetically valid · OBSERVED
- **Property:** each `show_jump` challenge encodes a real operation (`start op size = landing`, recomputable); jump sizes come from the band table; landing stays in range; counting-back (subtraction) moves left with direction-signed labels. `jump` owns the counting-back-as-movement facet distinctly from `skip-counting-runner`/`math-fact-fluency`.
- **Demanded by:** OPS001-03-a, OPS001-04-a, NBT001-05-d, NBT001-07-b (all G1 authored); G1-2 counting-back trace.
- **Evidence:** `qa/topic-traces/subtraction-within-20-2026-06-14.md:16,50`; `qa/eval-reports/number-line-2026-05-19.md:18`; direction-sign lineage STP-5 `qa/EVAL_TRACKER.md:656`.
- **Probe:** eval-test `evalMode=jump&grade=1&topic=subtraction within 20` → recompute all ops; all K-2 sizes ∈ `[1..5]`; landings in range.
- **Grading (2026-09-13):** a landing is correct only at the exact snapped grid point (`isSnappedPlacementExact`, |placed − expected| < snap/2). Before this, integer tolerance equalled the snap step, so a landing one hop short or past was accepted. Every generated landing is on the grid, so reachability (the oracle's check) is unchanged. `plot_point` still accepts ±1 snap step — queued as NL-2, not changed here. **NL-2 closed 2026-09-29:** `plot_point` accepts only the nearest grid point (`isPlotPlacementCorrect`).
- **Text (2026-09-13, NL-3):** jump instructions and hints may name the first start and the hop sizes, never a position the hops pass through or land on (`jumpTextNamesPosition`); offending LLM text falls back to the code template.
- **Text (2026-10-13):** the instruction names every hop's size (`jumpTextNamesEveryHop`): the line shows only the first start, so a two-step instruction that says "then jump again to your final spot" cannot be solved. Missing a hop falls back to the template, which names both.
- **Item space (2026-10-13, `/add-item-space`):** with `config.difficulty` (lesson or Pulse tier), K-2, no planned observation move (R13 keeps its path), and an objective the resolver fits to a strand, code picks the jumps from the item space (`numberLineItemSpace.ts`) at the requested beta band, including whether a jump has one or two steps. Renderable items only: result unknown, every hop in the band table, every start and landing on the line (focus window first), the requested direction, no second jump that undoes the first. Each challenge carries `itemSpace` {space, structure, beta} for calibration, never rendered or sent to the tutor. No tier, 3-5, or no fitting strand → the tuple path above, unchanged.

### R5 — `order` set shape · OBSERVED
- **Property:** order challenges give distinct values, 3 per set at K-2 / 4 at 3-5; `orderGap` structural lever (wide/mixed/clustered) reshapes spacing without leaving the range.
- **Demanded by:** NBT001-04-b (G1 authored); G4 structural sweep.
- **Evidence:** `generate-number-line.ts:1134`; `qa/eval-reports/number-line-2026-06-20.md:10-15`.
- **Probe:** eval-test `evalMode=order&grade=1` → sets of 3 distinct in-range values.
- **Display (2026-10-13):** the chips show in `targetValues` order, so each set is emitted out of order: never ascending, and with three or more values never descending (`displayOrder`). Grading sorts, so it is unaffected.

### R6 — `between` accept shape (forked) · OBSERVED
- **Property:** one placed point. When `exactTargetValue` is absent, the legacy contract is unchanged: correct iff the point is strictly between the two endpoint `targetValues`. When a Grade-1 missing-number intent requests an exact value, the generator emits additive `exactTargetValue` metadata and adjacent bounds `[n-1,n+1]`; only `n` is correct. Structural `boundGap` reshapes legacy pairs only, so support tiers cannot destroy exact-task adjacency.
- **Demanded by:** legacy between consumers; NBT001-01-a missing-number-within-120; the hard-tier floor by the structural sweep.
- **Evidence:** `qa/eval-reports/number-line-2026-06-20.md:21`; `generate-number-line.reader-fit-14k.test.ts`; `NumberLine.reader-fit-14k.test.tsx`; oracle `number-line.reader-fit-14k.test.ts`; browser artifact `qa/reader-fit/number-line-14k-reader-fit.png`.
- **Probe:** exact missing-number intent → four adjacent-bound challenges with exact targets in the requested focus window; ordinary `between` → no `exactTargetValue` and any representable interior point remains valid.

### R7 — Support-tier + structural-difficulty invariants · OBSERVED
- **Property:** absent/unknown `config.difficulty` → exact no-op (grade-band defaults stand). With a tier: scaffolds withdraw easy→hard (anchors count, `tickInterval` coarseness, `showJumpArc` — since 2026-09-27 this means the numbered-hops lever starts pulled, R14; the worked arc to the landing is gone); structural levers move (`labelPlacement` on→mid, `jumpSteps` 1→2 chained with landing-of-op1 = start-of-op2, `orderGap`, `boundGap`); **magnitude stays in band at every tier** (hard ≠ bigger numbers); anchors/highlights never equal a target (leak guard `buildAnchorsForChallenge`).
- **Demanded by:** support-tier + structural-difficulty campaigns; G1 "Number line to 20" sweep; adaptive θ path.
- **Evidence:** `qa/eval-reports/number-line-2026-06-14.md:14-28`; `number-line-2026-06-20.md:10-26`; `difficulty-sweep-rollout-2026-06-11.md:16-28` (θ ranges stay inside `modeRange ∩ scopeWindow ∩ difficultyBand`; scope caps the band).
- **Probe:** eval-test same mode ×3 (`difficulty=easy|hard|none`) → compare anchors/tickInterval/levers; assert max target ≈ equal across tiers; no-tier run byte-shape-compatible.

### R8 — Display-window span cap (NL-1/SP-2) · OBSERVED
- **Property:** for integer lines the target pool is drawn from a sub-window of span ≤ 25 (`createSubRangePool maxSpan:25`) regardless of the full authored domain, so tick labels stay legible; the component auto-zooms to that content window. Exact missing-number intents preferentially place this local window over their structured focus range while retaining the honest full domain (for example, 0-120).
- **Demanded by:** every large-range topic (0-1000 class).
- **Evidence:** `qa/EVAL_TRACKER.md:556,743` (NL-1); `qa/eval-reports/number-line-2026-04-03.md:14-17`.
- **Probe:** eval-test `evalMode=plot&topic=numbers to 1000&grade=4` → max(target)−min(target) ≤ 25.

### R9 — Pool distinctness across a session · OBSERVED (violated by the structural re-selectors until 2026-08-06)
- **Property:** per mode, the generated challenge set has no duplicate targets/tuples/sets/pairs (in-code selection, not LLM); counts per mode: plot 5, jump 4, order 4, between 4. **This holds at every support tier** — a structural lever (R7) reshapes values but must never collapse the session onto one repeated set.
- **Demanded by:** multi-challenge session shape (all consumers).
- **Evidence:** `qa/eval-reports/number-line-2026-05-19.md:16`; counts `generate-number-line.ts:77-95`; the tier violation + its regression pin: `generate-number-line.session-distinctness.test.ts`.
- **Probe:** any eval-test run → assert distinctness per mode. Tier probe: `vitest run generate-number-line.session-distinctness` (order/between × easy|medium|hard, 20 runs each).
- **Known residual (open):** at easy tier the `wide` profile is capped by the pool window, not the range — `createSubRangePool` narrows to 20-40% of the domain even when the domain is already legible (0-20 → a 6-9 value window), so easy sets can carry min-adjacent-gap 1 and read like hard ones. Distinctness holds; the easy/hard *contrast* saturates. Fixing it means letting R8's sub-window collapse to the full range whenever the span is already ≤ 25.

### R10 — Theme/interest neutrality · OBSERVED
- **Property:** number-line content does not absorb persona/interest themes even when sibling primitives in the same lesson do.
- **Demanded by:** personalization engine (persona A/B).
- **Evidence:** `qa/topic-traces/persona-voice-ab-counting-2026-06-11.md:39-41`.
- **Probe:** persona-stamped lesson trace → number-line intents remain theme-free.

### R11 — Tutor context handoff · INFERRED (sweep-passing; drag-spam half unverified)
- **Property:** the catalog `contextKeys` (`math.ts:109`) resolve from `aiPrimitiveData` (`NumberLine.tsx:398-418`); `gradeBand` reaches the tutor both as a key and as `useLuminaAI gradeLevel`; transient drag/marker position is NOT streamed per-move (SP-12 names number-line "likely affected" — never probed).
- **Evidence:** `qa/tutor-reports/sweep-2026-07-08.json` (passing); SP-12 `qa/EVAL_TRACKER.md:250`; `qa/eval-reports/fraction-bar-state-spam-2026-03-29.md:85`.
- **Probe (when challenged):** `/tutor-test number-line` Tier 1-2; drag a marker continuously and count `updateContext` emissions.

### R12 — Harder-representation slot + `challenging` config · INFERRED
- **Property:** number-line is the harder representation in its objective slot (personalization swaps struggling students to number-sequencer); it must accept a `challenging`-difficulty config without leaving scope.
- **Evidence:** `qa/topic-traces/personalization-ab-counting-2026-06-11.md:22,32`.
- **Probe (when challenged):** eval-test with `difficulty=hard` + scope topic → in-scope, harder structure only.

### R13 — Observation-driven jump contrast · OBSERVED (2026-09-13)
- **Property:** a saved, same-skill observation reaches the jump generator only through the backend-signed launch packet (verified in `generationRequest.ts`, joined in `learningObservationPacket.ts`; no backend call during generation), only for Grade 1 `OPS001-03-a` / `OPS001-04-a` at `targetEvalMode: jump` + `difficulty: medium` (`numberLineObservationScope`). The generator makes one shared-planner call when the task is eligible (grade 1–2, jump, medium, no named equation or start in topic/intent). A validated `contrast_start_positions` replaces at most ONE tuple before any text is written, with the zero-anchored twin of another challenge (same hop and direction; add from 0 or subtract to 0). Count 4, every other tuple, the `[1..5]` table, range, uniqueness, R4 arithmetic and tier scaffolds hold. No zero in range → `insufficient-capacity`, baseline kept. `learningAdaptation` = move, status, comparisonCount, and `source` stamped only by the delivery server. No receipt and no resolution: `number-line` declares `observationDelivery: 'server'` in the catalog, so its hypotheses are scope-stamped and the backend (which names no primitive) refuses score/tag resolution for them.
- **Capture:** every jump Check is kept in `student_work.jumpResponses` (start, op, expected and placed landings, try number, arc shown). Evidence attaches only when a try was wrong and carries `firstResponseScore`, because sessions advance only when correct and always submit 100.
- **Demanded by:** misconception loop (plans.json number-line / jump).
- **Evidence:** `numberLineRemediation.test.ts`, `generate-number-line.remediation.test.ts` (seeded causal; fails with the selector removed), `numberLineObservationServer.test.ts` (registry path), `numberLineEvidence.test.ts`, backend `test_number_line_observation_scope.py`; real probe `qa/misconception/number-line-jump-2026-09-13.md`.
- **Probe:** eval-test `evalMode=jump&grade=1&difficulty=medium&topic=Add within 20 by counting on&remediationFocus=<start-counting observation>` → `learningAdaptation.move = contrast_start_positions`, one challenge anchored at zero paired with a same-hop challenge; an unrelated focus → no `learningAdaptation`.

### R14 — In-item jump levers · OBSERVED (2026-09-27, `/add-support-tiers` pilot)
- **Property:** on a `show_jump` item the tutor-owned workspace publishes `levers` and a synchronous `pullLever` (`numberLineLevers.ts`). `numbered_hops` (help) numbers every hop of the learner's own jump and, before placement, draws hop 1 from the start; a hop the learner did not place never reaches or passes the landing (`hopsLeak`), and no model hop exists for a jump of 1. It answers `one_short`, `one_past`, `off_by_more`, `wrong_direction` and `no_landing` (a Check with no landing placed: the model hop shows where to begin; added 09-27 for J9); `simpler_jump` answers `second_jump_off` and `off_by_more` on two jumps. `simpler_jump` (simplify) opens an ungraded easier jump built by `simplerJump`: two jumps become the first jump's shape, one jump becomes `ceil(change/2)`; same direction, in range, a different start, and neither its start nor its landing is a landing of the full item. The learner's arcs start from their own previous landing, never the item's intermediate landing. Scene facts name what is drawn, never the landing. Each attempt carries the runtime-pulled `levers`; `jumpResponses` too, and `jumpFirstResponseScore` counts a lever-assisted first try as not a first-response success. Easy-tier starting pulls are not recorded as pulls.
- **Demanded by:** handoff 18 (support levers pilot); the live `--lever` bench.
- **Evidence:** `numberLineLevers.test.ts` (leak rule over every K-2 jump; builder over >400 items), `NumberLine.levers.workspace.test.tsx`, live bench `qa/eval-reports/number-line-levers-2026-09-27.md`.
- **Probe:** `npm test -- numberLineLevers NumberLine.levers`; `run_live_runtime.py --primitive number-line --lesson-entry --lever`.

### R15 — In-item plot / identify / order / between levers, and the session-fitted window · OBSERVED (2026-10-08, `/add-support-tiers`)
- **Property:** on an integer line each Check names a miss (`lineMiss`: plot/identify `one_short`/`one_past`/`off_by_more`; order `reversed`/`out_of_order`; between `on_end`/`outside`/`wrong_inside`). Levers (`lineLevers`): `count_hops` (help; plot, identify, exact between) numbers the learner's point in unit hops from a labelled number (the line's first label when every tick is labelled, else the nearest label at least two below the target) and, before placement, draws hop 1 only; no hop the learner did not make reaches or passes the target (`countHopsLeak`). `bigger_arrow` (help; order) draws a smaller-to-bigger arrow and marks no number. `end_marks` (help; legacy between) rings the two given numbers, never a point between them, and is not offered on an exact item (`endMarksLeak`). Simplify (ungraded practice `<id>~simpler`, built from the payload alone by `simplerItem`): `nearer_number` (target half as far from the count start), `fewer_numbers` (one number fewer, none from the item, listed out of order), `wider_gap` (legacy pair two farther apart). Easy tier starts with the item's help shown, not recorded as a pull. Plot and between now fit the view to every item of their kind (`autoView`), so a single target or an exact missing number is no longer the centre of the line; jump and order keep the per-item fit; R8's span cap is unchanged.
- **Demanded by:** `/add-support-tiers` class sweep 2026-10-08; journey J8/J9.
- **Evidence:** `numberLineLevers.line.test.ts`, `NumberLine.lineLevers.workspace.test.tsx`, journey sweep (all number-line payloads), report `qa/eval-reports/number-line-levers-2026-10-08.md`.
- **Probe:** `npm test -- numberLineLevers.line NumberLine.lineLevers`; `npm test -- journeySweep -t number-line`.

### R16 — Per-item levers where the item's help would draw the answer · OBSERVED (2026-10-09, J12)
- **Property:** `which_way` (help, jump): on a first jump of 1 only, a short arrow at the item's first start pointing the jump's way, under half a unit long (`wayArrowLeak`); answers `wrong_direction`, `no_landing`. `last_try` (help, plot/identify): only where `countStart` is null (the target is the first label, e.g. 0), a dashed ring on the learner's last checked wrong point, kept across Try again, never on the target (`lastTryLeak`); answers `one_short`, `one_past`, `off_by_more`. Facts name what is drawn. Easy starts a jump of 1 with `which_way` shown, not a pull.
- **Evidence:** `numberLineLevers.test.ts`, `numberLineLevers.line.test.ts`, `NumberLine.levers.workspace.test.tsx`, `NumberLine.lineLevers.workspace.test.tsx`; report addendum `qa/eval-reports/number-line-levers-2026-10-08.md`.

## Conflicts

### C1 — G1 magnitude demand (≤120) vs K-2 legibility clamp (≤30) — **RESOLVED 2026-08-04**
The implementation takes the contract fork instead of deleting the protective K-2 clamp.
Ordinary K and K-2 consumers retain their existing ceiling. Only a canonical Grade-1
request with an explicit resolved domain above 30 and at most 120 may widen the full
domain, and it remains capped at 120. The structured resolver now separates full domain,
focus window, and exact-missing-number intent; the pool is preferentially drawn from the
focus while R8 keeps the rendered line local and legible. `exactTargetValue` is an
additive challenge property, so legacy `between` acceptance remains intact. Catalog and
tutor scaffolds now describe the visible-window strategy instead of redirecting Grade-1
learners to 0-20. This satisfies NBT001-01-a without changing unrelated K, legacy-between,
or 3-5 behavior.

## Catalog projection

- **description:** now distinguishes small fully labeled Kindergarten lines from readable local Grade-1 windows within an explicit 0-120 domain; the 3-5 negatives/fractions/operations claim remains intact.
- **constraints:** faithful ("Requires numeric range. Jump mode requires operations array.") — note the manifest never actually emits `numberRange`; the resolver supplies it (R1).
- **evalModes:** descriptions match task identities (identify/plot/jump/order/between); no deltas.
- **tutor projection:** context includes visible bounds and optional exact target; scaffolds count from a visible label and explain the auto-zoomed window without leaking the answer.

## Changelog

- 2026-10-13 — `/add-item-space`, all six modes measured. `identify`: medium and hard drew the same numbers (the tier reshaped targets against a label grid identify does not have, R3), so the tier now picks targets (`IDENTIFY_TARGETS`: easy 0-4 and 10, medium 3-7, hard 5-9); R3 holds (0-10, every tick labelled). `build_hops`: easy and medium were the same task, so easy now makes a number within ten and medium a number past ten in two hops; hard keeps three hops. `jump` keeps its item space (absolute bands; its focus-window fallback stays). `plot`, `order`, `between` unchanged (their tier levers already change the problem). Pins `generate-number-line.tier-targets.test.ts`. Compatible.

- 2026-08-03 — derived (initial), as contract-first step of reader-fit 14m. 12 requirements (10 OBSERVED, 2 INFERRED), 1 OPEN conflict (C1 → 14k). Channel [4] unavailable (auth).
- 2026-08-03 — R2 edit (14m pilot): canonical-grade-first band resolution shipped (`numberLineGradeBandFromGrade` + threading, prose fallback kept at all 5 sites). `--check` **COMPATIBLE** — R1/R3-R9 probes hold; 3-5 band reachable at runtime for the first time on the ctx path (grade=4 → 3-5/decimal). C1 remains OPEN (14k replay: band fixed, range/window/accept residuals confirmed live). Report: `qa/primitive-contracts/number-line-check-2026-08-03.md`.
- 2026-08-04 — reader-fit 14k fork shipped: explicit Grade-1 ranges may reach 120, focus-aware local pooling binds the requested 90-110 window, and exact missing-number `between` challenges use adjacent bounds plus additive `exactTargetValue`. Legacy clamp and any-interior semantics remain covered. C1 RESOLVED; `--check` COMPATIBLE. Report: `qa/primitive-contracts/number-line-check-2026-08-04.md`.
- 2026-08-06 — R9 repair (user-reported: an easy-tier G1 "Counting within 20" order session rendered **12, 15, 17 four times**). `reshapeOrderSet`/`reshapeBetweenPair` scored the POOL and returned the single best-scoring set/pair, never reading their per-challenge argument — both are pure functions of (pool, perSet), so every challenge got identical values. Replaced with `reshapeOrderSets`/`reshapeBetweenPairs`: rank ALL combinations by the profile, shuffle equal-score buckets, take `count` distinct best-bucket-first, top up from the default-sampled sets if the pool saturates. R5/R6/R7 levers unchanged (easy still spreads, hard still clusters/narrows; the between answerability floor is now a candidate filter rather than a post-check). Regression pin added — fails 4/7 against the pre-fix generator. R9 gains an explicit at-every-tier clause plus one open residual (easy-tier `wide` capped by the R8 sub-window).
- 2026-09-13 — misconception loop, jump start contrast (`/add-misconception-loop`). R4 grading tightened to the exact landing (a one-hop miss had been accepted, which hid the very error the loop targets). R13 added. R1–R3, R5–R12 untouched: plot/order/between code paths unchanged; the selector runs only on single-step jump tuples at medium; existing grade-band, reader-fit 14k, session-distinctness and oracle suites pass. `--check` COMPATIBLE by rule: the only behavior change to an existing requirement is stricter jump grading, which no consumer depends on being lenient.
- 2026-09-27 — support levers pilot (`/add-support-tiers`, handoff 18). R14 added. R7's easy jump arc changed from a worked arc drawn to the landing (an answer leak) to the numbered-hops lever pulled at the start; tiers, magnitude and every other scaffold unchanged. The learner's second-jump arc now starts from their own first landing. R1–R6, R8–R13 untouched: plot/order/between paths unchanged, jump grading unchanged; the misconception, oracle, reader-fit and session-distinctness suites pass. `--check` COMPATIBLE: no consumer depended on the leaked arc.
- 2026-09-27 — handoff 19 (shared runtime, `/add-live-tutor-tools`): the workspace reads the eval mode from the wrapper's lesson pin, not a mode rebuilt in this primitive (slice 1), and publishes the scene after every render, so the scene setter drops its publish call and default fields (slice 3). Its checks now call `commitCheck`, which counts the attempt and records the correct result on both paths; its own attempt counter and base-only result records are deleted (slice 4). Wiring only: no content, check, miss, verdict or tutor input changed; the sweep over saved payloads (J1-J8) and this primitive's tests pass. Compatible: no requirement changed.
- 2026-09-29 — handoff 28 row 2, NL-2 (`/eval-fix`): `plot_point` grading (identify and plot) accepts only the grid point nearest
  the target (≤ snap/2), no longer one snap step off. R3 identify (integers 0-10) and the oracle's plot reachability hold: every
  in-range target has a nearest grid point, and a target exactly halfway accepts both. Jump grading (R4/R14) untouched.
  `--check` **COMPATIBLE**: journey sweep green on all five number-line modes (J2 now passes on plot/identify, J5 credit
  unchanged), number-line vitest green.
- 2026-10-08 — R15 added (`/add-support-tiers`: plot, identify, order, between levers). Grading unchanged; a Check now names
  a miss on every mode. Behaviour change: plot/between auto-zoom fits the session's items of that kind instead of
  centring each target (the single-target fit put the answer in the middle of the line; an exact missing number too).
  R3 identify still shows 0-10 fully labelled (the whole line, since its targets span it); R6 exact windows stay local and
  legible (span ≤ 30, unit ticks); R8 cap untouched. `--check` COMPATIBLE: number-line vitest (23 files) and the
  number-line journey sweep pass; the sweep's order/between rows now drive (SW-1, SW-2 closed).
- 2026-10-09 — R16 added (J12 per-item gaps: identify target 0, jump of 1). Additive levers on item shapes that had none; R14/R15 leak rules, grading and generation unchanged. Compatible.
- 2026-10-13 — R4 item-space path (`/add-item-space`, add-sub-20). A tier now picks the jump problems by predicted beta instead of only toggling one vs two steps: easy is single jumps (mostly no crossing ten), medium mixes crossing ten, subtraction and easy two-step jumps, hard is two-step jumps with crossings. Wiring probe `scripts/difficulty-lab/nl-jump-tier-wiring-probe.mjs`. R7 changes on this path only: `jumpSteps` comes from the item (medium can hold two-step jumps); scaffolds, magnitude band, arc and levers unchanged. Also fixed for both paths: two-step instructions never named the second hop (hard tier was unsolvable from the words). R1-R3, R5, R6, R8-R16 untouched; number-line vitest, oracle and journey sweep pass. Compatible.
- 2026-10-13 — `/add-item-space` measurement of plot/order/between tiers ("Numbers 0 to 20", 3 runs per tier). The tier levers do change the problem (order gaps, between bound width, plot labels), so no item space was built for these modes. Two defects fixed: order chips were shown sorted at easy and hard (every set showed its answer; R5 display clause); plot repeated a target within a session (19 three times at hard; R9), because the collision fallback found no unused on-profile value in a narrow window and kept the repeat; it now takes an unused value from the same window. Regression pins in `generate-number-line.session-distinctness.test.ts` fail 6/10 without the fixes. Compatible.
- 2026-10-20 — moved onto a boss (wave 3): `numberLine.card.ts` + `numberLine.boss.ts` replace `adapters/numberLineLive.ts`, the scripted controller (`withWorkspaceController`/`useScriptedProgress`, `useLuminaAI` cues, the tool-lab `useNumberLineRuntime`, the Next button) and hand-wired Pip (`numberLinePipPose`). The catalog `tutoring` block and `teachingWorkspace.guidance` are deleted; R11 (tutor context keys, `useLuminaAI gradeLevel`) is retired: bound sessions already sent `tutoring: null`. The C1 visible-window scaffold is kept as a scene fact (`window`: count from a label on screen, not from the start of the whole line). Levers are one lever set; their offers, words and leak rules are unchanged (R14-R16), except `ways_model` (build_hops) is a `model` lever, so its timing follows the item's tier (`supportFact`); the generator now stamps `supportTier` on each challenge (additive). Grading, generation, misses and evidence (R4, R13) unchanged. Compatible.
