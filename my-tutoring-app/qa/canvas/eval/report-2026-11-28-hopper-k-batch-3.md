# Canvas eval 2026-11-28: batch 3 from the hopper (five K canvases)

Built by `/canvas-primitive <entry id>` (Claude Code, no model call), then swept by `/canvas-eval`. Every canvas
passes `canvas-check` and is in the pilot tier.

| id | tier | status | healed | look at when you play it |
|---|---|---|---|---|
| e-on-the-end | pilot | new → cleared (fit: hard) | none | Problems 3-5 have no picture window: reading pin against pine is early grade 1 work and depends on the tutor. The pink toolbox as "kit" |
| bead-string | pilot | new → cleared | none | Red beside green for a colour-blind child (colour is the only cue). Problem 5, first bead missing: expect one wrong try |
| what-came-between | pilot | new → cleared (2 heals) | Problem 3 cut twice: an empty plate, then an egg and milk, could fairly go in the middle. Now egg and milk, [bowl of mix], whole cake | Problem 3: the bowl reads as empty unless the tutor says "cake mix"; the cake and the slice look like different cakes |
| tool-run | pilot | new → ready (not cleared) | Tractor (fair at the garage) became a milk bucket; spare helper on problem 1; spare tools on 3 and 4; clinic and garage pictures changed; larger helpers | Problem 4 (one ladder, two helpers who could use it). The plain blue bucket as a milk bucket. The dark stethoscope |
| made-from | pilot | new → cleared | none | Problem 3: nothing says a tray picture can be used twice (the tree feeds two machines). The gear circles look like dials |

## Counts

cleared 4 · ready 1 (`tool-run`) · heal 0 · reject 0 · blocked 0.

`tool-run` used its three judge rounds. Round 1 found the tractor; round 2 was ready with no musts, but the blind
player and the judge both noted a fair-looking wrong arrangement on problem 3, so its spare tool was changed and a
spare was added on problem 4; round 3 found that the new spare (a wrench) was itself a fair tool for the builder. It
is now a mixing bowl. That last edit passes the gate and probes but has no blind play or judge.

Nothing was promoted. `--promote-cleared --yes` promotes every cleared canvas in the repo, so it is left to the user.

## What the blind players and judges found that the gate and probes did not

- A wrong card or tool a teacher could accept, on two canvases (`what-came-between` 3, twice; `tool-run` 3 and 4).
  Each came from a distractor chosen to be tempting. A spare that fits nowhere at all is the safe distractor.
- No problem was rated too hard. `e-on-the-end` was rated hard overall by its judge.

## Probe false positives

None fixed. `monkey` minors on `e-on-the-end` (four states) and `what-came-between` (three cards) are chance.

## Audit sample for the user

`tool-run` (not cleared, two kinds of slot), `e-on-the-end` (judge fit: hard).

## Spend

$0 by this run (no model call). Blind players and judges were Claude subagents: 9 blind plays, 7 judge reads.
