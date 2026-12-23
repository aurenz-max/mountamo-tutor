# Contract: area-model

- **Derived:** 2026-10-09 (W1 workspace binding; no earlier contract)
- **Component:** `primitives/visual-primitives/math/AreaModel.tsx` · **Domain:** `areaModelWorkspace.ts` ·
  **Evidence:** `areaModelEvidence.ts` · **Generator:** `service/math/generate-area-model.ts` ·
  **Remediation:** `service/math/areaModelRemediation.ts` · **Oracle:** `service/qa/oracles/area-model.ts` ·
  **Levers:** `areaModelLevers.ts` · **Boss:** `areaModel.card.ts` + `areaModel.boss.ts` · **Catalog:** `service/manifest/catalog/math.ts` (`area-model`)
- **Modes:** `build_model` · `find_area` · `multiply` (forward: cells, then the sum) · `perimeter` · `factor`

## Requirements

### R1 — numbers are code-owned; the tier picks them by structure and sets the scaffolding · OBSERVED (amended 2026-10-13)
- **Property:** the generator picks every factor pair locally; the LLM writes only the title and description.
  `config.difficulty` sets `showCellEquations`, `showPerimeterExpansion` and `highlightCell` as before, and, on the
  item-space path, also which pairs: grid modes take pairs from `mult-multi-digit` / `mult-multi-digit-5` at the tier's
  band (`areaModelItemSpace.ts`), perimeter takes the tier's window of length + width. Each mode keeps its grid shape
  (build_model 1×2, find_area and factor 2×2, multiply 3×2, every part a non-zero place part); the two-digit ceilings
  rise to 99 (multiply 999 × 99). No tier, a lesson that is not multi-digit multiplication, or a session that cannot
  fill keeps the builders' pairs whole. The remediation contrast still replaces the session's pairs after the pick.
  Forward modes always print the column and row parts; factor mode always prints every cell product and leaves the
  parts blank.
- **Amendment note:** the earlier wording ("the tier changes scaffolding only") protected code ownership of the
  numbers, which holds; no consumer relied on the tier leaving the numbers alone. R4's starting position (the tier's
  aids count as pulled) is unchanged.
- **Probe:** `generate-area-model.adaptation.test.ts`, `areaModelItemSpace.test.ts`, oracle `area-model` (intrinsic
  ceilings raised to the new windows: 900, 10,000, 100,000); `qa/difficulty-demo/2026-10-13/am/`.

### R2 — every checked entry is evidence for the misconception loop · OBSERVED
- **Property:** each checked entry (cell, sum, perimeter, parts), right or wrong, is recorded as it happened
  (`AreaModelResponse`) and submitted through `areaModelDiagnosisEvidence`; a wrong entry carries its `areaMiss`.
  The `learningAdaptation` moves (`contrast_same_fact_across_places`, `contrast_equal_area_perimeters`) read it.
- **Probe:** `AreaModel.capture.test.tsx`, `areaModelEvidence.test.ts`, `areaModelObservationServer.test.ts`.

### R3 — shared teaching workspace (W1, plain shape) · OBSERVED (NEW 2026-10-09)
- **Property:** under a live runtime the tutor owns every mode. `areaModelBoss.assignment` gives the task in
  words (the model, the rectangle's sides, or the total area), gesture response, no `expectedAnswer`. A right cell is
  kept and is not a commit; a wrong cell, the sum, the perimeter and the parts commit through `progress.commitCheck`
  with `areaMiss` (cell: `added_not_multiplied`, `dropped_zeros`, `extra_zeros`, `one_group_off`, `wrong_product`;
  sum: `left_out_part`, `carry_slip`, `sum_off`; perimeter: `gave_area`, `two_sides_only`, `three_sides`,
  `perimeter_off`; parts: `swapped`, `one_part_wrong`, `parts_wrong`). Try again clears only the wrong entry: right
  cells and right parts stay. Factor accepts any parts that make every cell (`partsFit`). The scene names only what
  is printed. Next and the attempt counters are gone, input is closed while a checked answer waits, and there is no
  scripted path (an unbound mount shows the shared "needs the tutor" card). The scored session submits from `onFinished` with R2's evidence and the session's first-response score.
- **Probe:** `AreaModel.workspace.test.tsx`; journey sweep on `w1-payloads/area-model.*.json` (23/23 misses named);
  tutor replay `qa/tutor-reports/replay/area-model-2026-10-09-r2.json`.

### R4 — in-item levers, every mode · OBSERVED (NEW 2026-10-09)
- **Property:** `areaModelLevers.ts` declares levers once as a lever set (`AREA_LEVERS`; `tens_split` a clue, the
  rest marks, layout or easier); the tier's own aids count
  as pulled (`showCellEquations`, `showPerimeterExpansion`, `highlightCell`), so `config.difficulty` is the starting
  position. Forward: `cell_labels`, `tens_split` (a tens cell's parts as a one-digit fact and its tens, "3 × 4 × 10 ×
  10"; `textLeaks` drops any line naming an unprinted product, total or perimeter), `cell_dots` (cells with both parts
  10 or less as rows of dots), `stack_products` (the learner's right products in one column, no total; offered only
  once every cell is right), `easier_model`. Perimeter: `all_sides`, `side_sum`, `smaller_rectangle`. Factor: `start_cell`,
  `shared_parts` (each column and row outlined in its blank part's colour), `easier_grid`. Simplify builds an
  ungraded `~easier` item of the same shape and mode with digits 1 to 3 (sides 5 or less), never the item, and nothing
  it asks or prints is one of the item's answers (`practiceLeaks`); it records nothing and is not evidence (R2).
- **Probe:** `areaModelLevers.test.ts` (leak rules per mode, builder over generated and saved items, miss → lever,
  J12 coverage); `AreaModel.levers.workspace.test.tsx`; journey sweep J9/J12/J13 on the saved payloads.

## Changelog

- 2026-10-13 — `/add-item-space`: all five modes measured. Before, every tier drew from one random window (multiply:
  311 × 45 at easy, 112 × 48 at medium). Grid modes now pick from the new multi-digit multiplication strand at the
  tier (R1 amended); perimeter takes tier windows of length + width. `itemSpace` is stamped on grid challenges, never
  rendered or sent to the tutor (the workspace reads the parts, not the challenge object).
- 2026-10-20 — moved onto a boss (wave 3): `areaModel.card.ts` + bespoke `defineBoss` (`areaModel.boss.ts`, items carry the session's mode), levers as one lever set (`AREA_LEVERS`: `tens_split` a clue, now carrier both; `stack_products` offered only once every cell is right instead of refused on pull), workspace-only export; the scripted path (`useLuminaAI` cues, Next Problem, scripted submit), the hand-wired Pip, the adapter and the catalog guidance/tutoring prose deleted. `AreaModel.capture.test.tsx` now drives R2 on bound mounts. R1-R4 otherwise unchanged.
