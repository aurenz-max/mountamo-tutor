# Canvas eval 2026-11-28: ten K canvases built from the hopper

Built by `/canvas-primitive <entry id>` from `qa/canvas/hopper/entries/` (Claude Code, no model call), then swept by
`/canvas-eval` in two batches of five. Every canvas passes `canvas-check` and is in the pilot tier.

| id | tier | status | healed | look at when you play it |
|---|---|---|---|---|
| calm-the-corner | pilot | new → cleared | Asks cut to 18 words; problem 1 tray widened (random play 4/8); problem 5 swapped `share it out` for `walk away` (a teacher accepts sharing a ball) | Does "take it away" read as fair to a child (everyone ends equal)? The hourglass for take turns |
| park-planner | pilot | new → cleared | Asks cut; shade widened to five cells (bench beside the trunk was refused); problem 4 slide moved under a shaded cell; lamp glows only in the park; bigger need pictures | Problems 4 (one bench, two wishes) and 5 (night) were rated hard by the blind player |
| what-is-a-zib | pilot | new → cleared | none | Everything depends on the tutor reading the clue sentences; problem 2 draws a cap under "It is cold" |
| picture-clues | pilot | new → cleared (3 rounds) | Goal accepts one true clue (it refused a right answer with one clue); balloon → butterfly; Mia drawn from behind; problem 2 offers happy/sad only; whole figure tappable | Problem 2 (no face): is the dropped ice cream readable? The pin step needs a tutor demo |
| main-idea-nest | pilot | new → cleared | Asks cut; problem 4 ask names both jobs; problem 3 gained a four-picture stray | Problem 3 (two busy cards) was rated hard; four-picture cards draw at 30px |
| find-the-page | pilot | new → cleared | none | Problem 3 (words only) needs the tutor to read the lines; long title overruns the cover on problem 4 |
| label-it | pilot | new → ready (not cleared) | 10px tolerance; body tested before legs; closed bud and pointed leaf; larger dot; leg, shirt and hat regions re-fitted over three judge rounds | Hit regions: drop dots on the edges of parts. `tum` and `tail` need the tutor. Problem 3 (leave a tag alone) rated hard |
| one-and-many | pilot | new → cleared | Asks 3-4 said the answer words; problem 4 cut from two irregular words to one (blind player: too hard) | Problems 3-4 need the tutor to read mouse and mice; pulling the s off (problem 2) |
| same-spot | pilot | new → cleared | Diagonal dead zone removed and on-top radius cut (a drop 20px off was refused); a dark ant became a ladybug | Caption says "the card above it" (a position word); habit alone answers problems 1-3 |
| fix-the-story | pilot | new → cleared | Problem 2 refused the ladder (a teacher accepts it over a puddle): now a hat; plank renamed log | Problem 2's puddle is three drops, which read as rain and pull toward the umbrella |

## Counts

cleared 9 · ready 1 (`label-it`) · heal 0 · reject 0 · blocked 0.

`label-it` used its three judge rounds. Each round found one more seam between a hit region and the drawing; the last
(a leg dot just under the shirt hem read as the shirt) is fixed and played, but that fix has no blind play or judge.
One more round would clear it.

Nothing was promoted. `--promote-cleared --yes` promotes every cleared canvas in the repo, so it is left to the user.

## What the blind players and judges found that the gate and probes did not

- A goal that refused a defensible answer, on five canvases (one true clue with the right answer; a bench beside the
  trunk; a shared ball; a ladder over a puddle; a dot on the top of a leg).
- An ask that named the answer (`one-and-many` 3-4) or named half the task (`main-idea-nest` 4).
- A problem too hard for K (`one-and-many` 4, two irregular plurals at once).
- A picture that disagreed with its ask (`picture-clues` 2).

## Probe false positives

None fixed. `monkey` minors on 2-4 choice trays are chance (1 in 2 to 1 in 4) and were left as read. `age-ask` was
right on every canvas it flagged: the first asks ran 19-34 words.

## Audit sample for the user

`picture-clues` (three rounds, new pin-then-answer interaction), `label-it` (not cleared, new drag-the-pointer
interaction), `park-planner` (grid placement with picture needs).

## Spend

$0 by this run (no model call). Blind players and judges were Claude subagents: 18 blind plays, 17 judge reads.
