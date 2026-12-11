# Grade 1 Mathematics to Lumina audit

Scope: `MATHEMATICS`, grade 1. 5 units, 111 subskills, grouped into 45 families.
Snapshot `snapshot.json` (2026-12-07; identical to the 11-10 panel snapshots). Model spend: $0 (no generation).
Records and routes: `audit.json` (rebuild with `python build.py`). Two G1 panels (math-g1-2026-11-10, -b) carried over.

## Score

**57 of 111 at level 2+** (51%). 3 at level 3 (played: `ten-first`, `fair-measure`, `zero-machine`), 0 at level 4. Level 1: 32. Level 0: 22.

| Unit | Level 2+ | Subskills |
|---|---|---|
| Operations and Algebraic Thinking | 24 | 31 |
| Number and Operations in Base Ten | 7 | 23 |
| Measurement and Data | 12 | 23 |
| Geometry | 7 | 20 |
| Patterns | 7 | 14 |

| Route | Level 2+ | Subskills |
|---|---|---|
| specialist | 39 | 45 |
| canvas-new / existing | 18 | 59 |
| repair | 0 | 4 |
| add-mode | 0 | 3 |

Built G1 canvases counted (cleared by `/canvas-eval` or played): count-on, bus-stop, snack-jar, party-chairs, undo-it,
sticker-compare, ten-first, two-ways, same-on-both-sides, ring-the-tens, apple-orchard, ten-for-one, egg-orders,
fair-measure, window-fixer, zero-machine.

## Canvases to build

All are hopper entries (`qa/canvas/hopper/entries/curriculum-math-K-1.json` and `apply-math-K-1.json`), ready for `/canvas-primitive <id>`.

| Rank | Canvas | Family | Action | Subskills |
|---|---|---|---|---|
| 1 | full-box-first | A05 | fill the ten, then the rest | 3 |
| 2 | sheep-pens | D01 | closed pens, sort by corners | 3 |
| 3 | share-the-cake | D05 | cut into equal halves or fourths | 4 |
| 4 | block-copy | D04 | stack solids to copy a building | 3 |
| 5 | stair-builder | E03 | build the next growing steps | 3 |
| 6 | parcel-tower | B08 | ten more is one floor up | 3 |
| 7 | puzzle-plates | D06 | rebuild wholes, tag half or fourth | 4 |
| 8 | market-crates | B07 | add crates and loose, pack ten | 4 |
| 9 | crate-sale | B09 | sell whole crates of ten | 3 |
| 10 | station-clocks | C06 | match digital and hand clocks | 5 |
| 11 | domino-doubles | E05 | one more pip, one more total | 2 |
| 12 | apple-scales | A15, A13 | same amount on both pans | 2 |

Ranks 6, 8 and 9 sit inside CV1 below: build them only if CV1 is not taken up.

Built 12-07 by `/canvas-primitive`: ranks 1-5 (full-box-first, sheep-pens, share-the-cake, block-copy, stair-builder; cleared by `/canvas-eval`, promotion owed) and ranks 7, 10, 11, 12 (puzzle-plates, station-clocks, domino-doubles, apple-scales; cleared by `/canvas-eval` 12-07, promotion owed). Ranks 6, 8, 9 wait on CV1. Apply entries clock-shop (C05) and moving-day (C02) built and cleared 12-07 (loop batch 3), promotion owed.

## Converge

| Strand | Signals | Target | Executor | Absorbs |
|---|---|---|---|---|
| CV1 base ten to 120 (B01, B02, B04, B07, B08, B09; 19 subskills) | open value space, 17% of the grade, one world for six families, G1 ceilings below the standard (base-ten-blocks clamps to 20, hundreds-chart stops at 100, no ten more/less) | base-ten-blocks G1 range to 120 with add-ones / add-tens / ten-less / subtract-tens tiers; hundreds-chart board to 120 with ten_more_less and count_back | `/add-eval-modes` base-ten-blocks, hundreds-chart | market-crates, crate-sale, parcel-tower would then duplicate |

## Modes, repairs, ambiguous

- add-mode `/add-eval-modes strategy-picker`: a think-addition subtraction strategy (OPS001-04-c).
- add-mode `/add-eval-modes pattern-builder`: keyless translate (PTRN001-02-b).
- add-mode `/add-eval-modes coin-counter`: match coin to value (MEAS001-07-b).
- repair `/eval-test eval-fix analog-clock`: the G1 band uses quarter hours; the standard is hours and half hours (MEAS001-03-a, -04-a, -04-d).
- repair `/eval-test eval-fix hundreds-chart`: board stops at 100 (NBT001-01-c).
- Gaps with no entry yet: G1 chart questions how many more / the total (MEAS001-06-b, -06-c; bar-model's is G2-3); which place decided a comparison (NBT001-04-c); pattern-builder forces repeating patterns at K-1, so growing patterns cannot reach G1 natively.
- Not a canvas (`not-canvas.json`): A03 fact recall, C09 coin identity (needs coin images).
- Ambiguous: none.

## Not verified

No generation run for any specialist; level 2 rests on one read-only agent's generator reads (paths and lines in `routeWhy`) and on `/canvas-eval` ledger verdicts. number-sequencer (B01) was named by the agent without a line read, so B01 stays at level 1. No play this audit.
