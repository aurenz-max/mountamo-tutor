# Canvas eval: Kindergarten and Grade 1 science canvases (2026-11-29)

Ten new pilot-tier canvases built from `qa/canvas/hopper/entries/curriculum-science-K-1.json`, run through `/canvas-eval`. Each canvas went through the sweep (gate and probes), a screenshot read, then up to three rounds of a blind player and an independent judge. All ten end **cleared** and were promoted to the library on the user's go-ahead (`--promote-cleared --yes`, which promoted 45 of the 47 cleared canvases in the checkout; recut-to-add and split-the-array were refused because their spec has no `serves`, and they need tagging at the grade they were tested at).

| Canvas | Tier | Status before → after | What was healed | What to look at when you play it |
|---|---|---|---|---|
| push-to-park (K-1) | pilot | read → **cleared** (round 1) | Notches 22px apart (were 14px; a drag 20px off picked the next notch), truck starts further right, boxes 2-5; striped wallpaper and a rail on the plain wall | P5 is a single push with no retry: does a 5-year-old predict the pull from P1-P4? |
| bump-and-turn (K-1) | pilot | read → **cleared** (round 1) | Nothing. Flagged P4 (ball rolling down) judged a fair stretch: same slant as P1, Roll to test | The 4-position tap-to-turn cycle (2 positions never turn the ball); P3 ask "behind the ramp" is loose |
| shade-it (K-1) | pilot | read → heal → **cleared** (round 2) | Sandbox thermometer reads the whole sandbox (it read one spot and showed cool on a half-shaded sandbox); P2-P4 have no thermometers, the shade patch is the evidence; Sun rings labelled morning / middle of the day / afternoon and shown only when the Sun moves (P3-P4) | P5, the flagged two-way pick: the roof stands over the slide but its shade falls on the sandbox. Kept as the misconception check |
| right-stuff (K-2) | pilot | read → heal → **cleared** (round 2) | The bend test's floating pointing-hand emoji, which read as "use this test", is a drawn press arm, rod and pad | P3 needs two tests (bend, then the weight bridge shows paper tearing). Judged fair for K with the tutor; see SHOULDs |
| plant-needs-test (K-1) | pilot | read → heal → **cleared** (round 2) | P3: the calendar appears only once the star is on a pot (a page turned first locked the star on the bench, recoverable only by Start over); captions name the calendar only while it is on screen | P4 (four sun/water mixes with two cans) is the hard one for K; wet vs dry soil is a small cue on a phone |
| fit-for-here (1-2) | pilot | heal → **cleared** (round 1) | Nothing. P5 monkey major (random drag meets the goal 4 of 8) accepted: a 1-of-3 placement of a finished animal with a said answer, the last transfer item after four builds | P5 is easy (fur gives it away); P4 repeats P2's tree answer |
| like-the-parents (1-2) | pilot | read → **cleared** (round 1) | Round ears drawn bigger (r 17, pink inside) so P4's odd puppy reads at bed scale (the builder's flag) | P5 height pieces (short/tall sprouts) look alike apart from size |
| beaver-dam (K-2) | pilot | read → heal → **cleared** (round 2) | Beaver drawn in SVG sitting up, 62 tall: head clearly out at two layers, under at three, goal tied to that height (the emoji was nearly covered at two layers while the goal needed three); P1 dashed box (exactly three layers tall, it showed the answer) is now a footprint on the streambed | P1: mud dropped on a dam with no hole draws a mound but does not raise the water; the round-2 blind player needed one wrong Check there |
| buzzing-band (1-2) | pilot | read → heal → **cleared** (round 3) | P3: every rice grain peaks at one height and the goal reads that height (grains crossed the line at level 6 while the goal was false); line raised to 75 (level 8) after the true drawing let random slider drags pass 5 of 8; goal record corrected to "8 or more" | The flagged how-loud bar on P1-P2: both judges ruled it is not match-the-readout (no target drawn, it lights only after release). P4's shaking band is a faint blur in a still frame |
| daylight-hours (1-2) | pilot | read → heal → **cleared** (round 2) | P5 bed-tag boxes moved to the left edge before each season name (they sat over 8-9 in the morning and read as bedtime there); "afternoon" label on the bottom scale | The flagged 35px hours: markers snap to the nearest hour and drops 20px off still land 3 of 4 times; P3 count spaces are 33px wide (minor touch-target). Repeated hour numbers (two 7s) are the main load |

