# Contract: sorting-station

- **Derived:** 2026-07-15 · evidence window: K topic-trace census 2026-07-14 + QA reports through 2026-07-15 + git history to 2026-03
- **Component:** `primitives/visual-primitives/math/SortingStation.tsx` · **Generator:** `service/math/generate-sorting-station.ts` · **Catalog:** `service/manifest/catalog/math.ts:2988`
- **Status:** ACTIVE (no open conflicts; 3 resolved on record; 4 gap requirements OPEN, G3 LANDED 2026-07-21). ⚠️ **DI JUDGED-LOOP PORT 2026-08-18 — read the changelog before editing:** R6 and R7 are RE-BASED (the controls they named are gone; what they PROTECT is satisfied structurally), R5 is superseded in kind by the scripted ask, and **G2 + G3(a) are now UNBLOCKED** — their shortfall was the written/numeric medium, which the spoken port removed. **R3's K band floor is deliberately UNMOVED and pinned by a test**; moving it is a `/reader-fit` re-audit, never a catalog edit.
- 2026-07-15 (later same day): the PRE presentation layer (R4–R7) LANDED — reader-fit 1e
  committed in `7cb5e5f`, jsdom 6/6 + live `--lesson` 3/3
  (`qa/reader-fit/sorting-station-PRE-2026-07-15.md`). The former in-flight caveat is
  resolved; residual is pixel-look only (HUMAN-CHECKS #12).

## Consumers (blast radius)

| Consumer (skill/band/topic family) | Channel | Evidence | Last seen |
|---|---|---|---|
| K PRE band — picture-primary sorting | census 4/6 + reader-fit | `qa/reader-fit/BACKLOG.md` 1e; HANDOFF-PRE-2026-07-15 | 2026-07-15 |
| Grade 1+ (reader) — full-chrome modes | catalog + component G1 branch | catalog mode descriptions (Grade 1+ ONLY ×4) | 2026-07-14 |
| 2D-shapes / geometry topics | census trace | `qa/topic-traces/k-2d-shapes-2026-07-14.md` | 2026-07-14 |
| Needs-vs-wants (semantic classification) | census ×2 draws | `qa/topic-traces/k-needs-vs-wants-2026-07-14.md` | 2026-07-14 |
| Community-helpers / roles | census trace | `qa/topic-traces/k-community-helpers-2026-07-14.md` | 2026-07-14 |
| Compare-groups-≤5 (count_compare) | census trace | `qa/topic-traces/k-compare-groups-to-5-2026-07-14.md` | 2026-07-14 |
| Support-tier / structural-difficulty engine | git + generator | commit 1c3e774; `resolveProblemShape`/`resolveSupportStructure` | 2026-06-14 |
| Eval-test / IRT calibration (6 modes) | EVAL_TRACKER | 6/6 pass row (2026-06-14); SS-1..SS-4 fix rows | 2026-06-14 |
| K math CV1 sorting strand (21 subskills: MEAS001-01/02/08, PTRN001-02) | curriculum-lumina-audit | `qa/curriculum-coverage/math-k/REPORT.md` Converge CV1; `audit.json` families MD18, PS6, PS7 | 2026-11-11 |

## Requirements

### R1 — taught-rule stability · OBSERVED
- **Property:** the objective's classification rule stays THE sort axis across all challenges in a session; variety comes from different on-objective objects, never from switching to color/size/shape (those are distractor features unless the objective teaches them).
- **EXEMPTION:** `sort_variety` (challengeType `sort-variety`, added 2026-07-21 per G3) is the ONE mode where rule-rotation is the DECLARED task — it intentionally switches `sortingAttribute` each round on a shared object set. R1 stands for every other mode. The probe below is scoped `evalMode !== 'sort_variety'`.
- **Demanded by:** shapes, needs-vs-wants, community-helpers families (all three were broken by the same drift).
- **Evidence:** `qa/topic-fidelity/sorting-station-2026-07-14.md` (FIDELITY BUG → fixed); 3/4 census traces showed the drift (shapes→color/size, needs→color, helpers→color).
- **Probe:** (modes OTHER than `sort_variety`) eval-test route, topic "Match 2D shapes" + intent "sort by shape category" ×3 → `sortingAttribute` = shape every challenge; topic "Needs vs Wants" → `category` every challenge; no cross-challenge axis switch. For `sort_variety` the probe INVERTS: `sortingAttribute` must DIFFER across rounds while the object set stays constant (see G3).

### R2 — intent binding · OBSERVED
- **Property:** `ctx.intent` (fallback topic) is consumed as the specific objective via `buildSortingObjectiveSection`; changing intent under a fixed broad topic changes the sort rule.
- **Demanded by:** every topic family; topic-fidelity contract (193/193 sweep).
- **Evidence:** topic-fidelity report intent-discrimination rows ("gear by helper owner" → category ×4).
- **Probe:** fixed broad topic, vary intent ×2 → sort rule tracks intent, not topic prose.

### R3 — K band floor on modes · OBSERVED
- **Property:** at Kindergarten only `sort_one` and `odd_one_out` route (picture-primary tap tasks); `sort_attribute`, `count_compare`, `two_attributes`, `tally_record` are Grade 1+ (reading / numeric entry / metacognitive choice). K quantity-comparison routes to comparison-builder.
- **Demanded by:** PRE band; comparison-builder's own contract (routing boundary).
- **Evidence:** catalog constraints (math.ts:2991) + per-mode "Grade 1+ ONLY (never Kindergarten…)" descriptions.
- **Probe:** manifest + eval-mode resolver at a K objective never pins a Grade-1+ mode; generator with `gradeBand: 'K'` never emits those challenge types.

### R4 — PRE picture-primary presentation · OBSERVED (live 3/3, committed 7cb5e5f)
- **Property:** at K, bins render `bucketEmoji` (LLM `categoryEmojis`, never reusing an object's own emoji; fallback color-coded circle) with the word as small caption; objects emoji-primary and enlarged; adult chrome hidden (progress badges, count badges, instruction panel, quantitative feedback prose, grade badge, empty-bin prompts). Grade 1 keeps full chrome — the gate is `gradeBand === 'K'`, nothing leaks across.
- **Demanded by:** PRE band. **Grade 1+ demands the inverse** (full chrome) — see C2.
- **Evidence:** uncommitted diffs (generator `categoryEmojis`/`buildEmojiByValue`; component `isK` gate + `FALLBACK_BIN_EMOJI`); HANDOFF expected-findings 1/3/6.
- **Probe:** reader-fit Audits A–C at PRE (jsdom render, `gradeBand:'K'` vs `'1'`); bucketEmoji present on every bin; no load-bearing text at K.

### R5 — read-aloud STIMULUS beat · OBSERVED (live, committed 7cb5e5f)
- **Property:** the tutor voices the sort and names EVERY bin before interaction (ORIENT+STIMULUS+DISAMBIGUATE), overriding the lesson one-sentence cap; answer-free (never says which bin an object belongs in). Component must forward `instruction` and `categories` so `{{instruction}}`/`{{categories}}` resolve — a broken key renders SILENT.
- **Demanded by:** PRE band (a pre-reader cannot read the instruction panel R4 just hid).
- **Evidence:** catalog aiDirectives (math.ts:3064–3079, "SAY THE SORT OUT LOUD AND NAME EVERY BIN FIRST"); component `aiPrimitiveData.instruction` forwarding; STIMULUS-drop failure class (comparison-builder/word-sorter precedent).
- **Probe:** `/tutor-test sorting-station` — scaffold audit: all contextKeys resolve, no silent `{{…}}`.

### R6 — odd-one-out selection integrity · OBSERVED
- **Property:** a wrong odd-one-out answer clears the selection (no latched wrong state); at K, tap auto-submits exactly once per selection (ref-latched — re-renders cannot double-submit), and the latch resets with the challenge.
- **Demanded by:** eval-test (SS-4 incident) + PRE tap-=-choose rule.
- **Evidence:** EVAL_TRACKER SS-4 (2026-03-18, `setSelectedOddOne(null)`); uncommitted `autoCheckedOddRef` + reset effect ([[spoken-primitive-autoadvance-footguns]] pattern).
- **Probe:** drive `odd_one_out` with a wrong tap → selection clears, second tap re-judges; one submission per selection at K.

### R7 — Check retained for multi-item construction · OBSERVED
- **Property:** auto-submit applies ONLY to atomic single-tap tasks (odd-one-out @ K). Sort-family challenges are multi-part construction and keep the explicit Check even at K — decluttering must not remove the commit-your-work step.
- **Demanded by:** pedagogy (multi-part evaluation semantics); PRE declutter pressure is the counter-party — see C3 near-miss.
- **Evidence:** HANDOFF rule 2 exemption; component condition `!(isK && type === 'odd-one-out')`.
- **Probe:** K sort_one render still shows Check; K odd_one_out does not.

### R8 — grade-capped structure, structural difficulty · OBSERVED
- **Property:** object window K 4–6 / G1 5–8; bins K ≤3 / G1 ≤4. **Enforcement split (precision, 2026-07-15 baseline check):** the bin cap is a hard code clamp (`maxCategories`); the object window is **tier-conditioned prompt guidance** — `normalizeSupportTier` is a strict lookup, so a draw with no valid `config.difficulty` gets NO window prompt line and the LLM may undershoot the floor (observed: one untiered G1 draw at 4 objects). The demanding consumer always passes a tier, and tiered draws honor the window. **Amended 2026-09-08 (K atlas slice 6), sort family only:** the object FLOOR is now code-enforced too — `sortChallengeFault` rejects a challenge under `gradeObjectWindow(band).min` and it is redrawn once. The bin cap is unmoved and now binds a second producer: when an objective NAMES its groups, that set replaces the tier's bin ramp, but **only while it fits the band cap**; a named set larger than the cap is dropped, logged, and left to the tier, because the cap is a band contract rather than an arbitrary ceiling and overriding it is its own decision. Difficulty moves STRUCTURE — bin ramp 2→3→4, `compareGap` 3→1, `oddSharedAttrs` 0→2, near-miss ratio — never raw magnitude past the grade cap. Support tiers withdraw `showCounts` badges and the `showModelExample` worked item across easy→hard.
- **Demanded by:** support-tier/structural-difficulty engine (commit 1c3e774); PRE ≤~5-interactive-elements ceiling.
- **Evidence:** generator lines 112–118, 221–265, 1050; [[trust-intent-over-hardcoded-caps]] applies — these caps ARE band contracts, not arbitrary ceilings.
- **Probe:** generate at K easy vs G1 hard ×2 — counts inside windows; structural levers (not magnitudes) differ.

- **Amended 2026-11-11 (K math audit CV1, MEAS001-02-C), sort family only (sort-by-one, sort-by-attribute, tally-record, say-rule):** the band object window is the DEFAULT, not a cap. When the objective names how many go in ONE group ("count up to 10 objects per category"), the shared `resolveObjectiveRange` reads it (`objectWindowFor`; one group up to that count, at most 10; total up to count + 6), and `groupWindowFault` rejects a draw whose largest group misses it by more than 2 or exceeds it (redrawn once). A lesson whose words hold no number skips the call and keeps the band window. The bin cap is unmoved. count-and-compare is NOT on this path: `enforceCompareGap` trims its larger group to the tier gap.

### R9 — mode purity under pinned targetEvalMode · OBSERVED
- **Property:** a pinned `config.targetEvalMode` yields ONLY that challenge type — per-mode sub-generators, never one omnibus prompt describing all types (the SS-1/SS-2 cross-contamination class).
- **Demanded by:** eval-test / IRT calibration (β anchors are per-mode).
- **Evidence:** EVAL_TRACKER struck row "sorting-station (sort_one)" cross-contamination → Fixed via orchestrator; 6/6 modes pass 2026-06-14.
- **Probe:** pin each mode ×2 → challenge types homogeneous.

### R10 — count_compare numeric scope tracks the topic · OBSERVED
- **Property:** quantity-comparison topics with an explicit bound keep group counts inside it (compare-groups-to-5 stayed ≤5).
- **Demanded by:** compare-groups topic family.
- **Evidence:** `k-compare-groups-to-5-2026-07-14.md` (the one clean census pass).
- **Probe:** topic-fidelity numeric battery on `count_compare` (honored ≤5 / discrimination ≤10 / no-regression).

### R11 — a card's picture is the object its label names · OBSERVED (added 2026-09-09)
- **Property:** every object card's emoji depicts the object its own label names. `cardPictureFault` faults a card whose picture is a KNOWN one and whose label contains a KNOWN noun the picture does not depict, with no other word in the label agreeing ("Red Banana" 🍓 goes; "Red Apple" 🍎 and "Rain Hat" 👒 stay). Enforced on the sort family (via `sortChallengeFault`), on `two_attributes`, and on `sort-variety` — where the set is shared by every round, so the SET is rejected rather than the card, since dropping one card thins the set below the band's object floor.
- **Demanded by:** PRE band (R4's consumer). At the pre-reader band the picture IS the object, so a mismatched emoji makes the item unanswerable by eye — the exact demand the 2026-09-08 floor move assumed was absent.
- **Evidence:** `qa/reader-fit/k-band-floor-2026-09-08.md` residual 3 (a `two_attributes` card labelled "Red Banana" carrying 🍓). `two_attributes` had NO draw gate at all before this.
- **Deliberately low-recall:** the noun→picture table is a known-answer list, not a classifier, and anything absent from it passes. A false reject costs the child a whole challenge; a miss costs one card.
- **Probe:** two fresh K draws per mode at the asked count — every card's emoji agrees with its label. Unit: the named-bins fixture may not give different objects the same emoji.

### R12 — the mode ships the count the lesson asked for · OBSERVED (added 2026-09-09)
- **Property:** a pinned single-mode session generates `config.challengeCount` challenges (2..10), defaulting to 4 only when the caller sends none. `sort_variety`'s rounds are capped at **3 per object set** (`MAX_ROUNDS_PER_SET`) and a lesson asking for more is served by additional on-topic sets, one draw each.
- **Demanded by:** mastery sessions ([[mastery-over-demo]]: a single-mode session needs 3-6+ instances). MEAS001-02-G / PTRN001-02-D routed to draws of 2.
- **Evidence:** `qa/reader-fit/k-band-floor-2026-09-08.md` residual 2 (`sort_variety` returned 2 where 5 were asked). Two caps stacked: the orchestrator hardcoded 4 regardless of the ask, and variety capped rounds at 3.
- **AMENDS R1's `sort_variety` probe.** That probe reads "the object set stays constant" across rounds. It now holds **within a set**, not across the lesson. The 3-per-set cap is the pedagogy the old global cap was really protecting — past three axes a draw invents perceptual ones (an observed draw sorted elephant/mouse/dog/horse by "Tall/Round"). Rounds are added by adding SETS, never by forcing a fourth axis onto one. `axisRank` also spends a set's rounds on category/type/size before shape/color.
- **Probe:** `&count=5` at K on `sort_variety` ×2 → 5 rounds, every round's axis a real property of its own set; no round sorts by an axis the pictures do not show.

### R13 — in-item levers never answer the item · OBSERVED (added 2026-10-08)
- **Property:** every lever in `sortingStationLevers.ts` changes the screen without naming a group, card, rule or count. Leak rules in code: `tray_pictures` is withheld when a tray picture is the card's own picture; `show_trays` is withheld when a tray is named with a way to sort, and its trays stay EMPTY on a pick-the-rule ask (filled, they are the next asks' answers); `tray_examples` shows only cards credited in an EARLIER challenge by the same rule and never a card on the current page (sort-variety reuses its set); `odd_model` is a fixed shape row, never the cards; `tap_marks`/`check_boxes` show only the learner's own taps. Simplify (`three_cards`, `far_compare`) opens an ungraded item built from a fixed picture pool that never shares a picture with the page; the full item comes back and only its unassisted answer is credited. The count badge rule (`hidesCounts`) is untouched.
- **Demanded by:** `/add-support-tiers`; the tutor/JEV `pull_lever` operation.
- **Probe:** `sortingStationLevers.test.ts` (miss → lever over every saved payload item; leak rules; builders fire on every saved odd/compare item) + `SortingStation.levers.workspace.test.tsx`.

### R14 — a size sort draws each card at its size · OBSERVED (added 2026-11-11)
- **Property:** where size is a way the item asks the child to sort or explain (`item.drawSizes`: the rule is size; on `pick_rule` whenever size is an offered valid way, whichever is the answer; on `name_rule` when a chip is a size word; on odd-one-out whenever the page is size-rankable), every card is drawn at the scale its own `size` value states (`sizeScales`: tiny < small < medium < big < huge, 0.5..1, equal words equal). A sort by another rule over the same cards is drawn uniformly, so the drawing never cues a rule the item does not ask about. A size outside the table, a card without one, or one size for every card draws nothing. On a size sort a card whose name says its size is never asked, menu or not ("Big Ball"), and the generator drops it (`binLeak` now covers size). The generator files a sort whose values are all size words under `size` (a live K draw put big/small under `category`).
- **Demanded by:** K math CV1 ("size sorts test what the child knows about the objects, not what they see"); acceptance: two cards of the same object that differ only in drawn size.
- **Probe:** `sortingStationRules.test.ts` (real size), `SortingStation.rules.workspace.test.tsx` (64px vs 32px on the bound component); screenshot of a bound K size sort (2026-11-11, headless Chromium over the dev server's CSS).

### R15 — the child's own valid rule is credited, and the sort follows it · OBSERVED (added 2026-11-11)
- **Property:** on `sort_attribute`'s pick-the-rule ask, every attribute the cards really split on (`validSortAxes`: every card has a value, 2..binCap groups) is accepted (`alsoAccept`, computed in code); `other_rule` is only a way the cards do NOT split by. The credited words are matched to an axis in code (`axisNamedIn`) and the challenge's following sorts are re-keyed to it card for card (`followRule`, same item ids and session length; trays re-derived from the cards). `ruleOfSort` / `rulesOfGroup` are the code check of a sort: a sort whose groups no single attribute makes is no rule.
- **Demanded by:** PTRN001-02-E ("choose and say a sorting rule of one's own, then sort every card by it").
- **Probe:** `sortingStationRules.test.ts` (valid self-chosen rule credited, inconsistent sort not, follow keeps ids); `SortingStation.rules.workspace.test.tsx` (credited "kind" on a colour plan → next ask "Fruit, or Toy?").
- **Relation to R1:** none. R1 holds the objective's rule ACROSS challenges; this follows a rule the child chose WITHIN the one challenge whose task is choosing it.

### R16 — say_rule: the rule of a finished sort, by voice or tap · OBSERVED (added 2026-11-11)
- **Property:** new eval mode `say_rule` (challenge type `say-rule`, β 3.5, a 1.2, SAY_OR_SHOW). A finished sort is drawn with trays that carry NO name, picture or colour (each is the rule); the ask points at the ringed tray by its place. `name_rule` keys the tray's rule (plus any other value that makes exactly that group, `rulesOfGroup`); its tap chips are only real wrong rules: another group's rule, or a value only SOME of the tray's cards have, never one every card shares. ONE tray per challenge, rotating, so no ask is answered by elimination. Above easy, every other challenge carries one card placed in the wrong tray (code places it from a 3+ group): `misfit` names it (tap the card), then `name_rule` explains that tray. A tray whose card names its rule ("Red Apple") drops its ask; a group of one card is a generator fault and is redrawn. The activity checks a tap (`sortingStationTapCheck`); the tutor judges speech.
- **Demanded by:** PTRN001-02-B, -F, -G; USER 10-13 voice beside the tap.
- **Probe:** `sortingStationRules.test.ts` (say_rule block); `SortingStation.rules.workspace.test.tsx` (wrong chip checked wrong, rule chip credited); saved payload `sorting-station.say_rule.json` in the journey sweep.

## Conflicts

### C1 — content variety vs R1 rule stability — RESOLVED 2026-07-14 (generator fix, no fork needed)
The variety instinct ("keep challenges fresh") was satisfied by switching sort axes, which broke every semantic topic family. Ruling: variety through on-objective OBJECTS, never through the rule. This was the ablation that motivated this contract.

### C2 — PRE declutter vs Grade-1 full chrome — RESOLVED 2026-07-15 via fork rung 2 (band gate)
Both demands are right for their consumers. Resolved with the `isK` presentation gate — one component, two presentations, zero leakage. (In-flight, uncommitted.)

### C3 — PRE tap-simplicity vs multi-item evaluation semantics — RESOLVED 2026-07-15 via scoping (near-miss)
Blanket auto-submit at K would have ablated the sort family's commit-step pedagogy. Resolved by scoping auto-submit to atomic odd-one-out only (R7). Recorded because the tempting over-general edit is exactly what a future declutter pass would reach for.

## Gap requirements (close matches — the improvement queue)

Source: `curriculum_fit_probe.py --primitive sorting-station --domain math --grades K,1`
run 2026-07-15 — verdict MATCH at both grades. K cluster `PTRN001-02 Sorting by
Attributes` (5/5 coherent, best 0.683); G1 cluster `MEAS001-05/06 Organizing/
Interpreting Data` (4/5 coherent, best 0.673). Only the top match (single-attribute
sort, 0.683) is fully served today — the other close matches are gaps:

### G1 — explain the sort ("because…") · CLOSED-FORM LANDED 2026-11-11 (R16); open production still open
- **2026-11-11:** `say_rule` serves the closed form: the key is the group's shared attribute, computed from the cards, and "because they are all X" is accepted. Free-form justification beyond the shared attribute is still the open-set production this entry describes.
- **2026-08-18 note:** the port did NOT close this. Spoken justification is open-set production (`open_set_word`), which is BLOCKED in `judgedScriptContract.ts` — so this needs a judge capability, not a medium. Recorded so the next reader does not mistake the spoken port for having answered it.
- **Near-consumer:** K `PTRN001-02` "Explain complex sorting rules using 'because'" (probe 0.668).
- **Shortfall:** no production/justification mode — the student places objects but never articulates the rule. At K this must be SPOKEN (a pre-reader can't type a reason).
- **Path:** eval-mode split (`explain_sort`) → `/add-eval-modes` + `/add-voice-control` (open-mic controllers; doctrine in `docs/SPOKEN_INTERACTION_DOCTRINE.md`; [[production-modality-roadmap]] — this is exactly the judge-driven student-production direction).
- **Relation to R-series:** none — additive.

### G2 — two-attribute sorting reachable at K · OPEN — ⚠️ **THE BLOCKER IS GONE (2026-08-18): the medium named below no longer exists.** The DI port asks the compound one object at a time as a SPOKEN yes/no, machine-verified (`two_attributes` signature drive 8/8 — the half-answered compound refused every time). What remains is exactly the step this entry demands and the port deliberately did not take: the **reader-fit re-audit at PRE**. `/reader-fit sorting-station`.
- **Near-consumer:** K `PTRN001-02` "Sort objects by two attributes simultaneously" (probe 0.662).
- **Shortfall:** `two_attributes` exists but is floored to Grade 1+ **because the compound instruction is written**. The K curriculum demands the task; what exceeds a pre-reader is the medium, not the cognition.
- **Path:** band gate on the instruction channel — voiced compound instruction (aiDirectives STIMULUS beat, per R5) + pictorial criterion cues (bucketEmoji pairs), THEN a reader-fit re-audit of the mode at PRE. **Not** a simple unflooring — the floor stays until the audit passes.
- **Relation to R-series:** touches R3 (band floor). The floor is the protection; this gap is the sanctioned way to move it — re-audit, never delete.

### G3 — re-sort the same set by a different rule · LANDED 2026-07-21 (fork rung 1, per the recorded ruling)
- **Near-consumer:** K `PTRN001-02` "Sort the same set of objects using a different rule" (probe 0.653).
- **Shortfall (was):** flexible re-sorting is a taught concept, but R1 (taught-rule stability) deliberately forbids axis-switching across challenges — because switching was the 2026-07-14 drift bug.
- **Resolution:** new eval mode `sort_variety` (challengeType `sort-variety`, β 3.0, Grade 1+ floor), added via `/add-eval-modes`. Its sub-generator produces ONE shared object set (type/size/category required) and CODE derives 2-3 rounds, each sorting that set by a different axis that splits it into 2..binCap groups (LLM never owns the axis choice or bin count). R1's generator guard was NOT edited; instead a `buildVarietyObjectiveSection` INSTRUCTS the rotation only for this mode, and the R1 requirement now carries the `sort_variety` exemption + inverted probe. Renders via the existing `sort-by-one` interaction (component branches added). Runtime: eval-test 5/5 fully-valid (3 rounds, distinct rules, constant object set, bins ≤ cap); no regression on sort_one/sort_attribute/odd_one_out/tally_record.
- **Follow-ups:** (a) ⚠️ **UNBLOCKED 2026-08-18** — the DI port makes every `sort_variety` rule VOICED by construction, so the reading demand this follow-up names is gone; what is left is the re-audit. (a, original text) K voiced-rule variant (unfloor via reader-fit re-audit, mirroring G2 — NOT a simple floor removal); (b) extend the R1 exemption to the `/topic-fidelity` automated probe.
- **Relation to R-series:** pre-detected CONFLICT with R1 — resolved by fork rung 1. R1's guard untouched; exemption recorded in R1.

### G4 — student-created categories · PARTIAL 2026-11-11 (R15)
- **2026-11-11:** the child now chooses the rule on `sort_attribute` and the sort follows it (R15). Naming bins before seeing the objects is still open.
- **Near-consumer:** K `PTRN001-02` "Create and label sorting categories before given objects" (probe 0.636).
- **Shortfall:** categories are always generator-given; there is no "you decide the bins" mode.
- **Path:** eval-mode split (production modality); at K, category "labeling" would be spoken or emoji-picked. Larger lift — sequence after G1/G3 which build the mode plumbing it needs.
- **Relation to R-series:** none — additive.

### G5 — post-sort data interpretation · OPEN (needs a routing ruling first)
- **Near-consumer:** G1 `MEAS001-06` "After sorting objects into up to three categories, interpret data" (probe 0.673 — the TOP G1 match); sibling `MEAS001-05` organizing-data subskills (0.617–0.625).
- **Shortfall:** `tally_record` records counts and `count_compare` compares two groups, but nothing asks interpretation questions across ≥3 sorted groups (most/least/how-many-more).
- **Path:** FIRST a `/topic-fidelity`-style fit ruling: is this sorting-station's job (extend `tally_record` with an interpret phase) or a graphing primitive's (WRONG-PRIMITIVE, route there)? Only build here if the ruling says so.
- **Relation to R-series:** touches R8 (structure caps) if built — interpret questions must not push K element counts.

## Catalog projection

- **description:** faithful as of the 2026-07-14 rewrite (objective-relevant semantic classification leads; perceptual axes only when taught). No change.
- **constraints:** ~~**DIVERGENT — "Max 10 objects per challenge" is looser than enforced reality**~~ **APPLIED 2026-07-15** (`math.ts:2991`): the loose "Max 4 sorting categories. Max 10 objects per challenge." now reads the enforced band reality — "Objects per challenge: 4–6 at Kindergarten, 5–8 at Grade 1. Bins: max 3 at Kindergarten, max 4 at Grade 1." (Everything else in the constraints string — objective-rule-stability, perceptual-axis, BAND FLOOR — unchanged.)
- **evalModes:** per-mode Grade-1+ band notes are accurate and load-bearing for the resolver. No change.

## Changelog

- 2026-07-15 — derived (initial, pilot for `/primitive-contract`). 10 requirements, 3 conflicts (all RESOLVED), 1 catalog divergence flagged (constraints object-count). Evidence: K census 2026-07-14, topic-fidelity + reader-fit reports, EVAL_TRACKER SS-1..4, git to 2026-03.
- 2026-07-15 (later) — reader-fit 1e landed (`7cb5e5f`, live 3/3): R4/R5 caveat cleared; constraints projection unblocked. Added G-series from `curriculum_fit_probe` (MATCH @ K + G1): 5 gap requirements, incl. one pre-detected R1 conflict (G3, ruling recorded) and one band-floor pathway (G2, re-audit not unfloor).
- 2026-07-15 (rider, during phonics-blender derivation) — **constraints projection APPLIED** (`math.ts:2991`): "Max 4 sorting categories / Max 10 objects per challenge" → enforced band reality (K 4–6 objects/≤3 bins, G1 5–8/≤4 bins). tsc 0-new + `typecheck:lumina` clean. Projection bullet flipped to APPLIED.
- 2026-07-21 — **G3 LANDED**: added eval mode `sort_variety` (flexible re-sorting) via `/add-eval-modes` — the sanctioned fork rung 1 for the G3/R1 conflict. New challengeType `sort-variety` (renders as sort-by-one; component branches added), catalog mode (β 3.0, G1+ floor), backend prior, code-derived rotation (LLM supplies object window with required type/size/category; code picks the splittable axes + caps bins), R1 exemption + inverted probe recorded. Origin: user report that a single sorting station replays "the same comparison 5×" — variety-in-objects (my first read, SST-1) was the wrong axis; the real gap was variety-in-RULE, which R1/C1 route to a new mode, not an in-place edit. tsc 0-new; eval-test 5/5 valid; sort_one/sort_attribute/odd_one_out/tally_record no regression. Report: `qa/eval-reports/sorting-station-sort-variety-2026-07-21.md`.
- 2026-07-15 (baseline `--check`, first guard exercise) — **COMPATIBLE, 10/10 requirements hold at runtime**: 24 eval-test draws + jsdom 15/15 + scaffold probe (0 findings, bin-naming directive present) + live K topic-trace (resolver pinned `sort_one` @ K). R8 property amended for precision — object window is tier-conditioned prompt guidance, bin cap is the hard clamp (one untiered G1 draw undershot to 4 objects; no consumer-visible violation, no code change). Report: `qa/primitive-contracts/sorting-station-check-2026-07-15.md`.
- 2026-08-18 — **DI JUDGED-LOOP PORT (`/add-di-loop`), all seven eval modes. `--check` verdict: COMPATIBLE.** Report: `qa/primitive-contracts/sorting-station-check-2026-08-18.md`. **R7 and R6 are RE-BASED, not overridden** — R7 protects the COMMIT STEP for multi-part construction, and the judged loop removes the *multi-part construction*, not the commit: one object is now one atomic judged turn whose commit is the child's spoken answer plus the tutor's verdict. (C3 pre-warned "the tempting over-general edit a future declutter pass would reach for"; this is not that pass, because nothing here grades partial work.) R6 the same way — the child SAYS which card does not belong, so there is no tap left to latch. **R4 preserved verbatim** (the live risk of a whole-file rewrite): K trays stay `bucketEmoji`-primary with the word as caption, cards emoji-primary and enlarged, adult chrome hidden, `isPreReader` the one gate, Grade-1 control pinned. R5 superseded IN KIND and strengthened — the scripted ask names the groups aloud by construction and the K band floor forces it at every tier, so the `{{instruction}}`/`{{categories}}` keys that could "render SILENT" no longer exist; `contextKeys` are now the family's `['challengeType','stimulus']`. One deliberate change at BOTH bands: the printed instruction is gone (the tutor speaks it). R1/R2/R8/R9 hold; **R10 tightens** — counts must now land in the benched 1–20 spoken range and an EMPTY group is dropped rather than asked, since zero has no benched spoken form. **R3 — THE K BAND FLOOR — DELIBERATELY UNMOVED**, and pinned by a test: G2's own path is "a reader-fit re-audit … **Not** a simple unflooring", so this slice ships the MEDIUM that makes the audit possible and leaves the floor to the audit. **G2 and G3(a) are now unblocked and are the top follow-up (`/reader-fit sorting-station`)** — their shortfall was the written/numeric medium, which is gone. Four pre-existing CONTENT faults surfaced by writing the spoken ask, all fixed: the per-tray count badge printed the answer to every count ask (pixel leak, now per-item); the compare ask contained its own answer by construction (re-shaped to take a group LABEL); a prompt contradiction had silently killed `sort_attribute`'s metacognitive choice (objects carried one attribute, so the chooser had nothing to choose — a one-button chooser in the click era too); and `pick_rule`'s correct spoken answer was the adult word "category" (now "kind" via `spokenAxisName`, spoken side only — `ruleName` keeps the key). Evidence: live 7-probe run 27/27 kept / 0 drops / 69 items / pack gates clean; judged drives 20/20 plain + 20/20 signature on `sort_one`, 8/8 `two_attributes`, 9/9 `count_compare`, 4/4 `odd_one_out`; cap drill 0 HIGH (3/3 byte-identical corrections, zero `di-no-verdict`); `typecheck:lumina` 0; own suites 59/59 + 13/13 (reader-fit suite REWRITTEN onto the judged surface, no pinned intent dropped). Not verified: any browser run.
- 2026-09-08 — **K atlas slice 6 (`/eval-fix sorting-station`, SS-6).** Filed as draw
  variance; it was not. The easy tier's `resolveProblemShape` asked for "about 2 groups"
  while MEAS001-06-B named three (hot, warm, cold), so one draw obeyed the tier and shipped
  a two-bin sort in 4/4 challenges. Fix: the groups an objective names are resolved through
  a SCHEMA extraction (`resolveNamedCategories`) rather than a regex — "into hot, warm and
  cold" and "by color or shape" are not separable by pattern, and the second names an axis,
  not a bin set — and they set the bin count the tier would otherwise ramp. The set is
  stated in the prompt (`buildNamedCategoriesSection`) and enforced after parse: bins are
  DERIVED from object attribute values, so a draw that never says "warm" is a two-bin sort
  and is rejected, then redrawn once. **R8 amended, not overridden** — a named set only
  binds while it fits the band bin cap. Two further faults fold into the same gate, both
  caught by the redraw: an object count under the band floor (a 3-object K challenge) and a
  tile whose "emoji" was the text `Ic`. Degrade is explicit: if neither draw is clean, the
  first ships with a log rather than emptying the lesson. Evidence: 3 consecutive live
  draws, all three bins in 4/4 challenges each, 6 objects, pictures on every tile; content
  checks green on both saved probe draws; suites 5/5 new + 11/11 existing;
  `typecheck:lumina` 0. Not verified: any browser run.
- 2026-09-27 — handoff 19 (shared runtime, `/add-live-tutor-tools`): the workspace reads the eval mode from the wrapper's lesson pin, not a mode rebuilt in this primitive (slice 1), and publishes the scene after every render, so the scene setter drops its publish call and default fields (slice 3). The scripted runtime registration keeps its mode as `scriptedEvalMode` until that path is deleted. Wiring only: no content, check, miss, verdict or tutor input changed; the sweep over saved payloads (J1-J8) and this primitive's tests pass. Compatible: no requirement changed.
- 2026-10-08 — `/add-support-tiers` (class sweep): in-item levers on all seven modes, R13 added. Additive: no item, ask, judge input or K presentation changed; the scripted path gets no levers. Report: `qa/eval-reports/sorting-station-levers-2026-10-08.md`.
- 2026-11-11 — **K math audit CV1 (`/eval-fix` + `/add-eval-modes`).** R8 amended (the objective's per-group count lifts the K window, sort family only); R14 real size, R15 the child's own rule, R16 `say_rule` added. R1-R7, R9-R13 unchanged: `sort_attribute`'s re-keying stays inside the one challenge whose task is choosing a rule; levers (R13) gain `focus_group` and `group_row` for say_rule, and `odd_model` also serves its misfit. Two content faults found by live draws and closed in code: say-rule draws of 3+1 cards (redrawn), and a big/small sort filed under `category` (moved to `size`). Evidence: own suites incl. 3 new files (rules 18, workspace 4, generator window 5), sorting-station contract + journey sweep 41/41, wiring checks for all 8 modes, 6 eval-test generations, a headless-Chromium screenshot of the bound K size sort and say-rule screens. Not verified: a Live session (agents do not run them).
