# Contract: comparison-builder

- **Derived:** 2026-07-16 · evidence window: reader-fit 2026-07-14/07-16 (Pulse walk), eval-reports 2026-03/06, topic-fidelity 2026-06-28, oracle registry, git log through `7cb5e5f`
- **Component:** `src/components/lumina/primitives/visual-primitives/math/ComparisonBuilder.tsx` · **Generator:** `src/components/lumina/service/math/generate-comparison-builder.ts` · **Catalog:** `service/manifest/catalog/math.ts:2110`
- **Status:** ACTIVE (static derivation — no live census this run; refresh with `--census K` when the dev server is up)

## Consumers (blast radius)

| Consumer (skill/band/topic family) | Channel | Evidence | Last seen |
|---|---|---|---|
| K PRE band — compare_groups ("count/tell number of objects up to 5/10") | reader-fit + live `--lesson` | `qa/reader-fit/comparison-builder-PRE-2026-07-14.md`; Pulse 2026-07-16 | 2026-07-16 |
| K PRE band — one_more_less, compare_numbers, order (same K math census) | reader-fit BACKLOG 2b | `BACKLOG.md` item 2b | 2026-07-16 |
| Grade-1 (EMERGING+) — all four modes, text-button answer surface | catalog `constraints` (1-20) + code (`gradeBand==='1'`) | component `renderCompareGroups` non-K branch | ongoing |
| Support-tier axis (config.difficulty easy/medium/hard) | structural-difficulty campaign | `1c3e774`; generator `resolveSupportStructure`/`resolveProblemShape` | 2026-07 |
| Misconception loop (primitive-scope) | misconception loop | `74a09f9`; `misconceptionScope: 'primitive'` + `DiagnosisEvidence` | 2026-07 |
| Oracle (content-contract QA) | oracle registry | `service/qa/oracles/comparison-builder.ts` | 2026-07 |

## Requirements

### R1 — compare-groups K answer surface is picture-primary tap=choose · OBSERVED
- **Property:** At `gradeBand==='K'`, compare-groups presents the two group PICTURES + a middle "=" as the tappable answer surface. No "More/Fewer/The Same" text buttons, no Check button; one tap both selects and evaluates. Grade-1 keeps text buttons + Check.
- **Demanded by:** K PRE compare_groups (reader-fit item 1b / 2 fix).
- **Evidence:** `comparison-builder-PRE-2026-07-14.md` Audit C rules 2/3/8 → PASS after fix; `ComparisonBuilder.reader-fit.test.tsx` 5/5.
- **Probe:** jsdom `ComparisonBuilder.reader-fit.test.tsx` — no text/Check buttons at K; tap-left(more)/tap-right(less)/tap-`=`(equal) auto-complete; wrong tap does not complete.

