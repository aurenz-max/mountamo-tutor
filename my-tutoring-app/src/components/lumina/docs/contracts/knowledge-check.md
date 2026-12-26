# Contract: knowledge-check

- **Derived:** 2026-08-02 · **refreshed 2026-09-29** (handoff 25, levers) · evidence window: eval/reader-fit
  reports 2026-06-07 → 2026-07-14, Grade-1 census 2026-08-01, 15 saved Flash payloads 2026-09-29, git log to `9720f987`
- **Component:** `primitives/KnowledgeCheck.tsx` plus
  `primitives/problem-primitives/*` · **Generator:**
  `service/knowledge-check/generate-knowledge-check.ts` +
  `generate-knowledge-check-orchestrator.ts` · **Oracle:**
  `service/qa/oracles/knowledge-check.ts` · **Catalog:**
  `service/manifest/catalog/assessment.ts:11`
- **Status:** ACTIVE (C1 and C2 resolved by band/task gates; no open conflict)

## Consumers (blast radius)

Knowledge-check is a cross-cutting assessment carrier rather than a subject-specific
primitive. Its curriculum identity comes from the content and per-problem objective
attribution. In the 2026-08-01 Grade-1 census it was the most-routed primitive:
**6/42 generated components, in every lesson**.

| Consumer | Channel | Evidence | Last seen |
|---|---|---|---|
| K/PRE final checks across topic families (`recall` / `apply`) | K reader-fit census + live tutor | `qa/reader-fit/knowledge-check-PRE-2026-07-14.md`; `qa/tutor-reports/knowledge-check-live-lesson-2026-07-14.md` | 2026-07-14 |
| G1 visual interpretation — neighborhood map symbols/key (`mixed`) | Grade-1 census | `qa/topic-traces/g1-map-legends-2026-08-01.md` | 2026-08-01 |
| G1 listening/impact analysis — invention narration with promised picture support (`analyze`) | Grade-1 census | `qa/topic-traces/g1-invention-listening-2026-08-01.md` | 2026-08-01 |
| G1 decoding — silent-e/CVCe (`mixed`) | Grade-1 census | `qa/topic-traces/g1-silent-e-2026-08-01.md` | 2026-08-01 |
| G1 grammar — common nouns (`mixed`) | Grade-1 census | `qa/topic-traces/g1-common-nouns-2026-08-01.md` | 2026-08-01 |
| G1 number sequence through 120 (`mixed`) | Grade-1 census | `qa/topic-traces/g1-count-forward-to-120-2026-08-01.md` | 2026-08-01 |
| G1 identical-coin totals through 30¢ (`recall|apply`) | Grade-1 census | `qa/topic-traces/g1-identical-coins-2026-08-01.md` | 2026-08-01 |
| Cross-objective final assessment | manifest flatten + registry + evaluation pipeline | `service/manifest/flattenManifest.ts`; `service/registry/generators/coreGenerators.ts` | 2026-08-01 |
| Content-driven curriculum attribution | held-out Grade-1 fit probe | `qa/curriculum-fit/knowledge-check-2026-06-07.md` (14/14 in-scope topic families found the correct family once subject-scoped) | 2026-06-07 |

**Live contract channels:** the derivation began from the saved six-topic census because
localhost was unavailable. Post-edit, the real app/model channel supplied targeted
`/eval-test` probes and two full `/topic-trace` replays; see
`qa/reader-fit/knowledge-check-14f-2026-08-02.md`. The authored map is not a complete forward
index for this cross-cutting primitive because its consumers are selected emergently by the
manifest.

## Requirements

### R1 — answer-bearing fields resolve to rendered choices · OBSERVED
- **Property:** every MCQ `correctOptionId` names one rendered option; every matching
  mapping and categorization key resolves to a rendered item/category. Duplicate visible
  choices never create ambiguous identity.
- **Demanded by:** every subject/band consumer.
- **Evidence:** `service/qa/oracles/knowledge-check.ts`; EVAL_TRACKER SP-25 precedent.
- **Probe:** run the knowledge-check oracle over every generated set; require zero
  `answer-key-desync` and `schema` violations. For MCQ, recompute
  `options.some(o => o.id === correctOptionId)`.

### R2 — K/PRE is picture-primary, spoken, and type-floored · OBSERVED
- **Property:** at toddler/preschool/kindergarten, every MCQ option carries an emoji;
  MCQ renders picture-primary with tap=choose, auto-read/replay, and no adult chrome;
  generated types are limited to `multiple_choice` / `true_false`. The tutor reads the
  question and every MCQ choice without leaking the answer.
