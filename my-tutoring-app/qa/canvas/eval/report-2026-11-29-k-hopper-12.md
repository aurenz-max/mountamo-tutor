# Canvas eval 2026-11-29: 12 Kindergarten hopper canvases

Gate, function probes (tap-all, monkey) and look probes (small text, overlap, off-stage, touch targets, success colour) on all 12, a screenshot read of every problem, and heals for what failed. No blind player or judge was run, so none of the 12 is `cleared`. That step is still owed before promotion. Nothing was committed.

| id | tier | status before → after | healed | look at when playing |
|---|---|---|---|---|
| cups-to-fill | pilot | new → ready | none | P5: "more cups but lower water". Does a K child see the wide jar's lower line as fewer cups? |
| finish-the-shape | pilot | new → ready | none | P1: a bigger square drawn round the given pegs also passes |
| in-and-back-out | pilot | new → ready (1 heal) | The dial label hides once the last move is ended. Asks 1, 2 and 4 cut to 16-18 words | Whether a K child sets the dial before trying to tap bears (taps do nothing until it is set) |
| race-ribbons | pilot | new → ready | none | Queue: emoji facing comes from the font, so some animals face away from the window |
| sort-it-again | pilot | new → ready | none | Label then sort, two kinds of tap-tap. This is heavy for K |
| stepping-stones | pilot | new → ready | none | P4: counting down across 11 stones |
| sticker-chart | pilot | new → ready | none | Whether the crate (an optional counting aid) gets used |
| story-stage | pilot | new → ready | none | "Next part" between the two parts of the story. P5: one bank duck sits in the water |
| pet-shop-tanks | pilot | new → ready | none | P5: fewest moves with three tanks (grade 1) |
| my-day-strip | pilot | heal → ready (1 heal) | Before/after clue cards narrowed from 176 to 152 wide. P3's four clues ran 30px past each stage edge | Reading the before/after clue cards |
| then-and-now | pilot | new → ready | none | Dotted row lines run behind the "both" shelf |
| family-tree-story | pilot | new → ready (1 heal) | Faces 40 → 34 radius, generations 128 → 116 apart, tray step 100 → 86. P4-5 were 656px tall and tray name tags touched the next face | Story is printed. K needs it read aloud. P5: if Sam goes on the right, there is no circle under him |

## Counts

Ready 12. Heal 0, reject 0, blocked 0. Cleared 0: blind play and the judge have not been run.

## Probe false positives

- **age-phases** fired on 11 of 12, mostly where one tap-tap pair repeats: fill-then-pour, pick-then-place a card or button. It counts each pair as two switches. That meets the three-canvas threshold for a class fix in `canvasProbes.ts`: count a repeated pair as one phase. Not changed here, because probes were out of scope.
- **control-overlap** on my-day-strip P4 and then-and-now P4: a placed card resting on its dashed place. That is two canvases, below the threshold.
- **monkey (minor)** on cups-to-fill P2-3, finish-the-shape P2 and pet-shop-tanks P1/P3 (1-3 of 8). Each goal is the objective's own tolerance (any left > right, any triangle, an exact count one drag away). Not tightened.

## Gates

`npm run gates`: typecheck:lumina 0, guard + agent-kit tests 490/490, canvas gate 23/23 (all 12 included). The gate rewrote `library/pilot/<id>.json` for the three healed ids.

## Spend

$0. No model call (canvas-check and canvas-eval only, no subagents).
