# Canvas eval 2026-11-28: batch 1 (substitution queue CS-41, CS-42, CS-43)

Three practice-studio plans on the frozen `system` display rebuilt as canvases, each written against `CANVAS_MANIPULATIVES` and the bus-stop pilot's judge findings. No existing spec covered any of the three objectives (checked every `serves.summary` for grades K-3 mathematics), so all three were built. Not promoted; the plan JSON files are untouched.

| id | tier | status | healed | look at when playing |
|---|---|---|---|---|
| snack-jar | pilot | new → cleared (2 rounds) | Round 1 must: the plate's spots for the eaten crackers in P3-4 were dashed circles like the jar's places but could not be tapped; now dark filled spots. Also: a jar tap after Eat applies instead of being swallowed; the whole jar takes a tap on P1-2 | Whether a grade 1 child fills the jar to the note's number on P4 ("6 left" is printed on the jar they fill), and whether the dark plate spots are seen at all on a dim tablet |
| sticker-compare | pilot | new → cleared (1 round) | Before the judge: duplicate misrules when the "more" number equalled known minus more; P1 moved from 4+2 to 5+3 (random play met the goal 4 of 8 times) | Whether a child counting a finished row by touching it removes stickers; whether the envelope gets tapped; P3-4 are fit `hard` (smaller unknown with "more" wording) |
| hundred-hops | pilot | new → cleared (3 blind rounds, 2 judge rounds) | After blind round 1: line ranges moved so all four rings show at rest (one far ring gave the direction away). Judge round 1 musts: the "kept the hundreds" misrule was reported on P1 and P5 where no ten passes a hundred; ten-hop arcs were hidden under the frog. Now gated on a real crossing; frog on a stem above its hops with a point on the line; P1 starts at 453 | New kind of interaction (tap the place a hop lands), so it is in the audit sample. Whether the small near rings are hit cleanly, and whether a child taps the far ring until it is gone on P1 and P5 |

## Problems

**snack-jar** (grade 1, within 10; said answer on all four)

| # | params | what changed | proof | miss | gate |
|---|---|---|---|---|---|
| 1 | eaten unknown, 7 → 4 left | every cracker drawn | tap 3 crackers out | takes out 4, the note's number | pass, easy 0.3 |
| 2 | eaten unknown, 10 → 6 left, jar wrapped | jar hidden by its label "10 crackers" (count back) | tap 4 out | takes out 6 | pass, medium; help unwraps |
| 3 | start unknown, 2 eaten, 4 left, Eat | the unknown is the start; Eat runs the story | fill 6, Eat | fills 4, the note's number | pass, medium |
| 4 | start unknown, 3 eaten, 6 left, no Eat | the test button is removed | fill 9 | fills 3, the plate's spots | pass, hard; help adds Eat, simplify 1 and 3 |

**sticker-compare** (grade 1, within 10; said answer on all four)

| # | params | what changed | proof | miss | gate |
|---|---|---|---|---|---|
| 1 | bigger unknown, Ben 5, 3 more | both strips open and lined up | 8 on Mia's strip | 3, the "more" number | pass, easy |
| 2 | bigger unknown, Ben 7 in an envelope, 2 more | known strip hidden (count on) | 9 | 2 | pass, medium; help opens the envelope |
| 3 | smaller unknown, Mia 7, 3 more than Ben | unknown is the smaller amount; story still says "more" | 4 on Ben's strip | 10, added | pass |
| 4 | smaller unknown, Mia 9 in an envelope, 2 more than Ben | known strip hidden | 7 | 11, added | pass, hard; help opens, simplify 6 and 2 |

**hundred-hops** (grade 2; said answer on all five)

| # | params | what changed | proof | miss | gate |
|---|---|---|---|---|---|
| 1 | 453, 200 more | hops of 100 | 2 far rings forward | 2 near rings (473) | pass |
| 2 | 228, 20 more | hops of 10 | 2 near rings forward | 2 far rings (428) | pass |
| 3 | 382, 30 more | tens pass a hundred | 3 near rings, past 400 | stops at 402 | pass |
| 4 | 806, 20 less | back, past a hundred | 2 near rings back | 2 far rings back (606) | pass |
| 5 | 913, 200 less, no numbers under the hundreds | support removed | 2 far rings back | 2 near rings back (893) | pass, hard; help shows the numbers, simplify 100 less |