- **Demanded by:** the K/PRE final-check consumer.
- **Evidence:** `qa/reader-fit/knowledge-check-PRE-2026-07-14.md`; live lesson 3/3 in
  `qa/tutor-reports/knowledge-check-live-lesson-2026-07-14.md`; oracle checks
  `option-modality` + `reader-fit`.
- **Probe:** eval-test at kindergarten for recall + apply; all types MCQ/TF, every MCQ
  option has emoji, oracle clean. Run `MultipleChoiceProblem.reader-fit.test.tsx` and
  the saved live tutor journey when tutor/catalog behavior changes.

### R3 — grade governs realization; Bloom governs thinking kind · OBSERVED
- **Property:** higher Bloom tiers never raise vocabulary, sentence/clause load,
  scenario complexity, concepts-per-problem, or option count above the learner's grade.
  The `recall → apply → analyze → evaluate` ladder remains available; grade does not
  ceiling away a valid cognitive move.
- **Demanded by:** all early-grade consumers, especially the Grade-1 `analyze` invention
  check.
- **Evidence:** KC-1/KC-2 and `qa/eval-reports/knowledge-check-2026-07-02.md`.
- **Probe:** generate `analyze` and `evaluate` at Grade 1 plus an upper-elementary
  control. Grade 1 must keep one concept, short single-clause stems, short distractors,
  and no more than four options while still requiring the pinned cognitive move.

### R4 — eval-mode task identity reaches both planning stages · OBSERVED
- **Property:** single pins and blends normalize safely; `recall`, `apply`, `analyze`,
  and `evaluate` change the cognitive task identity in both the orchestrator brief and
  per-problem prompt. `mixed` remains an open, diverse plan rather than an invalid tier
  lookup.
- **Demanded by:** all six Grade-1 consumers (`mixed`, `analyze`, and `recall|apply` all
  appeared) plus calibrated items.
- **Evidence:** catalog eval modes; `normalizeBloomsTier`; KC-1/KC-2; six-topic census.
- **Probe:** eval-test every single mode plus `mixed` and `recall|apply`; require no
  dispatch error, requested single-mode cognitive identity honored, and sets of 3+
  retain at least two completable problem types unless a per-problem band/task gate is
  required.

### R5 — a visual task assesses the rendered visual, not its prose description · OBSERVED
- **Property:** when the objective/intent makes a map symbol, coin, picture, shape,
  color, diagram, or before/after visual the evidence source, the generated problem
  renders that evidence and the question is answerable by inspecting it. It must not
  replace the picture with text such as “a green tree icon.” Non-visual topics may stay
  text-primary.
- **Demanded by:** G1 map-symbol (`mixed`) and invention-listening (`analyze`) consumers.
- **Evidence:** `qa/topic-traces/g1-map-legends-2026-08-01.md` and
  `g1-invention-listening-2026-08-01.md` (both failed this property); the problem
  components already render `visual`/`inset` evidence above the task.
- **Probe:** eval-test Grade-1 map-symbol `mixed` and invention `analyze`; at least one
  problem in each set must carry rendered visual data, refer to that visible evidence,
  and remain answerable without decoding a prose description of the picture.

### R6 — MCQ/TF voice control keeps one viewport-gated mic · OBSERVED
- **Property:** only the active, unanswered, in-view MCQ/TF may arm voice; non-sayable
  MCQ options (KaTeX/numbers/symbols) do not arm. Tap/click remains available.
- **Demanded by:** committed knowledge-check voice pilot.
- **Evidence:** `KnowledgeCheck.tsx` `activeVoiceEligible`; MCQ/TF voice hooks;
  HUMAN-CHECKS #11/#44.
- **Probe:** existing voice unit tests/typecheck plus HUMAN-CHECKS #11/#44 for the real
  mic/viewport loop. Generator-only edits must leave component voice plumbing untouched.

### R7 — composite evaluation ids complete the K stage · OBSERVED
- **Property:** problem N submits under `${instanceId}::pN`; a knowledge-check section is
  complete only after all expected prefixed ids report. The container's fallback
  `instanceId` remains memoized.
- **Demanded by:** `KindergartenStage` and all multi-problem assessment consumers.
- **Evidence:** `KnowledgeCheck.tsx` per-problem stamp and `KindergartenStage.tsx`
  prefix/count gate.
