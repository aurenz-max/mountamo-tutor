# Canvas eval 2026-11-29: 4 Kindergarten hopper canvases

Gate, function probes (tap-all, monkey) and look probes on window-fixer, year-wheel, who-helps and safe-walk, a screenshot read of every problem, a second correct path played where the objective allows one, and heals for what failed. No blind player or judge was run, so none is `cleared`; that step is still owed before promotion. Nothing was committed.

| id | tier | status before → after | healed | look at when playing |
|---|---|---|---|---|
| window-fixer | pilot | read → ready (1 heal) | P1 started with guide lines that drew the two triangles inside the square, which is the answer. Removed; guides stay the help lever | P5: all 8 pieces must go in, two holes filled two ways. Long for K |
| year-wheel | pilot | read → ready | none | P3-5 season colours are unlabelled. P5: 11 footprints round the join |
| who-helps | pilot | read → ready (1 heal) | P1 drew an empty "tools" panel (no tools in P1): hidden when a problem has no tools. P4 ask 21 → 17 words | Whether a K child knows the toolbox and paw buildings are the plumber and the vet |
| safe-walk | pilot | heal → ready (1 heal) | No tile had a pointer cursor, so the probes found nothing to touch (5 majors) and random play was not really tried. Tiles now show a pointer. The lit walk signal glowed green only on the right walk (P2): it now glows white, like a real walk light | The Wait button shows only at the kerb. Whether a child finds it |

Route canvases: in who-helps and safe-walk the route is drawn by sliding over tiles. Tap-all and random play (8 runs) met no goal on any problem of either, re-run after safe-walk's cursor heal. Both goals check properties of the route (no closed tile; no road, bike-lane or red-hand tile), so a different correct route also passes: who-helps P5 down column 1 and safe-walk P3 along row 1 and back along row 3 both met the goal. Safe-walk's walk light changes on Wait whether or not the walk is right (P5's miss also waits), so it is part of the world, not a verdict.

## Counts

Ready 4. Heal 0, reject 0, blocked 0. Cleared 0: blind play and the judge have not been run.

## Probe false positives

- **age-phases / age-moves** on all four: tap-a-piece then tap-a-place pairs, and route canvases counted as tap, drag and wait moves. Same class as the 12-canvas sweep's note (count a repeated pair as one phase in `canvasProbes.ts`); not changed here.
- **verdict-colour** on safe-walk P2 was a real finding in effect (green only after the right action), healed rather than waived.
- **control-overlap** on year-wheel P1: the given winter label sits over its own slot. Not a fault.

## Spend

$0. This skill calls no model.