## Counts

Cleared 3. Heal 0, reject 0, blocked 0.

Blind play: every problem of every canvas solved on the first Check in every round (4/4, 4/4 twice for snack-jar; 4/4 sticker-compare; 5/5 three times for hundred-hops). Fit: snack-jar P4 hard; sticker-compare P3-4 hard; hundred-hops P5 hard. Final judges: snack-jar ready / right, sticker-compare ready / hard, hundred-hops ready / right.

## Deviations from the brief

- **hundred-hops has 5 problems, not 4**, so each adds one thing (hundreds, tens, tens past a hundred, back, numbers hidden). The plan's fewest-hops trip has no single said answer and is not carried; the plan's "100 less" and "10 less" are.
- **snack-jar and sticker-compare stay within 10.** The plans used teen numbers (12 crackers, 5 left). A teen start in the same step as a wrapper or an envelope is two new things, which the pilot's judge faulted. Both programs take teen params (15 jar places, 12 strip places); a pool problem can add them.
- The gate wrote `library/pilot/<id>.json` and `library/pilot/index.ts` for the three ids, as it does on every pass. Nothing under `library/` was edited by hand.

## Open shoulds (not applied; each edit needs a new blind play and judge)

- snack-jar: P4's miss should be 6 (the note's number) rather than 3; plate spots are low contrast; taps fill the next place, not the touched one; P2 raises the start to 10 in the step that adds the wrapper.
- sticker-compare: a touch on any sticker removes one, so a child counting by touch can undo a correct row (make only the last removable); add "copied the other child's row" as a third misrule; the caption says "tap a place" but the strip fills from the left; the envelope invites a tap.
- hundred-hops: the near back ring covers the hundred tick at rest on P4-5; the line ends one hop past the target on P1 and P5; P3's wrong-place build runs off the line at 582; P5 offers a ring at 1013; "Hop it to 200 more" wording; nothing marks left as less.

## Stylebook (`canvasStyle.ts` not edited)

Conventions that were missing or in conflict:

1. **A spot that shows an amount but cannot be tapped.** The stylebook gives one look for "a place where something can go" (dashed outline). snack-jar drew the eaten crackers' spots that way and the judge made it a must. Needed: dashed means the child can put something there; a spot the world fills is drawn differently (a filled shadow).
2. **Dashed place stroke.** The stylebook says `#475569`. The bus-stop judge asked for a stronger outline on the child's empty seats, so these three use `#64748b`; the snack-jar judge then noted `#64748b` is the grab-border colour. One of the two needs to be written down.
3. **A hidden amount with its number.** Four canvases now use it (bus-stop curtain, jar wrapper, sticker envelope, and the hidden hundreds numbers in reverse). No convention says what the cover looks like, that it must sit on the thing it hides, or whether it reacts to a tap. Two blind players tried or expected to open one.
4. **Number line at a scale where a step is smaller than a label or a touch target.** "A tick at every step and numbers under the ticks" cannot hold for a three-digit line (a ten is 20px). Needed: label the larger unit only; a landing place under 44px gets an unseen larger shape; the moving thing sits above its hops with a point on the line (the judge's must on hundred-hops).
5. **Count-filled rows.** All three first-grade canvases fill the next place whichever place is tapped. No caption convention covers it ("tap the strip to add one" against "tap a place").

## Probe false positives

Monkey, minor, on 7 of the 13 problems (1-3 of 8 random plays reach an exact count on a one-counter goal). Same finding as bus-stop P2; that is now four canvases, so it meets the three-canvas threshold for a class fix in `canvasProbes.ts` (for a goal on one counter, compare the hit rate with 1 / the number of reachable values). Not changed here: probes were out of scope. One real hit: sticker-compare P1 at 4 of 8 (major) with the answer in the middle of the strip, fixed by moving the values.

## Audit sample for the user

`hundred-hops` (new interaction). Of the other two, `sticker-compare` (judge fit `hard`, blind player solved all).

## Spend

$0 model calls by the scripts (`canvas-check`, `canvas-eval`; no `canvas-author`, no Live, no replay). Subagents: 6 blind players and 5 judges, about 1.04M tokens.