- **Probe:** component test a two-problem check: emitted ids are `kc::p0`, `kc::p1`, and
  the stage gate stays locked after one result then unlocks after two.

### R8 — final assessment preserves precise grade and per-objective attribution · OBSERVED
- **Property:** final-assessment config carries `objectiveGrade` plus every lesson
  objective's id/text/subskill/skill/grade; the registry passes the lesson objectives to
  the KC orchestrator; the selected `objectiveId` is validated and its curriculum ids are
  stamped on the generated problem. The KC subject guess, when valid, is stamped too.
- **Demanded by:** cross-objective lesson-final assessments and submission attribution.
- **Evidence:** `flattenManifest.ts`, `coreGenerators.ts`, orchestrator validation,
  `flattenManifest.test.ts`, and the 14e handoff.
- **Probe:** flatten a numeric Grade-1 final assessment with two objectives, resolve its
  generation context, and assert `ctx.grade==='1'`; generated problems may name only the
  supplied objective ids and retain the matching subskill/skill ids.

### R9 — rich evidence and question are generated atomically · OBSERVED
- **Property:** whenever an inset/visual is planned, its schema is included in the same
  structured generation call and the question explicitly depends on it; missing required
  evidence is rejected rather than silently described or replaced with an unrelated
  fallback.
- **Demanded by:** every inset/visual consumer.
- **Evidence:** `injectInsetIntoSchema`, `buildInsetPrompt`, `extractInset`; the two G1
  modality failures show why prompt-only promises are insufficient.
- **Probe:** for every problem with planned evidence, assert the emitted `visual`/`inset`
  is present and structurally non-empty before accepting it; question/evidence coherence
  remains an eval-test semantic judgment.

### R10 — a lever never shows or names the key · OBSERVED
- **Property:** `cue_picture` shows only a generated picture of what the question is about; code withholds it
  (`cueLeak`) when a picture equals an option's emoji or appears in an option's text, when its `shows` words share a word
  or a word start with a choice (words every choice shares are exempt), when there are more than three pictures, or when the
  key is a number. `drop_far_choice` greys out a wrong, unpicked choice and never the key; the greyed choice keeps its
  place so the positions the tutor named do not shift. The `levers_on_screen` fact names the greyed choice, never the key.
  `spread_pictures` (2026-10-09) redraws the question's own runs of one repeated picture apart, one per touchable box,
  only on a choice item with a number key (`spreadLeak`: at most 20 pictures, keycaps are not pictures); boxes carry no
  number, the fact names the picture and layout but never how many, and the learner's marks are never published.
- **Demanded by:** every subject's closing check (rule #1); handoff 25.
- **Evidence:** `knowledgeCheckLevers.ts`; `knowledgeCheckLevers.test.ts` (cue table, 500 random menus, 15 saved payloads
  across math/science/literacy/social studies, K and G1-2).
- **Probe:** `npm test -- src/components/lumina/primitives/knowledgeCheckLevers.test.ts`.

### R11 — removing a choice leaves two untried choices, and is assisted work · OBSERVED
- **Property:** after `drop_far_choice` at least two choices remain that the learner has not tried; every wrong attempt
  counts as one tried choice (a spoken wrong answer does not say which), including a wrong answer not yet retried. So a
  3-choice menu offers the drop only before any wrong answer. The next attempt carries the lever (`assisted`, never
  first-response credit in `diagnosisEvidence`). User ruling 09-27.
- **Demanded by:** handoff 25; handoff 21 rule 5.
- **Evidence:** `KnowledgeCheck.levers.workspace.test.tsx` (spoken 3-choice: no drop after a wrong answer; touched
  4-choice: greyed choice cannot be touched; credit assisted).
- **Probe:** `npm test -- src/components/lumina/primitives/KnowledgeCheck.levers.workspace.test.tsx`.

### R12 — MCQ options carry a near/far tag; recall/apply may carry a picture cue · OBSERVED
- **Property:** every generated `multiple_choice` option has `distance` (`key` on the correct option, `near` or `far` on
  each wrong one), in the response schema, never rendered. At recall/apply/mixed (not KaTeX) the problem may carry
  `cue {picture, shows}`, empty for number answers and for questions about words or sentences themselves.
- **Demanded by:** R10/R11's levers.
- **Evidence:** 12/12 probe generations tagged, one sensible `far` each (`qa/eval-reports/knowledge-check-levers-2026-09-29.md`).
- **Probe:** `backend/tests/tutor_live/save_payload.py --primitive knowledge-check --mode <m> --topic <t> --grade <g>`, then the
  saved-payload block of `knowledgeCheckLevers.test.ts`.

