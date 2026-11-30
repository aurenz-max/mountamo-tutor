# Canvas eval follow-up: blind play and judge for the 10 Kindergarten Language Arts canvases (2026-11-29)

Follows `report-2026-11-29-la-k-10.md`, where all 10 were read **ready** without a blind player or judge. This run did
blind play and the independent judge, healed what they found, and repeated both on every changed hash.

Result: **10 of 10 cleared** (9 on the first or second judge, into-the-picture after a final blind run and judge). All in the pilot tier, every gate (`canvas-check`) passes on the final
hash, and the gate rewrote each pilot tier entry. Nothing is promoted to the library yet.

How it ran: one fresh blind-player subagent per canvas per round (K child, at most 3 Checks a problem, no access to the
spec or program), one fresh judge per canvas per round that had not written or healed it (spec, program, screenshots,
probe findings, the blind report, the bar in `/canvas-primitive`; MUST vs SHOULD). Heals for round 1 were done by a
fresh healer subagent per canvas; later small heals by this session. No judge saw its own heal.

## What blind play and the judge found (none was visible to the gate or the probes)

| Canvas | Round-1 MUST (judge or blind) | Later finding |
|---|---|---|
| thought-bubble | p2's only clue was a written speech bubble the spoken ask never said (blind: too-hard, a non-reader guesses 1 in 3) | - |
| next-page | p4 refused Mouse+House+Moon, though page 3 says "It gets dark" and a moon sat in the tray (blind player built exactly that) | heal grew the peeking visitor past the 680 stage edge (off-stage probe) |
| make-the-opposite | p5 heat level 3 drew flames and steam (reads hot) but only level 4 passed | round 2: the scene still called level 3 "hot" and size 1 "small", so the tutor could call a refused try right |
| tell-about-my-room | p3's word buttons lit only when the cat was between, so the lit row gave away "between" | round-2 blind player could not put the cat under the bed (p4); it did not reproduce (`--blind` cat → `#under-bed` checks right, slot drawn above the bed in hit order); a fresh blind player and the judge confirmed |
| pack-the-bags | the bucket fit beach or bath (p3) and play or wash (p4); the goal refused one | - |
| into-the-picture | p3 stream drop zone was a box (refused water on the bend, took grass); "to the farm" pointed at nothing drawn | round 2: a crab dropped just below the pilings was refused; round 3: a gull dropped on the buoy's top tip was refused |
| riddle-cards | p1 clue 3 ruled out no card, so a correct board was refused until a pointless clue was opened | - |
| read-it-make-it | p2 map was a thin strip that read as a second rug beside the mat | - |
| letter-post | p3 ox (drawn as a bull) and otter (reads as beaver) made p3 a picture-vocabulary test | - |
| what-happens-next | p3 clue invisible (3.5px hole, 12px apple); p5 refused "the boy comes back and eats it"; the sandwich's hit circle sat on the boy, so a tap on the sandwich missed | - |

## Table

| Canvas | Tier | Status before → after | Healed | Look at when playing |
|---|---|---|---|---|
| pack-the-bags | pilot | ready → cleared | bucket → beach ball (p3/p4) with a new p3 miss (swimsuit in the bath); badges ⛄ 🚿 😋; yo-yo → puzzle, boomerang → kite; p4 ask stands alone; 7+ things fit in a bag; tapping a packed thing while holding one packs into that bag | 🏐 renders as a volleyball though the scene says beach ball; 8-item sorts are long for K |
| letter-post | pilot | ready → cleared | p3 umbrella/underwear (u) and octopus/olive (o), miss olive-in-u; p5 lowercase b beside d; 5+ parcels shrink to fit a box | picture naming (olive, underwear, yo-yo, yarn) is the residual risk: the tutor must name pictures on p3/p4 |
| riddle-cards | pilot | ready → cleared | p1 clues green/pond/jump with a turtle so every clue rules a card out; p4 "I keep your feet dry when it rains"; arrow on next clue; scene `newClue` | p3 dog/pig/cat are faces with no legs while the cow is full-body |
| read-it-make-it | pilot | ready → cleared | map is a folded paper sheet with a road and X, mat a fringed rug; top 22 units of a box count as on; light disc behind things | 🐀 reads as a mouse; p1/p3/p5 have one place, so only the noun is read |
| make-the-opposite | pilot | ready → cleared (4 heals, 3 rounds) | p5 flames only at the far end; ask drops left/right; tiny bear clearly tiny; scene words give the opposite word only to the far end | p1 random play meets the goal 4 of 8 (one-row intro, accepted by two judges); the shown bear is "huge" in the scene but "big" in the ask |
| next-page | pilot | ready → cleared | p4 extras sun/rabbit, miss Mouse+Pond; pond drawn as water; peeking visitor larger and inside the stage | p4's "it gets dark" is only heard; p3's peeking bird shows only a red sliver |
| into-the-picture | pilot | ready → cleared (4 heals, 3 rounds + a final blind/judge) | stream and pond hit-test the drawn shapes; barn drawn; p2 tree/burrow moved; crab zone is the water under the deck (84 deep); gull sits on the buoy and the buoy takes a drop 40 above its top | gull is a pink songbird emoji; p1 nearly trivial |
| thought-bubble | pilot | heal → cleared | p2 ask speaks the voice behind the door; p3 ask speaks "I'm not scared!" | p4 gaze arrow nearly gives the answer; p2 ask 21 words (age-ask minor) |
| tell-about-my-room | pilot | ready → cleared | words light once the ringed things are placed (not only when a word is true); p3 ask names all three; free floor spots show while holding a thing | p3 free arrangement of three things is hard (judge SHOULD: start bed and box placed); tapping the bed body while holding the cat does not drop it |
| what-happens-next | pilot | ready → cleared | hit circles on each piece's glyph (≥48px); p3 sack with a visible hole and apples falling each panel; p5 states floor/dog/table only; dog drawn eating; p2 ball states apart; p4 drip | tapping the dog or boy (drawn inside a piece) does nothing; p2 repeats p1's story |

Judge SHOULD items are recorded in each canvas's ledger judge notes; none was a fault a child would hit.

## Counts

cleared 10 · ready 0 · heal 0 · reject 0 · blocked 0. Promoted: none (left for `--promote-cleared --yes`).

## Probe false positives and class candidates

1. **age-precision replaces the proof's `ox`/`oy`** (`canvasProbes.ts` `precision()`), reported again by the
   read-it-make-it judge (p4/p5 0 of 4). Still unfixed; shared probe code, outside this session's scope.
2. **The blind runner cannot aim beside a covering shape.** Two blind players reported refusals that came from where
   they aimed, not from the canvas (tell-about-my-room p4 under-bed; the first dock report was half this). A `--blind`
   step can only target an id's centre plus offsets, so a player who picks the floor spot behind the bed hits the bed.
   Candidate: let `--blind` print the topmost id at each `canTouch` box centre, so the player sees what a tap there
   hits.
3. **A judge class worth a probe:** two canvases (make-the-opposite, next-page) had a scene word or a drawn state
   that called a refused answer right (a middle heat level drawn or named "hot"; a moon that fits "it gets dark").
   A probe could compare the scene text at the miss end with the scene text at the proof end and flag when the
   miss's scene uses the word the ask names.

## Spend

$0 for models: no Gemini call (`node scripts/gemini-spend.mjs`: none recorded for 2026-11-29). Subagents: about 55
Claude Code subagent runs (blind players, judges, healers), roughly 85-110K tokens each.