**Counts:** cleared 10 · ready 0 · heal 0 · reject 0 · blocked 0. Rounds: 4 canvases in round 1, 5 in round 2, 1 in round 3.

**Audit sample for the user** (about 1 in 10, plus disagreements and new interactions): **buzzing-band** (new kinds of interaction: pluck by drag, a finger that stops a vibration, a volume slider; and three rounds). Second choice: **shade-it** (the one the judge rated "hard" in round 1, now "right").

**Builder flags, as settled:**
- bump-and-turn P4: kept; judge and blind player rate it right for K.
- daylight-hours hour width: kept at 35px (18 hours in 680px); snap to nearest hour is in place; the touch-target and precision findings are minor.
- buzzing-band how-loud bar: kept; not match-the-readout.
- shade-it P5 two-way pick: kept as the misconception check; ask wording is a SHOULD.
- like-the-parents P4 small ears: healed.
- push-to-park plain wall: healed (wallpaper and rail).
- beaver-dam emoji: the P1 beaver is now drawn; the P4 fox and P5 animals stay emoji (judged not blocking).

**Probe false positives:** monkey hits on single-choice placements and sliders where chance is the cause, not a loose goal: fit-for-here P5 (major, 4/8, 1 of 3 places), plant-needs-test P3 (3/8, 1 of 4 pots), buzzing-band P3 (3/8, 3 of 11 slider levels), daylight-hours P5 (2/8, four on/off tags), push-to-park P1-P2 (1 notch of 6 parks). Age-moves on bump-and-turn and shade-it P4 count an optional test move (Roll, drag the Sun). Not fixed at the class: the monkey probe already grades below 50% as minor, and only one major hit was seen. Harness note from two blind players: the shade-it P5 snowflake has no id, so `--blind` does not list it as touchable (the child can drag it; the list understates).

**Judge SHOULDs not done** (recorded in each judge note):
- push-to-park: an end wall so an overshooting truck stays in view; P4 one Let go fires both lanes with nothing showing it.
- bump-and-turn: P2 ask "up the other side" reads oddly; P3 "behind the ramp" is loose.
- shade-it: P5 ask should name the thermometers (the foot of the slide stands in the shade); P4 knob moves both roof ends.
- right-stuff: tutor reminder on P3 that paper tore on the weight bridge in P2; P4 metal is a new, never-needed decoy; a dropped duplicate square gives no sign it was received; P5 repeats P1's need.
- plant-needs-test: wet soil and drops easier to see; P3 ask "turn the calendar" while no calendar shows yet; P4 abstract for K; P5 placed tag covers the dry soil.
- fit-for-here: a second finished animal in P5; P4 kept part should differ from P2; bigger coat swatches.
- like-the-parents: P5 short/tall sprouts drawn more distinct.
- beaver-dam: mud on a dam with no hole draws a 52px mound that looks like building (P1, P3); mud dropped before any stick vanishes; P3 door margin at the miss.
- buzzing-band: P1 loud threshold (55 of a 60 downward pull); P3 "without touching the drum" has nothing to break; P5 bell drawn rocking rather than the metal shaking.
- daylight-hours: P3 33px spaces; P5 spring 6-8 differs from the child's P4 spring; time-of-day words only under the last strip.

**Incident:** the round-2 beaver-dam judge ran `node scripts/canvas-eval.mjs --help`, which has no help flag and swept the 7 other changed specs in the checkout (hundred-hops, next-flash, picture-chain, slope-two-points, trade-day, treasure-map now `read`; rhyme-house `heal` with a no-controls finding on P1-P4). Those are other sessions' canvases; their ledger rows were re-measured on their current hash, nothing in their spec folders was edited, and no tracked tier entry of theirs changed.

**Checks:** gate passes on all ten (each re-sweep ran `canvas-check`, which refreshed the five healed tracked tier entries in `library/pilot/`); `npm run typecheck:lumina` 0 errors. Shared code (`canvas-check.mjs`, `canvas-eval.mjs`, probes, `canvasStyle.ts`, `compile.ts`, kit) untouched. Nothing committed.

**Spend:** no model calls by the canvases or scripts ($0 Gemini from this work). Subagents: 34 (17 blind players: 10 + 6 + 1 by round; 17 judges: 10 + 6 + 1), about 3.2M tokens in total.
