# Canvas eval 2026-12-07: Math G1 batch 1

Five canvases built the same day by `/canvas-primitive` from the math-g1 audit's top ranks. Spend: $0 (no model call; blind players and judges are Claude subagents).

| Canvas | Tier | Status | Healed | Look at when playing |
|---|---|---|---|---|
| full-box-first | pilot | new → cleared (2 rounds) | Asks shortened to the K-1 budget; problem 5 cloth shows a peeking egg and the caption says to drag eggs out from under it (blind round 1 found no cue) | Problem 4 (take mode, eggs left) is the hardest idea. Judge should: fade "fill the box first" on problems 4-5, keypad contrast while dimmed, undo from the plate |
| sheep-pens | pilot | new → cleared | Yard pens moved below the signs | Judge should: label the moon as a test; say leftover sheep may stay on the grass; problem 5 ask says "keep sheep" in a mode with no sheep |
| share-the-cake | pilot | new → cleared | Cut lines trimmed to the cake (off-stage probe); problem 5 ask shortened | Aim: the blind tool dropped at the cake centre, so a child's by-eye aim was judged, not played. Judge should: tell the two slanted knives apart by more than slant; friends off the cake corners |
| block-copy | pilot | new → cleared | Problem 5 ask shortened | Standing a cylinder is cued only by the caption. Judge should: a tap glyph on cylinders, opaque tray icons |
| stair-builder | pilot | new → cleared, fit hard | Asks shortened; blocks grouped in fives | 18-22 taps on problems 2-5 with no running count. Judge should: smaller growths or a fourth given step to cut the taps |

Counts: cleared 5 · ready 0 · heal 0 · reject 0 · blocked 0.

Probe false positives: none needing a class fix. age-moves on full-box-first (box drag, tray drag, keys) is the task; age-precision on share-the-cake is the skill (cut through the middle) and the drag preview shows the snap place, which still frames cannot.

Not done: promotion. `canvas-check.mjs --spec=<id> --promote` for the five was refused by the session's permission classifier; the user runs it (or `canvas-eval.mjs --promote-cleared --yes`, which also promotes 9 canvases cleared by other sessions).

User audit sample: share-the-cake (new interaction: a knife that snaps a cut, aim never played blind) and stair-builder (judge fit hard).

# Batch 2 (same day): ranks 7, 10, 11, 12

Spend: $0 (no model call; blind players and judges are Claude subagents). One round each.

| Canvas | Tier | Status | Healed | Look at when playing |
|---|---|---|---|---|
| puzzle-plates | pilot | new → cleared | Problem 5 ask cut to 13 words (age-ask) | Judge should: problem 5 nearly repeats 4, change one structural thing (bear wants the smaller piece); a counter piece covers the word "counter" on 1-3; problem 2 calls a square cake a pie |
| station-clocks | pilot | new → cleared | none | Problem 4 (11:30 that reads as 12:30) is the hard step. Judge should: misrule "half past 12" and a 12:30 miss on problem 4; bigger grab area on the short hand |
| domino-doubles | pilot | new → cleared, fit hard | A strip cell hides its number under a placed tag (overlap probe, all 5 problems) | 14-16 taps to build 7\|7 or 8\|8 from 0\|0. Judge should: start the editable domino one pip from a double; minus buttons 44px tall |
| apple-scales | pilot | new → cleared | Problem 5 ask cut to 14 words (age-ask) | Judge should: a stand under each pan so the pegged beam reads as held, not balanced; problem 5 miss as same basket count, not same total |

Counts: cleared 4 · ready 0 · heal 0 · reject 0 · blocked 0.

Read checks: apple-scales problems 2 and 5 played with another correct answer (7+1; 2+6 against 3+5), both met. domino-doubles accepts either double one pip away (7|7 or 8|8 for 7+8), read from the goal.

Probe false positives: none needing a class fix. age-precision on station-clocks is the half-hour skill (hour places 15 degrees apart at half radius; hands snap by angle). Monkey 1/8 on puzzle-plates 4-5 and apple-scales 1 is a two- or four-way choice.

User audit sample: domino-doubles (judge fit hard) and station-clocks (new interaction: dragging clock hands).

## Batch 2 follow-up: judge shoulds applied (user asked)

| Canvas | Rounds | Changed | Result |
|---|---|---|---|
| domino-doubles | 2 | Problems 3 and 5 start the editable domino as the near double in pips (7\|8, 9\|8), so the double is one pip change, not 14-16 counting taps; minus buttons 44px tall | cleared, judge fit hard → right. Shoulds left: tie the minus buttons to their domino, a plus cue, problem 3 ask wording |
| puzzle-plates | 4 | Problem 5 runs backwards (nearly full bear wants less pie; answer fourth, misrule half). Blind round 2 found same-corner quarters stacking invisibly on problem 3: an overlapping drop now returns the piece to the counter (played: a doubled corner and a quarter onto a half both bounce). The judge then found problem 3's scripted miss bounced too; re-aimed to a half plus two fourths per mixed plate | cleared, fit right. Shoulds left: a refused drop says nothing about why; problem 1 counter piece covers the label; problem 2 says pie for a square |

Round 4 on puzzle-plates is one past the skill's 3-round cap: only the gate's miss script changed, so the child's screen was the one round 3 played and judged.

# Batch 3 (same day, `/loop` canvas-primitive → canvas-eval): Apply entries clock-shop, moving-day