### R13 — a symbol question offers only math symbols; a space draws inside the objective's named range · OBSERVED
- **Property:** when an MCQ key is one math symbol (`<`), every wrong option is a math symbol (`mathSymbolOptions` replaces any other glyph with an unused one, keeping its tag). An item-space check passes the objective to the space's `scopeOf`; the compare spaces (compare-numbers, compare-20/100) read a named range ("two-digit", "within 20", "teen numbers", `namedNumberRange`) and draw only inside it at every tier.
- **Demanded by:** 8.1c (far options "十", "हू"; a two-digit compare objective drew 3 vs 14).
- **Evidence:** `qa/difficulty-demo/2026-10-16/kc-compare-2digit.txt`: 12 of 12 tiered problems two-digit.
- **Probe:** `service/itemSpace/numberScope.test.ts`; `tier-probe.mjs --component knowledge-check --count 4 --topic "Compare two two-digit numbers..."`.

### R14 — an MCQ has exactly one right answer from what is said and shown · OBSERVED
- **Property:** a learner who has learned the topic can work the key out from the question, the inset/visual and the option pictures, and no other choice is as defensible. The Jev `solvable` review (`reviewKnowledgeCheck.ts`) blocks when `missing_information + several_answers >= 0.5`; `reviewAndRedraw` redraws once and drops a problem still blocking, keeping at least one problem per set. True/false is not judged (true statements scored as missing information).
- **Demanded by:** every MCQ consumer; found on K measuring ("hands long", nothing drawn) and wheel-and-axle ("more muscle", load unstated) items, KC-3.
- **Evidence:** `qa/eval-reports/knowledge-check-solvable-2026-10-17.md` (4/4 bad vs 8/8 good K cases, 33 saved MC <= 0.09). Known miss: tall-glass vs wide-bowl capacity (0.21).
- **Probe:** `reviewKnowledgeCheck.test.ts`, `generate-knowledge-check.review.test.ts`; rescore a K set's MC items with `solvable`.

## Conflicts

### C1 — R2 K picture primacy vs R3 Grade-1 independent reading — RESOLVED via band + task gate (2026-08-02)
Both consumers are right. K needs picture-primary MCQ and read-aloud everywhere; a Grade-1
reader should read short sentences and must not inherit the entire K surface. The ruling is:
use precise Grade 1 to cap reading load, and attach visual support only when the assessed
task is inherently visual. Do not widen `preReader`, the K type floor, or K chrome rules to
all Grade-1 problems.

### C2 — R4 mixed-type diversity vs R5 visual evidence — RESOLVED per problem (2026-08-02)
Mixed checks need task diversity, while a visual objective cannot be honestly assessed by a
text-only matching/description task. The ruling is per planned problem: a problem whose
evidence is inherently visual uses a visual-capable task/schema; sibling non-visual problems
keep the normal mixed palette. Do not flatten an entire Grade-1 mixed set merely because one
problem needs a picture.

## Gap requirements (close matches — the improvement queue)

### G1 — precise Grade-1 reading-load gate · BUILT 2026-08-02
- **Near-consumer:** all six Grade-1 census lessons; severe in invention `analyze`.
- **Resolution:** the registry now passes canonical `ctx.grade`; Grade 1 has hard prompt and
  response-schema bounds for stems/options and every non-MCQ problem shape. Live `analyze`
  retained comparison thinking with a 13-word stem and four short options.
- **Path:** generator grade consumption → `/eval-fix` + `/reader-fit --fix`.
- **Relation to R-series:** repairs R3 under C1; no tier ceiling.

### G2 — schema-backed visual support for visual Grade-1 tasks · BUILT 2026-08-02
- **Near-consumer:** map-symbol `mixed` and invention `analyze` census failures.
- **Resolution:** the plan carries one of two bounded existing visual types; the MCQ schema
  atomically requires flat visual fields and reconstructs `ObjectCollection` or
  `ComparisonPanel`, rejecting omitted evidence. A code-owned Grade-1 task gate catches
  visual topics and the prior text-column matching failure without flattening nonvisual
  siblings. K continues to use its separate emoji-option surface.
- **Path:** reuse bounded existing visual primitives in the orchestrator and per-question
  schema, with a visual-task gate → `/eval-fix`; avoid a free-form image URL/base64 field.