### R2 — the tutor is handed a question that names the specific comparison · OBSERVED (re-based 2026-10-19)
- **Property:** Each item's task is the boss's ask (`comparisonAsk`), built in code by type and band: K "Which group has more, the left group or the right group? Or do they have the same?", "Which number is bigger, a or b? Or are they the same?"; Grade 1 "Does the left group have more, fewer, or the same as the right group?", "Which sign goes between a and b: greater than, less than, or equal to?"; one more / one less names the target and the direction, and a pair names both alike; order names the direction. The doctrine has the tutor read the ask and every label aloud for a non-reader. No ask says its answer (`askLeaks` on `validate`; menu asks say every choice).
- **Demanded by:** all K PRE modes (live K failure 2026-07-13).
- **Evidence:** was the catalog `aiDirectives` ORIENT/DISAMBIGUATE block on the scripted path (live `--lesson` 3/3 PASS, `qa/tutor-reports/comparison-builder-live-lesson-2026-07-14.md`); the block and the K DISAMBIGUATE cue went with the scripted path (boss slice 2026-10-19).
- **Probe:** `ComparisonBuilder.workspace.test.tsx` and `__tests__/ComparisonBuilder.reader-fit.test.tsx` (the task is the ask; a pair's ask names one more and one less); `boss.test.ts` askLeaks over the saved payloads.

### R3 — nothing the tutor is handed to say states the answer · OBSERVED (re-based 2026-10-19)
- **Property:** The catalog `tutoring` block is gone (bound sessions send `tutoring: null`). What the tutor reads is the ask (never the answer, `askLeaks`), the scene facts (no key: counts only once the screen shows them, never the sorted order or target +/- 1) and the lever facts. The key reaches the tutor only as the judging key of a spoken item.
- **Demanded by:** all consumers (pedagogy rule #1).
- **Evidence:** was the answer-free scaffold (`comparison-builder-PRE-2026-07-14.md` Audit B).
- **Probe:** `ComparisonBuilder.workspace.test.tsx` (no key in the demand), journey sweep J3.

### R4 — correctAnswer/correctSymbol computed from the actual quantities (code, never LLM) · OBSERVED
- **Property:** compare-groups `correctAnswer` and compare-numbers `correctSymbol` are recomputed in the generator from `leftGroup/rightGroup` counts and `leftNumber/rightNumber`. order ships no key (component sorts); one-more-one-less answer = target±1. No stored relation may disagree with its quantities.
- **Demanded by:** oracle (answer-key-desync), all consumers.
- **Evidence:** generator per-type validation (`generate-comparison-builder.ts:641`); `service/qa/oracles/comparison-builder.ts` independence rule.
- **Probe:** `/oracle-test comparison-builder` — answer-key-desync 0 across draws.

### R5 — support tier (config.difficulty) drives scaffolding withdrawal + structural shape, NOT magnitude · OBSERVED
- **Property:** `difficulty` easy/medium/hard withdraws on-screen aids (count badges and correspondence lines — both shown only after answering, never during the solve — alligator mnemonic, number-line target marker, slot hints) and hardens structure (count-gap, digit-overlap, ask breadth, sort direction) within the SAME number band (K→10, 1→20). A harder tier never means bigger numbers. Data fields: `showCountBadges`, `correspondenceMode`, `useAlligatorMnemonic`, `showTargetMarker`, `showSlotHints`, `supportTier`.
- **Demanded by:** support-tier / structural-difficulty axis.
- **Evidence:** `1c3e774`; generator `resolveSupportStructure`/`resolveProblemShape`.
- **Probe:** generator draws per tier — magnitude band constant; withdrawal flags flip per tier.

### R6 — mastery-over-demo + evaluation submission · OBSERVED
- **Property:** ≥3 challenges per session (per-mode COUNT_BY_MODE = 5); evaluation submits via `useChallengeProgress` on completion with per-type accuracy metrics + a `DiagnosisEvidence` packet on failed sessions.
- **Demanded by:** oracle (schema ≥3), misconception loop, IRT.
- **Evidence:** oracle schema check; `advanceToNextChallenge` submit; `noteWrongAnswer` log.
- **Probe:** `/oracle-test` schema 0; jsdom completion reaches Next/submit.

### R7 — grade band is a CEILING; instruction never leaks the answer · OBSERVED
- **Property:** Generated numbers/counts stay within the grade band (K 1-10, G1 1-20); the instruction text names no answer (more/less/=, the sorted order).
- **Demanded by:** oracle (scope), grade-fidelity, pedagogy rule #1.
- **Evidence:** generator `maxNumber` clamps; prompt "Do NOT name or hint at any answer"; oracle scope check.
- **Probe:** `/oracle-test` scope 0; `/eval-test @ K` no leak.


### R8 — order: code picks the sets and writes the instruction · OBSERVED
- **Property:** order sets are chosen in code (`orderSets`) inside the objective's range (`resolveScopeRange`, up to 100 at grade 1; it was clamped to 20), 3 numbers at K and 4 otherwise at every tier, shown shuffled and never already sorted. The tier sets how close the numbers are: easy every neighbouring pair at least span/(size+1) apart, medium 2 or more, hard a pair 1 apart (and two in one ten above 10). The instruction is code's and names the card's direction.
- **Demanded by:** 8.1b (sets converged; the tier changed only direction) and the 10-16 probe (a model instruction said "greatest to least" on an ascending card).
- **Probe:** `service/math/orderSets.test.ts`; `tier-probe.mjs --component comparison-builder --mode order`.
### R8 — compare-groups counts are code-rolled, distinct, and include an equal case · OBSERVED
- **Property:** The two group counts come from a pool rolled in code per generation and injected into the prompt — never invented by the model. Magnitude stays inside the range the OBJECTIVE names — resolved through the shared Tier-2 micro-call (`resolveScopeRange`, `{min,max}` schema over topic/intent/objective) with the grade band as the OUTER ceiling (K 1-10, G1 1-20); a lesson that names no range keeps the band. The gap comes from the tier (R5), refitted downward when a window is too narrow to supply a session's worth of distinct pairs, so the two axes stay separate and scope outranks structure. Every session includes at least one equal pair wherever the tier allows one (withheld at `hard`, which excludes gap=0 by contract), orientation is rolled so the key is not "more" every time, and no two comparisons in a session use the same pair of counts — a repeat is reassigned to an unused pooled pair. The grade band itself comes from `config.gradeBand` → `ctx.grade` → grade prose, never from the model.
- **Demanded by:** K `COUNT001-03-A` + `MEAS001-02-B` (atlas finding CB-4: the same five comparisons — 5v1, 1v4, 3v3, 1v5 — across two objectives and two draws, only the objectType changing).
- **Evidence:** `generate-comparison-builder.ts` (`buildCountPairPool`, `pickUnusedPair`, the distinct-problem gate); `generate-comparison-builder.variety.test.ts` 7/7; five live `eval-test` draws 5/5 distinct each.
- **Probe:** two `/api/lumina/eval-test?componentId=comparison-builder&evalMode=compare_groups&grade=K` draws — pairs differ between draws, one equal case per session, every count inside the objective's range (the band when it names none).

### R9 — in-item levers on every mode state no answer · OBSERVED (2026-09-28)
- **Property:** each mode publishes help and simplify levers, one lever set (`comparisonBuilderLevers.ts`): compare_groups `model_match` (model: a pair the item does not use, matched, extras ringed; when it comes is the set's `support` fact by the lesson's tier: easy before the try, medium after a miss, hard never before a try. Until 2026-10-19 easy started with it drawn), `tap_count` (the learner's own taps counted; a tap never answers), `far_groups`; compare_numbers `quantity_marks`, `far_numbers`; order `slot_steps` (heights only), `quantity_marks`, `three_far` (never a subset of the item's numbers); one_more_less `learner_hops` (0 on the target, counts only up to the learner's pick), `single_small`. A simplify item has its own id, a recomputed key, no number of the item's, is ungraded, and returns to the full item. Every catalog miss is answered (J9).
- **Demanded by:** handoff 21 M2 (lever class compare and order).
- **Evidence:** `comparisonBuilderLevers.test.ts` 27, `ComparisonBuilder.levers.workspace.test.tsx` 7, sweep J1-J9 on all four payloads, replay 4 x 5 clean.
- **Probe:** those two test files; `journeySweep -t comparison-builder`.

### R10 — compare-numbers and one-more-one-less take their numbers from code at a tier (item space) · OBSERVED (2026-10-14)
- **compare-numbers:** the numerals' range is the objective's (`resolveScopeRange`, ceiling K 10, grade 1 100; 1.NBT.3 compares two-digit numbers), not the 20 group band; R7's grade-1 1-20 still holds for groups, order and one-more-one-less. With `config.difficulty` and no remediation focus, every compare-numbers card's pair comes from the `compare-numbers` space in that window (`tierPick` thirds: no pair reaches the hard band), at most one equal pair per session, both symbols in a session; R5's digit-overlap lever does not run on these cards; an instruction that names a number is replaced. Each card carries `itemSpace` {space, structure, beta}, never rendered or sent to the tutor. R4 holds (symbol from the pair).
- **one-more-one-less:** with a tier, code picks the targets (`comparisonBuilderTargets.ts`): ranked by crossing a decade in the asked direction, then teens; each tier takes its `tierWindow`; hard holds a crossing. R5's `askFor` lever still runs.
- **Fallback:** when both generation attempts fail, the session is `instanceCount` code-built cards of the pinned mode, not one card (R6).
- **Probe:** `service/itemSpace/compareNumbers.test.ts`, `service/math/comparisonBuilderTargets.test.ts`, `scripts/difficulty-lab/tier-probe.mjs --component comparison-builder`; oracle numeral ceiling 100 at grade 1.

### R11 — at K the numeral range is the lesson's, 1-10 only as the default · OBSERVED (NEW 2026-11-11)
- **Property:** compare-numbers and order at `gradeBand==='K'` read their window through the shared `resolveObjectiveRange` (`service/objectiveNumberWindow.ts`), bounded by what the primitive draws (1-100), not by the band. A lesson that names no range gets null and keeps 1-10 byte for byte; a K lesson that names "11-20" gets pairs and sets inside 11-20. An untiered compare-numbers card the model wrote outside a named window is re-picked in code from the `compare-numbers` space inside it (clamping 3 vs 5 into 11-20 gave 11 vs 11), and the prompt is told the window. Grade 1 keeps `resolveScopeRange` with the 100 ceiling (R10).
- **Demanded by:** K `COUNT001-03-G` "compare two numbers between 11-20" (math-k audit 2026-11-10: every teen pair became 10 vs 10).
- **Probe:** `service/math/generate-comparison-builder.objectiveRange.test.ts` (resolver mocked: 11-20 untiered/easy/hard, no scope stays 1-10, order both ways); eval-test `compare_numbers` at K on a COUNT001-03-G objective.

## Conflicts

_None open._ (2026-07-16 chrome band-gate is COMPATIBLE — see changelog.)

## Gap requirements (close matches — the improvement queue)

### G1 — one_more_less / compare_numbers / order @ PRE not yet reader-fit complete · BUILT 2026-07-20 (item 2b tail)
- **Near-consumer:** K math census routes these three modes at K, but only compare_groups has the full PRE band-gate (Audit C). one_more_less shows up to 21 number cells (rule-4 load); order shows a direction badge text; compare_numbers shows the `< > =` symbol read.
- **Shortfall:** each needs its own tap/picture-primary pass + a symmetric DISAMBIGUATE (one_more_less voices "one more" but not "one less" — Pulse 2026-07-16).
- **Path:** band gate (component) + catalog directive → `/reader-fit --fix comparison-builder`.
- **Relation to R-series:** extends R1/R2 to the other three modes; no conflict.
- **Built (2026-07-20):** compare_numbers @ K → tap the BIGGER numeral + middle "=" (K.CC.C.7 compare-written-numerals; no `< > =` buttons, no alligator, no Check); order @ K → wordless graduated-bar direction cue (text badge Grade-1 only); one_more_less @ K → 5-cell window centered on the target (down from up to 21) + wordless ⬆/⬇ row headers + tap=choose. Rule-5: wrong taps shake the touched object (group/numeral/cell), text card hidden at K (SFX + spoken hint carry it). Report: `qa/reader-fit/comparison-builder-PRE-2b-tail-2026-07-20.md`.

## Catalog projection

- **description:** faithful as of 2026-07-16 ("four challenge types… ESSENTIAL for K-1 math"). No change.
- **constraints:** faithful (1-20, groups ≤10, order 3-5). No change.
- **evalModes:** faithful (compare_groups/one_more_less/compare_numbers/order with betas). No change.

## Changelog

- 2026-11-11 — R11 added (math-k audit, K caps class finding). R7 amended: the K 1-10 numeral band is the default for compare-numbers and order, not a ceiling, when the lesson names a range; groups and one-more-one-less keep it. Assessed **COMPATIBLE**: R4 keys recomputed from the shipped pair, R5 tier axis unchanged (the tier still never widens magnitude; only the lesson's words do), R8 group pool and R10 grade-1 path untouched, R1-R3 K presentation and asks unchanged.

- 2026-10-19 — boss slice (`comparisonBuilder.card.ts` + `.boss.ts`, spokenBoss): compare_groups, one_more_less and compare_numbers are `SAY_OR_SHOW`, order a `board` the activity checks; an order and a one-more-and-one-less pair have no key and play through `show`. The key is a `SpokenKey` (menu keys on the comparison asks, the number on a single one more / one less); the ask is built in code by band. Scripted path, `useLuminaAI` cues, the K Read-me button and DISAMBIGUATE beat, the tool-lab runtime hook, hand Pip and the catalog `tutoring` block deleted. R2 and R3 re-based onto the boss (above); R9 amended: easy no longer starts with `model_match` drawn, the support fact has the tutor pull it before the try. Assessed **COMPATIBLE**: R1 K tap surface, R4 keys, R5 tier aids, R6 submission, R7-R8 and R10 unchanged; the reader-fit assertions moved onto bound mounts (`__tests__/ComparisonBuilder.reader-fit.test.tsx`).
- 2026-10-13 — spoken answers beside the tap (ROLLOUT.md VB-1): compare_groups, compare_numbers and a single one-more / one-less are spoken items with `acceptsGesture`; `expectedAnswer` names the relation or number and JEV credits only from the tutor's feedback against it. Order and a one-more-and-one-less pair stay tap-only with no key. Scene facts still state no answer. Assessed **COMPATIBLE**: no requirement pinned gesture-only; R1 tap surface, R4 keys and R9 levers unchanged. Probe `tutor-verdict-probe.mjs --compare` 30/30, false credit 0.
- 2026-09-28 — R9 added (`/add-support-tiers`, handoff 21 M2): levers on all four modes. Assessed **COMPATIBLE**: R1 K tap surface unchanged (the `tap_count` targets stop their own click and exist only while pulled); R4 keys untouched and every simplify key recomputed; R5 tier axis unchanged, easy's aid is now the `model_match` starting position; R8 pool untouched. The one_more_less cells gained a row-scoped accessible name ("one more 9") when both rows show, which closes journey row SW-5.
- 2026-09-28 — `/eval-fix` LEV-CB-1: nothing on the compare-groups screen states the answer during the solve. R5 AMENDED: the tier no longer turns correspondence lines on during the solve (easy was `live`: the leftovers showed the side with more) and the Grade-1 count badges show only after the item is answered (two printed totals make it a numeral comparison). Lines and badges remain as the post-answer reveal; `hard` still withholds both and scatters. The easy prompt and tutor tier lines no longer permit naming the side with more (or, for order, the first number). Assessed **COMPATIBLE**: R1 tap surface unchanged; R4/R7/R8 generator numbers untouched; R5's structural axis (gap, overlap, breadth, direction) unchanged — only the on-screen aids that stated the answer moved to after answering; the support they gave returns as levers (`match_pairs`, `tap_count`). Tests: `ComparisonBuilder.reader-fit.test.tsx` 30/30 (one on the saved K easy payload that shipped `live`).
- 2026-09-09 — R8 AMENDED for atlas CB-5 (`/eval-fix`): the pooled counts now sit inside
  the range the objective names, not just the grade band. The 09-09 K redraw found
  COUNT001-03-A and MEAS001-02-B ("groups of UP TO 5") shipping 5v9, 10v4, 3v8 — the pool
  was anchored on the band and nothing read the objective. The window comes from the
  SHARED `resolveScopeRange` micro-call (not a regex — [[schema-over-regex-and-prompt]]
  rule 1; it reads the 6-10 FLOOR in COUNT001-03-B that a ceiling-only parse cannot), and
  the band remains the outer clamp, so a lesson naming no range is byte-identical to
  before. Assessed **COMPATIBLE**: R4 still recomputes every key from the shipped counts;
  R7's band ceiling is unchanged and now strengthened by a tighter objective clamp; R6
  counts untouched. The ONE tension is R5 — a window narrower than the tier's gap (1-5
  holds three pairs three-or-more apart, one short of a five-challenge session) now
  relaxes the GAP rather than the window, because leaving the window would break both the
  objective and "N challenges = N problems". Magnitude never widens for a tier, which is
  what R5 exists to protect. Verified on real generations (vite module-runner drive, the
  dev server being wedged by another session): A ×2 + MEAS 1-5, B easy+medium 6-10, all
  5/5 distinct with an equal case, no-window K still 1-10. 14/14 focused tests,
  `typecheck:lumina` clean for this file.
- 2026-09-08 — R8 added for atlas CB-4 via `/add-number-pool-service` (counts pooled
  in code, one guaranteed equal case, repeats reassigned). Assessed **COMPATIBLE**:
  R4 still recomputes every answer from the shipped counts, R5's tier levers are
  unchanged and the gap-enforcement pass now LEAVES a gap that already satisfies the
  tier (it used to pin every gap to the maximum, which was itself throwing away
  variety), R6 counts are untouched, R7 is strengthened — the band was being taken
  from Gemini, so a `grade=K` run shipped band 1 and rolled 19v15; it now reads
  `ctx.grade` (already normalized by `resolveGenerationContext`). Focused 7/7, Lumina
  typecheck 0. Residual: the other three modes still let the model pick its numbers.
- 2026-07-16 — derived (initial). 7 requirements, 0 conflicts, 1 gap (G1).
- 2026-07-16 — item 2b edit (K chrome band-gate + symmetric one_more_less DISAMBIGUATE + shared 🔊 Read-me). Assessed **COMPATIBLE**: band-gating `showCountBadges` OFF at all K tiers is *stricter than* the R5 tier lever (which only hid it at `hard`) and no consumer depends on K count badges being visible — the reader-fit Audit A already classified them as a count leak ("Supportive→leaks count"). R5's grade-1 behavior is untouched (band-gate keys on `gradeBand==='K'`, not on tier). R1 tap surface preserved (band-gate hides chrome, not the group pictures/`=`). R2 extended (one_less now voiced identically). No fork required.
- 2026-07-20 — item 2b TAIL edit (rule-5 feedback-on-object at K + per-mode PRE picture passes for compare_numbers / order / one_more_less). Assessed **COMPATIBLE** — a band+mode fork keyed on `gradeBand==='K'`, never on tier; it BUILDS gap G1. Other-consumer probes held: R1 compare-groups tap surface unchanged (added only a shake class on wrong taps); R5 Grade-1 tier levers untouched (K gates are band-scoped — the alligator/count-badge/target-marker/slot-hint tier withdrawal still applies at Grade-1); R4/R7 generator untouched; R6 K taps still record + submit on completion; R2 directive reworded compare-numbers answer-free ("tap the bigger number"), keys unchanged. R3 no handlebars/answer added. Verified: `typecheck:lumina` 0, full vitest **857/857**, `ComparisonBuilder.reader-fit.test.tsx` **25/25**. Check report: `qa/primitive-contracts/comparison-builder-check-2026-07-20.md`. No fork ladder needed (K presentation is the fork). Residual: live `--lesson` + browser pixel → HUMAN-CHECKS.
- 2026-09-27 — a wrong answer on every mode names its miss (`comparisonMiss` in `comparisonBuilderWorkspace.ts`, handoff 20 A2): the choice kind (reversed, said_equal, missed_equal), the order shape, or the step. Compatible: no requirement changed, no verdict changed (the miss reads the same view the check describes).
- 2026-09-27 — handoff 19 (shared runtime, `/add-live-tutor-tools`): the workspace reads the eval mode from the wrapper's lesson pin, not a mode rebuilt in this primitive (slice 1), and publishes the scene after every render, so the scene setter drops its publish call and default fields (slice 3). Its checks now call `commitCheck`, which counts the attempt and records the correct result on both paths; its own attempt counter and base-only result records are deleted (slice 4). Wiring only: no content, check, miss, verdict or tutor input changed; the sweep over saved payloads (J1-J8) and this primitive's tests pass. Compatible: no requirement changed.
- 2026-10-14 — R10 added (item-space slice). Before: compare-numbers pairs were the same at easy and medium and across runs (12 vs 18, 19 vs 11), a grade-1 "two-digit numbers" lesson clamped every pair to 20 = 20, one-more-one-less targets were 5, 8, 12, 15, 18 at every tier, and a failed generation shipped one card. R7 amended for compare-numbers numerals only. Compatible with R1-R9: K presentation, tutor lines, answer keys and scaffolds unchanged.