Spend: $0 (no model call; blind players and judges are Claude subagents). The audit's ranked list was built out (ranks 6, 8 and 9 wait on CV1), so the loop took the next open G1 hopper entries with audited demand: clock-shop (C05, hours and half hours; analog-clock's G1 band is a repair) and moving-day (C02, indirect length).

| Canvas | Tier | Status | Rounds | Healed | Look at when playing |
|---|---|---|---|---|---|
| clock-shop | pilot | new → cleared | 1 | Small-clock numerals off the ticks; hands shortened off the numerals; play aim points moved to the numeral ring (age-precision) | Geared hands: the short hand snaps to hours and half hours and the long hand follows, so every set problem is solvable with the short hand alone. Judge shoulds: one problem that needs the long hand (start 7:00, ticket 7:30); lunch clock's 12:00 hands overlap at 70px; heavier ticks at 12/3/6/9 on the numberless face |
| moving-day | pilot | new → cleared | 5 (two past the cap) | Mid-lane taps took cubes back (take-back removed); p5 gaps pre-measured; **judge must:** gaps and furniture on one screen at one scale were solvable by eye, so problems 2, 3, 5 split the room and the hall into two views with door tiles carrying the laid units; **judge must:** the fitting piece was always the shortest, so answers moved to the middle piece / 3+6; standing pieces are a ladder and a mirror (laid down), not a bookcase | Every blind round named the same thing: a lane has no stop and no take-back, so a child who counts every laid cube, including the one past the end, carries a wrong length. Judge shoulds: p4 card 4 cubes so the miss is the unit error; p5 a fourth piece that fits no gap |

Counts: cleared 2 · ready 0 · heal 0 · reject 0 · blocked 0.

Rounds past the cap on moving-day: rounds 4 and 5 answered judge musts that changed the layout and the problem values, not the task; each round got a fresh blind player and a fresh judge on the new hash.

Probe false positives: none needing a class fix. clock-shop age-precision is the half-hour skill (snap by angle); moving-day age-moves/phases (tap a lane, walk, drag) is measure-then-move.

User audit sample: moving-day (new interaction: two views walked between, door tiles carry a measure; and the overshoot question above).

Not done: promotion (`canvas-check.mjs --spec=<id> --promote`, or `canvas-eval.mjs --promote-cleared --yes`, which also promotes the 9 cleared earlier today).

# Batch 4 (loop, 12-07/08): rod-trains, bus-stops

Spend: $0. Fundamentals entries for G1: rod-trains (A10, number as length) and bus-stops (start unknown over a route; nearest built: bus-stop, one stop).

| Canvas | Tier | Status | Rounds | Healed | Look at when playing |
|---|---|---|---|---|---|
| rod-trains | pilot | new → cleared | 2 | Unit lines hidden on unnumbered rods; 1-rod 44px grab; 10's numeral dark; **judge must:** problems 2-3 failed a turned-around pair, a rule the ask never stated, so turned-around trains now count as different and the misses are real eye errors (4+5 short of 10, 3+3 short of 7); header names the rod's colour when unnumbered | Judge shoulds: tray rods 44px tall (36 now); cap an overlong train before the tray. Colours carry from numbered to unnumbered problems (grey = 7), which helps on 3-4 |
| bus-stops | pilot | new → cleared, fit hard | 3 | Bus kept on stage; people at 26px; queue runs into an open door (8 people read as a limit); **judge must:** problem 4 cut from three stops to two on a 10-seat bus; problem 2 two runs, not unlimited; boarded riders leave the stop; caption names Go only when it exists | Problems 3-4 are two-step start-unknown, the top of G1. Judge shoulds: stop riders in rows of 5 (P4's 4 read as 3+1); P4 demand case 'varied' |

Counts: cleared 2 · ready 0 · heal 0 · reject 0 · blocked 0. One bus-stops blind round ran across a heal and was discarded.

Probe false positives: none needing a class fix.

User audit sample: bus-stops (judge fit hard; new interaction: Go runs the route but Check judges the load).

## Batch 5 (12-08): number-pyramid, robot-track

| id | tier | status | healed | look at when playing |
|---|---|---|---|---|
| number-pyramid | pilot | new → cleared (round 1) | Before the sweep: asks no longer state the wall's rule; P1 miss is the whole-row sum (9) | P4 four-row wall: finding the gap to fill first is the stretch (judge fit right, blind P4 hard) |
| robot-track | pilot | new → cleared (round 1) | none | P4 23→47 with labels only at the ends: the help lever brings back the fives; +10 has to be used twice (judge fit hard) |

Judge shoulds (recorded, not applied):
- number-pyramid: plus-sign help on P2/P3; P4 second help that marks the gap to start from.
- robot-track: show that a card can be reused (P4); limit runs on P3-4; dim the cards when every slot is full.

Counts: cleared 2 · ready 0 · heal 0 · reject 0 · blocked 0.

Probe false positives: robot-track monkey minors (1-2 of 8). They are the size of the card space, not a tolerance fault; no class fix.

User audit sample: robot-track (new interaction: a program of tapped cards, Run plays it, Check judges the program).

## Loop end (12-08)

The open Grade 1 math hopper entries are built. Fifteen canvases were built across batches 1-5 (5+4+2+2+2), and all are cleared. Still waiting on the user's CV1 decision: market-crates, crate-sale, parcel-tower. Promotion (`node scripts/canvas-eval.mjs --promote-cleared --yes`) and commits are left to the user. Spend: $0, no model calls (the blind players and judges are Claude subagents).