- **Relation to R-series:** builds R5/R9 under C1/C2.

### G3 — true/false PRE surface parity · OPEN
- **Near-consumer:** K/PRE `true_false`, already allowed by the type floor.
- **Shortfall:** the container forwards PRE props but TrueFalseProblem still lacks the MCQ
  picture/read-aloud/chrome branch.
- **Path:** component band gate → `/reader-fit --fix`.
- **Relation to R-series:** completes R2; explicitly outside reader-fit 14f.

## Catalog projection

- **description:** materially faithful as a broad type inventory, but “scenario, short
  answer” are listed while the live orchestrator palette does not plan them. No edit in this
  derivation; changing catalog prose can re-route lessons.
- **constraints:** “Typically one per exhibit, at the end” is faithful.
- **evalModes:** cognitive identities are faithful. `analyze`/`evaluate` descriptions mention
  long/multi-step/4–5-option realizations without stating the grade-precedence rule captured
  by R3. Keep code-side grade precedence; a future projection may sharpen the prose after
  runtime verification.

## Changelog

- 2026-10-26 — **onto its boss (COMPATIBLE; boss migration, user 10-26).** `knowledgeCheck.card.ts` + `knowledgeCheck.boss.ts`:
  every Bloom mode is wired by step (`said`, `touched`, `said_or_worked`, `worked`; the scene's `kind`). Each spoken key is a
  `SpokenKey` (same accepted forms and signature misses as before); levers are one lever set (R10/R11 unchanged, same
  three levers, same guards); Pip is the shared runner's. Deleted: `adapters/knowledgeCheckLive.ts`, the DI_PORTS row, the
  scripted cues and judging contracts in `knowledgeCheckScript.ts`, the catalog `tutoring` block, and
  `KnowledgeCheckTapFlow.tsx` (it rendered only for an empty set; an empty set now shows an empty panel). **R2 holds:** the K
  read-aloud of the question and every choice is the rotation doctrine plus the pre-reader scene constraint. **Changed:** an
  on-screen multiple-choice problem whose stem says its answer (class 11) no longer takes a spoken answer; it is worked on
  screen only, because a spoken answer there is an echo of the ask (`askLeaks`). The 10-12 ruling still holds for every
  other on-screen multiple-choice or true/false problem. R7/R8 unchanged.
- 2026-10-17 — **one right answer (COMPATIBLE; KC-3).** New `solvable` Jev review on MCQs; a problem still blocking after its redraw is dropped (set keeps >= 1). K prompt: the answer follows from what the child knows or sees, "which needs more" names every condition, the option emoji shows that thing. R2 holds (types, pictures, read-aloud unchanged); R10-R12 untouched; R14 added. Emoji-label fidelity measured and not shipped (KC-4).
- 2026-10-15 — **K answerable from the screen (COMPATIBLE; closes the MC half of G3's phantom-visual class).** `preReaderEvidence.ts` runs on every pre-reader MC/TF (orchestrated and direct paths): a stem about a picture, group or count with nothing drawn is redrawn once (a count with an `arrangement` inset) and dropped if still unanswerable; with a set drawn, code draws it to the MC key and requires exactly one option to name it, and a TF "There are N" key must match it; two options sharing the answer's first sound (word-library phones) or a question stating the number answer are redrawn. The K planner may now choose `arrangement`. R2 holds (types and option pictures unchanged; the arrangement is an existing K stimulus inset); R1 strengthened. Fraction item space: `scopeOf` keeps an unlike-denominators objective unlike. Probe runs `qa/difficulty-demo/2026-10-15/`.
- 2026-10-14 — **requested difficulty for generated (non-item-space) problems (COMPATIBLE).** `config.difficulty` now reaches the orchestrator (every planned problem at that tier, briefs written to it) and each per-type writer (`knowledgeCheckTier.ts`: a per-subject task ladder, plus a shape ramp for blanks / pairs / categories+items / steps / near-vs-far options held to the grade bounds; code stamps the tier and logs shape misses). R3 holds (the tier section sits after the grade section and says grade wins; Grade-1 shapes do not ramp); R4 holds (Bloom pin unchanged, the tier sets how hard, not the kind); R12 holds (one `far` option kept at every tier once there are two wrong options). R1 strengthened: duplicate MC option ids are re-lettered and the key follows the `distance: key` tag (a K draw had "A" on Water and Rocks). Probe `scripts/difficulty-lab/kc-subject-tier-probe.mjs` (`qa/difficulty-demo/2026-10-14/kc-subjects-REPORT.md`).
- 2026-10-13 — second item space registered: `mult-div-facts` (products, missing factors, quotients within 100). No KC change; the item-space path picks it up. Probe `kc-tier-wiring-probe.mjs --objective "Multiply and divide within 100" --grade 3` (`qa/difficulty-demo/2026-10-13/kc-multdiv-probe.txt`): easy ×2/5/10 and small ties, hard both factors 6-9 and inverse forms, 0 plain-question fallbacks; the 2-digit × 1-digit control keeps the orchestrator. The demo's prompt path gave "7 × 8" 6 of 6 at recall.
- 2026-08-02 — derived (initial) as reader-fit 14f's required contract-first step.
  9 requirements, 2 conflicts resolved by band/task gates, 3 gaps (G1/G2 queued in 14f;
  G3 remains the separate PRE true/false follow-up).
- 2026-08-02 — reader-fit 14f implemented. G1/G2 built; `/primitive-contract --check`
  **COMPATIBLE**. Real-Gemini `analyze` G1, map `mixed`, and K regression passed; both failing
  census topics replayed clean. G3 remains open and out of scope.
- 2026-08-18 — categorization surface: drag-batch → MICROSTEP (one item at a time, tap the
  group, per-item verdict; one tap per item, missed items land in the correct group marked ✗).
  Aggregate submission byte-compatible (`CategorizationActivityMetrics`, single submit), so
  R1/R7/R8 hold unchanged; R4's completability improves (no HTML5 drag → works on touch).
  Manual R-sweep only, no `--check` run; jsdom pins in
  `CategorizationActivityProblem.microstep.test.tsx`, browser walk = HUMAN-CHECKS #109.
  Plan of record incl. the slice-2 judged-loop port: `qa/di/BACKLOG.md` item 23.
- 2026-08-18 (later) — **DI port (item 23 slice 2): the judged loop is the primary surface.**
  `KnowledgeCheck.tsx` forks all-or-nothing: judged (runner-owned, spoken-first, per-problem
  evaluation bridges keep `::pN`) vs. the extracted `KnowledgeCheckTapFlow.tsx` (DI off).
  **R6 RE-BASED, not forked:** the interim MCQ/TF voice chrome (`multipleChoiceVoiceReady`,
  `useVoiceChoice`, viewport gate) is deleted; what R6 protected survives structurally — the
  single-mic invariant is the runner's (one judged session owns the one mic), and the
  sayability fork is `choiceSpokenReason` in `knowledgeCheckScript.ts` (unsayable draws
  become an honest tap item, `manipulation`). R2's PRE read-aloud beat survives on the tap
  surface; in judged mode the tutor's scripted ask IS the read-aloud (G3 closes in the
  strong form for judged sessions). R7/R8: unchanged shape via the bridges. Machine gates +
  3-probe live build green; headless drive + mic row #111 owed. `qa/di/BACKLOG.md` item 23.
- 2026-09-05 — **KC REDESIGN P0–P3 pilot (lesson-bench BACKLOG item 25; di item 23 slice 3).**
  Design: `qa/HANDOFF-knowledge-check-redesign-2026-09-05.md`. **R2 FORKED, not broken.** The
  K floor was "MCQ/TF only, picture options, no on-screen stimulus"; it now reads **"K = the
  picture-primary MCQ/TF surface for orchestrated problems, PLUS `production` items over a K
  stimulus inset"** — a `production` problem (`kind: say_it | point_to | how_many`) shows a
  `number-sentence`, `arrangement` or `glyph-card` the child names, counts, or points at. It
  is K-capable by construction (no reading; the oracle's PRE floor admits it; the tap surface
  `ProductionProblem.tsx` renders the shipped fallback menu picture-primary with the K
  read-aloud beat). **R1** extends: `correctOptionId` resolves AND `expectedAnswer` is
  non-empty AND a `point_to` target resolves to a token that equals `correctOptionId` (oracle
  `checkProduction`). **R4/R8** unchanged: production items carry `objectiveId`/subskill ids
  from the slot; the Bloom pin still reaches the orchestrator for legacy slots. **R9** extends:
  a production item's stimulus is code-built and leak-checked (`findInsetAnswerLeaks`, one
  rule per inset type) both in the generator and again at the runtime build gate. **NEW
  structural rule (P3):** with lesson objectives the plan is SET-SIZED in code
  (`knowledgeCheckPlan.ts`: ≥2 slots per objective, one per named element, K budget 8 that
  drops generic angles first and never a named element); the curator `count` is a hint and
  the delta is logged. Insets: the two schema/guidance copies are ONE module
  (`service/insets/`, item 17 P1 debt closed); annotated-example imports the shim. Gates:
  tsc 770 = baseline, `typecheck:lumina` 0, vitest 844 (new: namedSet, plan, leaks, production
  generator, production di-script incl. shared pack gates + catalog contract), runtime probe
  `scripts/probe-kc-redesign.mjs` (live generator → oracle → script gate → coverage judge on
  the five KC-only packages; results in `qa/eval-reports/knowledge-check-redesign-2026-09-05.*`).
  **Owed:** browser walk of the three renderers + `point_to` gesture on the judged surface
  (HUMAN-CHECKS), headless `--di` drive of a production set, P4 kinds (`picture-scene`,
  `spoken-cue`, `read_it`, `sort_one`, `which_reason`), P5 journey adapter + β per kind.
