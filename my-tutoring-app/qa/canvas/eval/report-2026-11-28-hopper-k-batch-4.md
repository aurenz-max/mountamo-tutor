# Canvas eval 2026-11-28: batch 4 from the hopper (five K social studies canvases)

Built by `/canvas-primitive <entry id>` (Claude Code, no model call), then swept by `/canvas-eval`. Every canvas
passes `canvas-check` and is in the pilot tier.

| id | tier | status | healed | look at when you play it |
|---|---|---|---|---|
| pen-pal-day | pilot | new → cleared | Problem 1 ask cut from 20 words to 15 | Problem 3 (shower, swimming, bath: the water lure) was rated hard. Rice, porridge, tram and shower need the tutor to name them. Mai and Tom look alike |
| growing-up-line | pilot | new → cleared | none | Problem 2: the two ball photos differ by about one tick; the blind player swapped them once. The helmet reads as red hair. Problem 4 is easier than problem 2 |
| three-day-board | pilot | new → cleared (1 heal) | Problem 4: sliding the cards back a day was a fair answer that Check refused. The cards are now fixed and the child only moves the today marker | Problem 4 is one drag, so the tutor should ask why. The arrows between days are small. Problem 2 gives the days out of order |
| how-it-changed | pilot | new → cleared | none | The rocket as "how people get around". Fire and candle are both flames. The feather needs naming as a pen |
| town-errands | pilot | new → cleared (1 heal) | Problem 1 ask "Where in town does it go?" allowed the house; it now asks where Sam takes it. Problem 4 miss is the old key carried over. Bread is a baguette | Two cards on one building overlap. The mayor card and the town hall depend on the tutor. The key uses an equals sign |

## Counts

cleared 5 · ready 0 · heal 0 · reject 0 · blocked 0.

Nothing was promoted. `--promote-cleared --yes` promotes every cleared canvas in the repo, so it is left to the user.

## What the blind players and judges found that the gate and probes did not

- `three-day-board` 4: a second way to show the right state (slide the cards, leave the marker) that the goal
  refused. Found by the blind player; the first judge had passed it.
- `town-errands` 1: an ask loose enough to make a wrong building a fair answer.
- No problem was rated too hard. Rated hard: `pen-pal-day` 3 and `three-day-board` 4 (before its heal).

This batch ran the blind player and the judge at the same time on each canvas, which halves the wait. The judge then
works without the blind report; both second-round judges were given the first-round blind report.

## Probe false positives

None fixed. `monkey` minors on `three-day-board` 4 and `how-it-changed` 3 are chance (one drag, three or four places).
`age-ask` was right on both asks it flagged.

## Audit sample for the user

`three-day-board` (the ask carries the days; a draggable today marker), `pen-pal-day` (strings between two rows).

## Spend

$0 by this run (no model call). Blind players and judges were Claude subagents: 7 blind plays, 7 judge reads.

## Later the same day: `label-it` and `tool-run` cleared (user asked)

- `tool-run`: a fourth blind play and a fresh judge on the round 3 version. No musts; the judge checked every tool
  against every helper on each problem. The blind player needed a second Check on problem 4 (the shared ladder).
- `label-it`: three more rounds. During them the user changed problem 3 (the decoy is `bag`, dragged into a
  "not here" box); the rounds ran on that version. Round 4 found the hat brim reading as head; round 5 found that the
  round 4 fix had drawn the cat legs higher than their hit boxes; round 6 found no seam, and its blind player dropped
  on fourteen edge spots with none refused.
- The cause of the six rounds on `label-it` is that the hit regions are a second table kept by hand beside the
  drawing. A canvas that needs "which drawn part is under this point" should draw from one table of shapes and test
  the same table. Queue item for `/canvas-primitive`, not done here.

Spend: $0 (no model call). Subagents: 4 blind plays, 4 judge reads.
