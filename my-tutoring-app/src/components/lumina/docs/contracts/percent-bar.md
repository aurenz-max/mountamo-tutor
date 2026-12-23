# Contract: percent-bar

- **Derived:** 2026-10-09, PARTIAL: written by the W1 workspace binding (ROLLOUT C15) for the workspace and lever requirements only. A full `/primitive-contract percent-bar` derivation (consumers per percent skill, grade bands) is still owed.
- **Component:** `src/components/lumina/primitives/visual-primitives/math/PercentBar.tsx` · **Workspace:** `percentBarWorkspace.ts` · **Levers:** `percentBarLevers.ts` · **Generator:** `service/math/generate-percent-bar.ts` · **Oracle:** `service/qa/oracles/percent-bar.ts` · **Boss:** `percentBar.card.ts` + `percentBar.boss.ts` (`bossAdapter`, `bossJourney`) · **Catalog:** `service/manifest/catalog/math.ts` (`percent-bar`)

## Requirements

### R1 — every mode binds the shared teaching workspace with no key reaching the tutor · OBSERVED (2026-10-09)
- **Property:** all four modes are gesture items checked by the activity's own step check (`stepCorrect`, ±2 points; the right option on a compare step). A right step that is not the last opens the next step and is not a commit; a wrong step and the last right step are. Each wrong step names a `PercentBarMiss` from the catalog list. Scene facts name the scenario, the step, the whole, the bar's range, which aids are drawn (guide lines counted, never named), what earlier steps found, and where the bar is; never a step's percent or which option is right. Try again keeps the steps already right and empties the current step. The generated hint and Next are not shown on the workspace path.
- **Demanded by:** qa/workspace-rollout/ROLLOUT.md C15.
- **Evidence:** `PercentBar.workspace.test.tsx` 9; sweep J1-J13 on 4 payloads, 0 findings, 16/16 misses named; replay 4 x 5 (`qa/tutor-reports/percent-bar-w1-2026-10-09.md`).
- **Probe:** `PercentBar.workspace.test.tsx`; `journeySweep -t percent-bar`.

### R2 — nothing on screen names a step's answer, and every item can be answered · OBSERVED (2026-10-09)
- **Property:** the bar starts empty on both paths (it started at 50%, which was the answer whenever a step's percent was 50). identify_percent's question states the percent to place (since 1c3e774d it said "the stated percent" and stated none, so the mode could not be answered before the hint).
- **Probe:** `PercentBar.workspace.test.tsx` (the slider reads 0 on mount); oracle `percent-bar.test.ts`.

### R3 — every mode's levers change the picture, never the answer · OBSERVED (2026-10-09)
- **Property:** `percentBarLevers.ts` declares levers on every mode and every catalog miss is answered by a help lever on every item. Help: value_bar (where the session does not draw it; not on find_part / find_whole), tenths, fill_names (every mode); discount_model (percent_remaining, convert); added_model (percent_total); part_copies (find_whole, amount step only); compare_model (convert). Leak rules in code: no lever text, caption or fact carries a digit; the tenth marks are unlabelled; the bar levers are not offered on a compare step (an offer condition on `PERCENT_LEVERS`). Simplify (`simpler_problem`, identify / percent_remaining / percent_total / find_part / find_whole) opens a same-mode problem on a friendlier percent with its own `~simpler` id and scenario and no step percent within tolerance of the item's (`practiceLeaks`), ungraded; the full item comes back blank. convert has no simplify. Starting positions are the existing tier's aids (labels, guide lines, value bar, calculation panel); they are not pulls.
- **Evidence:** `percentBarLevers.test.ts`, `PercentBar.levers.workspace.test.tsx`; sweep J9/J12/J13 0 findings (`qa/eval-reports/percent-bar-levers-2026-10-09.md`).

### R4 — find_part and find_whole ask for an amount, and nothing on screen or in the scene states it · OBSERVED (2026-10-16)
- **Property:** find_part (`part_of`): mark the percent, then type the part in dollars (15% of $60). find_whole (`whole_of`): mark the percent the given part is, then type the whole ($12 is 20% of what?). The numbers come from the `percent-of` item space at the tier's band (easy 10/25/50/75%, hard 5%-steps and non-multiples of 5); the answer is computed in code. On these modes no value readout, calculation panel, tick value or second value bar is drawn, whatever the session config; the recap and step-1 feedback name the percent only; the whole of a find-whole item is never in the scene, the work line or a prompt. A wrong typed amount names a miss from `percentMissValues` (rest_not_part, percent_as_amount, tenth_only; percent_of_part, part_times_ten, rest_not_whole, part_as_whole).
- **Demanded by:** qa/difficulty-demo/QUEUE.md 8.1f (user ruling 10-16: build the real modes, rename the old ones).
- **Evidence:** `PercentBar.workspace.test.tsx` (find_part, find_whole rows + no-readout test); `percentBarLevers.test.ts`; oracle amount-step tests (`answer-leak`, desync); 18 eval-test generations, 0 leaks (`qa/difficulty-demo/2026-10-16/pb-8.1f-after.txt`); Chromium drive of both modes, wrong / Try again / right (`pb-8.1f-chrome-drive.txt`).
- **Probe:** `PercentBar.workspace.test.tsx`; oracle `percent-bar.test.ts`.

## Changelog

- 2026-10-09 — created with R1-R3 (W1 plain-shape binding and levers, C15).
- 2026-10-16 — 8.1f: modes find_part / find_whole renamed percent_remaining / percent_total (they ask a percent); new find_part / find_whole (amount steps, R4). No calibration was stored under the old ids.
- 2026-10-20 — moved onto a boss (wave 3): card `percentBar.card.ts` (misses live there; per-mode answer manipulate / type on find_part, find_whole / tap on convert, matching the catalog's per-mode affordances), boss `percentBar.boss.ts` (validate moved from the deleted `adapters/percentBarLive.ts`), levers one `PERCENT_LEVERS` set (marks, layout, clue pictures, easier), workspace-only component (scripted intro/hint/Next, `useLuminaAI`, tier reveal clauses and hand-wired Pip deleted). The catalog's prose guidance and tutoring block are gone; the tutor reads the card's words.