- 2026-09-26 — **Workspace rollout C8: the judged surface runs only on the teaching workspace.**
  Runner-era wording re-based, not forked: "its own affirmation is the advance" protected one
  progression owner and no unearned credit; on the workspace the observer's committed outcome
  advances and JEV refuses unearned credit. The judging contracts' accepted short forms and
  signature misses moved into each item's `expectedAnswer` (`knowledgeCheckWorkspace.ts`);
  `choice_tap` and `point_to` are checked in code and publish no key. **R7/R8 unchanged:** the
  per-problem bridges still submit `${instanceId}::pN` (workspace test: three problems, three
  submissions). **R2:** the K read-aloud of the question and every choice is now a guidance and
  scene-fact instruction to the tutor. **Fork:** a set whose every problem yields an item binds
  the workspace (the adapter's `validate` mirrors `judgedViable`); any other set stays
  `KnowledgeCheckTapFlow`. The render-time microphone probe is gone (the runtime owns the mic), so
  a device without `getUserMedia` no longer falls back to the tap flow. The "Say that again"
  button and mic panel are gone. Smoke: merged three-problem K set `--audio` PASS. Report:
  `qa/tutor-reports/workspace-rollout-C8-2026-09-26.md`.
- 2026-09-27 — handoff 19 (shared runtime, `/add-live-tutor-tools`): the workspace reads the eval mode from the wrapper's lesson pin, not a mode rebuilt in this primitive (slice 1), and publishes the scene after every render, so the scene setter drops its publish call and default fields (slice 3). Wiring only: no content, check, miss, verdict or tutor input changed; the sweep over saved payloads (J1-J8) and this primitive's tests pass. Compatible: no requirement changed.
- 2026-09-27 — handoff 20 A5 (`/add-support-tiers`, misses): the two tapped kinds name what a wrong tap shows (`knowledgeCheckMiss` in `knowledgeCheckWorkspace.ts`: a numeric choice `one_less`/`one_more`/`other_number`, any other choice `other_choice` because generated options record no reason; point_to `sign_token`/`other_number_token`), listed on all four modes in the catalog `teachingWorkspace.misses`. Verdicts, the response text and every spoken kind are unchanged. Compatible: no requirement changed.
- 2026-09-29 — handoff 25 (`/add-support-tiers`): refreshed; R10-R12 added. Levers `cue_picture` (help) and
  `drop_far_choice` (on-item simplify) on `choice`/`choice_tap`; every other kind declares none and its misses are catalog
  `unanswered` with the reason. Generator adds the option `distance` tag and the recall/apply cue. R1 (keys resolve), R2 (K
  picture menu, read-aloud), R4, R7/R8 (`::pN` bridges, test green) unchanged: the drop greys a choice in place, removes
  nothing from the payload, and changes no check or submission. `--check` **COMPATIBLE**
  (`qa/primitive-contracts/knowledge-check-check-2026-09-29.md`).
- 2026-09-29 — handoff 28 row 1, KC-UB (`/eval-fix`): more generated sets reach the workspace. The judged build now reads the
  generator's `[blank_N]` marker, and the class-11 stem rule skips a quoted sentence that holds every choice. Grades 2-5 get a
  20-word read-aloud stem bound (R3's direction; Grade 1 keeps 16), and each K-5 problem the workspace cannot ask is redrawn
  once. R1/R2/R7/R8/R10-R12 untouched; R4 identities held in the probe (analyze = why/predict, evaluate = judge).
  `--check` **COMPATIBLE** (`qa/primitive-contracts/knowledge-check-check-2026-09-29.md`, second section). Probe 9/9 sets.
- 2026-10-06 — per-problem fallback (user ruling 10-06). The all-or-nothing fork is gone: a problem with no spoken item
  is one `on_screen` item, its own problem surface rendered inside the session with `localOnly` (the session's `::pN`
  bridge is the only submitter), its check the gesture verdict, remounted fresh on retry. The tap flow renders only for an
  empty set. The 2026-09-29 generator half (Grade 2-5 stem bound and the one redraw) is reverted; the `[blank_N]` reader
  and the quoted-sentence exemption stay. R7/R8 hold (one record per problem, pinned in
  `KnowledgeCheck.on-screen.test.tsx`). Six saved Grade K-2 sets of one topic: 2/6 -> 6/6 on the workspace.
- 2026-10-06 (later) — Jev set review (`service/knowledge-check/reviewKnowledgeCheck.ts`): after generation, Jev judges each
  orchestrated problem (gives the answer away, evidence agrees, repeats an earlier problem, a wrong answer is tempting);
  code fails a problem on the calibrated cuts and redraws it once with the reviewer's notes, keeping the redraw unless it
  reviews worse. Without Jev the set ships as generated. Calibration 62/64 against hand labels
  (`qa/eval-reports/knowledge-check-jev-review/`). Production items are not reviewed. No requirement changed.
- 2026-10-09 — `spread_pictures` help lever (J12 gap `knowledge-check.recall` p0-mct). R10 extended; R11 unchanged (the
  drop guard is untouched, the new lever answers the count misses where the drop cannot be offered). R1-R9 untouched:
  render-only addition behind a pull, no generator or checker change.
- 2026-10-12 — **spoken answers on `on_screen` items (user ruling 10-12; changes R6/C8).** A multiple-choice or
  true/false problem worked on screen now also takes its answer said aloud: `onScreenItem` records a `spokenKey`, the
  assignment is a speech item with `acceptsGesture`, and its `expectedAnswer` names the key and the other choices. The
  problem surface still checks a gesture, and a checked gesture ends the pending spoken answer. Sequencing keeps
  gesture-only. Before: C8's "touched items publish no key" covered `on_screen`, so a spoken "wet sand" was praised four
  times and never credited (pulse check 2026-10-13, p7-screen). The scene fact and the ask ("Tell me, or show me on the
  screen.") say either answers it; a gesture-only `on_screen` item's fact says a spoken answer is not recorded. R7/R8
  hold (one `::pN` record per problem; `KnowledgeCheck.on-screen.test.tsx` adds the spoken case).
- 2026-10-13 — **item-space problems at a requested difficulty (COMPATIBLE).** When `config.difficulty`
  (easy/medium/hard) is set, the check spans at most one objective, the learner reads, the pin is
  absent or `recall`/`apply`, and the objective is an item-space strand (`service/itemSpace`, today only
  `add-sub-20`), code picks every problem in the tier's beta band, computes the answer and the near/far options, and
  the LLM writes only the question and rationale (`itemSpaceProblems.ts`). R1 holds by construction (the key is one of
  the built options); R2 holds (pre-readers keep the generated path); R4 holds (`analyze`/`evaluate` pins keep it);
  R8 holds (the one objective's ids are stamped on every problem); R12 holds (`distance` on every option, at least one
  `far`). Before this, the registry never passed `config.difficulty` to knowledge-check, so a lesson tier changed
  nothing. Probe `scripts/difficulty-lab/kc-tier-wiring-probe.mjs`.
- 2026-12-26 — **picture questions about a thing's parts (COMPATIBLE; one thing so far, the excavator).** A Grade 1-5 check
  at `recall`/`apply` on a thing listed in `things/partQuestions.ts` gets one question per matching objective (two at most)
  answered by touching the part on our drawing, in place of one written question. Code builds the question and the key; no
  model is called. It is a `multiple_choice` with `visual.type: 'part-picture'`, asked as `choice_tap`. R1 and R12 hold by
  construction; R2 holds (never at K/PRE); R4 holds (never at `analyze`/`evaluate`); R8 holds (the objective's ids are
  stamped). R10/R11: the only lever is the drop, and it greys the letter. The parts' names are on screen only after credit.
  A medium or hard request keeps its written questions.
