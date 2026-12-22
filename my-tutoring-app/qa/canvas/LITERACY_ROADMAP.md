# Literacy roadmap queue (12-21)

The work list behind `LITERACY_CANVAS_CATALOG.md`, one row per slice. Worked by `/literacy-roadmap`, which is made to
be looped (`/loop /literacy-roadmap`). Each run takes the first row that is `open` and whose `after` rows are `done`,
does it, and updates the row. Rows are in priority order.

Status words: `open`, `doing <branch>` (a run has it; a row left `doing` for more than a day is open again), `done
<date> <PR>`, `waiting Chris` (only a play or a yes from Chris moves it), `skip <reason>`.

A retire or split row has two halves. The loop does the first half (the packet: `serves`, `/canvas-eval`,
`canvas-manifest-bench`, a play list) and sets the row to `waiting Chris`. Chris plays the canvases and says yes; the
next run then removes the native modes. Nothing is removed from a native before Chris's play is written in its row.

## 1. Finish the K-1 hopper (`/canvas-primitive`)

| Row | Item | After | Status |
|---|---|---|---|
| LR-1 | Build `ed-press` (Then and Now Press: -s, -ing, -ed by a sentence cue; LA001-03-G) | | done 12-21 |
| LR-2 | Build `pick-the-path` (over, under, through, around, across routes to one finish; LA004-05-H) | | done 12-21 |
| LR-3 | Build `trace-every-letter` (stroke templates for all 26 letters, one letter group per problem; extend `letter-trails`'s stroke format). PK-K, so also a play-day line in `SESSION_NEW` | | done 12-21 (K only: 6-7 letters a problem is past the play-day bar, so no play-day line) |

## 2. Check what was built (`/canvas-eval`, free)

| Row | Item | After | Status |
|---|---|---|---|
| LR-4 | `/canvas-eval` on the 14 literacy canvases built 12-21. Two blind-play rounds and an independent judge; every problem solved blind; heals merged (picture swaps, word problems to pictures, Beat Builder, Blend Tiles and Then and Now Press to grade 1, preschool drag form, Pick the Path routes). Judge shoulds left in the canvases' notes | LR-1, LR-2, LR-3 | done 12-21 |

## 3. Retire packets (substitution queue gates 1, 2 and 4; gate 3 is Chris's play)

| Row | Native | Canvases | After | Status |
|---|---|---|---|---|
| LR-5 | `cvc-speller` (all 4 modes) | short-a to short-u, ladder, `make-a-word`, `vowel-sort` | LR-4 | waiting Chris. Packet: serves K-1 on every canvas; bench 12-21 (`qa/canvas/bench/manifest-2026-12-21-21-0[1-3].json`, on Chris's PC, $1.74): all placed, but the manifest still adds CVC Speller beside 6 of the 7 spelling canvases. Play: Short A to Short U Words, Vowel Sort, Make a Word. Spelling covers every consonant but q and y (both posted in All-Letter Post) |
| LR-6 | `spatial-path` | `pick-the-path`, `treasure-map`, `same-spot` | LR-4 | waiting Chris. Packet: serves K; bench 12-21 (`qa/canvas/bench/manifest-2026-12-21-21-0[1-3].json`, on Chris's PC, $1.74): all three placed; Treasure Map and Same Spot are in the library already. Play: Pick the Path |
| LR-7 | `letter-workshop`: split `trace` only. Its `copy` and `write` modes judge freehand ink with a Gemini vision call (`letterWorkshopJudge.ts`), which a canvas cannot do, so they stay | `trace-every-letter`, `letter-trails` | LR-4 | waiting Chris. Packet: serves K (Trace Every Letter) and PK (Letter Trails); bench 12-21 (`qa/canvas/bench/manifest-2026-12-21-21-0[1-3].json`, on Chris's PC, $1.74): both placed. Play: Trace Every Letter |
| LR-8 | `syllable-clapper`: split `build_parts` (the three spoken acts stay) | `three-beat-word` | LR-4 | waiting Chris. Packet: Beat Builder serves grade 1 only (its cards are printed and do not speak); the native's K `build_parts` would lose K coverage, so either keep `build_parts` for K or accept clap-the-word and robot-talk (PK) for K. bench 12-21 (`qa/canvas/bench/manifest-2026-12-21-21-0[1-3].json`, on Chris's PC, $1.74): placed. Play: Beat Builder |

## 4. Splits: hands-on modes leave the native, spoken modes stay

| Row | Native: modes that move | Canvases | After | Status |
|---|---|---|---|---|
| LR-9 | `letter-spotter`: `find_it`, `match_it` | `letter-hunt`, `case-jars`, `big-and-little-letters`, `letter-cookies` | LR-4 | waiting Chris. Packet: Case Jars serves PK-K, all 26 pairs; bench 12-21 (`qa/canvas/bench/manifest-2026-12-21-21-0[1-3].json`, on Chris's PC, $1.74): Case Jars and Letter Hunt placed. Play: Case Jars, Letter Hunt |
| LR-10 | `letter-sound-link`: `hear_see` | `all-letter-post`, `letter-post`, `letter-board`, `first-letter` | LR-4 | waiting Chris. Packet: bench 12-21 (`qa/canvas/bench/manifest-2026-12-21-21-0[1-3].json`, on Chris's PC, $1.74): All-Letter Post was NOT offered for its own objective (the manifest used First Letter, First Sound Basket and Letter Board); Letter Post and First Letter placed. Play: All-Letter Post |
| LR-11 | `sound-swap`: `swap_build` | `change-a-letter` | | waiting Chris. Packet: serves K-1; bench 12-21 (`qa/canvas/bench/manifest-2026-12-21-21-0[1-3].json`, on Chris's PC, $1.74): placed. Play: Change a Letter |
| LR-12 | `rhyme-studio`: `pair_build` | `rhyme-pairs`, `rhyme-house`, `word-family` | | waiting Chris. Packet: bench 12-21 (`qa/canvas/bench/manifest-2026-12-21-21-0[1-3].json`, on Chris's PC, $1.74): all placed. Play: Rhyme Pairs, Rhyme House |
| LR-13 | `picture-vocabulary`: `receptive_match`, `opposite`, `association`, `gradable_scale` | `into-the-picture`, `make-the-opposite`, `opposite-pairs`, `pack-the-bags`, `picture-web`, `picture-chain` | | waiting Chris. Packet: five of six canvases are in the library already (Chris approved them); bench 12-21 (`qa/canvas/bench/manifest-2026-12-21-21-0[1-3].json`, on Chris's PC, $1.74): all placed. Only a yes is needed (Opposite Pairs is still pilot) |
| LR-14 | `phonics-blender`: `build_blend` | `blend-tiles` | LR-4 | waiting Chris. Packet: Blend Tiles serves grade 1 (blends and digraphs are grade 1 phonics); bench 12-21 (`qa/canvas/bench/manifest-2026-12-21-21-0[1-3].json`, on Chris's PC, $1.74): placed. Play: Blend Tiles |
| LR-15 | `word-flip`: `build_inflect` | `one-and-many`, `ed-press` | LR-4 | waiting Chris. Packet: One and Many (library, K) and Then and Now Press (grade 1); bench 12-21 (`qa/canvas/bench/manifest-2026-12-21-21-0[1-3].json`, on Chris's PC, $1.74): both placed. Play: Then and Now Press |

## 5. Grade 1-3 builds (grade 2 and up has no literacy canvas)

Each is a hopper entry already; build it with `/canvas-primitive`. Lowest grade first.

| Row | Entry (grades, hopper file) | Status |
|---|---|---|
| LR-16 | `end-marks` (1-2, fundamentals-literacy) | done 12-21 |
| LR-17 | `contraction-press` (1-2, fundamentals-literacy) | done 12-21 |
| LR-18 | `compound-workshop` (1-2, fundamentals-literacy) | done 12-21 |
| LR-19 | `crossword-build` (2-3, fundamentals-literacy) | done 12-21 |
| LR-20 | `homophone-bakery` (2-3, fundamentals-literacy) | done 12-21 |
| LR-21 | `word-thermometer` (2-3, fundamentals-literacy) | done 12-21 |
| LR-22 | `sentence-telescope` (2-3, fundamentals-literacy) | done 12-21 |
| LR-23 | `root-tree` (3-4, fundamentals-literacy) | done 12-21 |
| LR-24 | `suffix-press` (3-5, curriculum-literacy-4-5): add grade 1 problems (-s, -ing, -ed, -er) beside `ed-press` | done 12-21 |
| LR-25 | `join-the-clauses` (3-5, curriculum-literacy-4-5) | done 12-21 |
| LR-26 | `rhyme-scheme` (3-5, curriculum-literacy-4-5) | done 12-21 |
| LR-27 | `clue-words` (3-5, curriculum-literacy-4-5) | done 12-21 |
| LR-28 | `plot-mountain` (3-5, curriculum-literacy-4-5) | done 12-21 |
| LR-29 | `prove-it` (4-5, curriculum-literacy-4-5) | done 12-21 |

## 6. Grow the hopper where no audit exists

| Row | Item | Status |
|---|---|---|
| LR-30 | `/curriculum-lumina-audit` Language Arts grade 1 (only `la-k` is audited), then `/canvas-backlog` on its open subskills | done 12-21 |
| LR-31 | The same for grade 2 | done 12-21 |

## Log

One line per run: date, row, what changed, PR.

- 12-21 LR-1: `ed-press` built (5 problems: dogs and one cat; jumping and frogs; kicked and kicking; rained, raining and an -s taken off; paints, painted, painting). `canvas-check` 5/5, pilot tier.
- 12-21 LR-2: `pick-the-path` built (over or under a log, through a tunnel or around the hill, across or around a pond, under a bridge, through a log then around a pond). `canvas-check` 5/5, pilot tier.
- 12-21 LR-3: `trace-every-letter` built: stroke templates for all 26 small letters (ball-and-stick, checked on one contact sheet), one letter group per problem, then b d p q. `canvas-check` 5/5, pilot tier.
- 12-21 LR-4 (first round): probes on all 14, blind play on 11. Heals: short-vowel pictures, Vowel Sort and Long or Short pictures, Beat Builder card counts, Then and Now Press to grade 1, Pick the Path routes, preschool drag form for Case Jars and All-Letter Post. Judge and second blind round still to run.
- 12-21 LR-4 done: two blind rounds and a judge on all 14; heals merged. LR-5 to LR-15 packets written (bench on Chris's PC, 29 of 30 placed, $1.74); all wait on Chris's play.
- 12-21 LR-16: `end-marks` (Sign Painter, 1-2) built: paint . ? ! on signs people hold; faces carry the meaning (asking with no asking word; What a big dog against What is your dog called). `canvas-check` 5/5, pilot tier.
- 12-21 LR-17: `contraction-press` (Word Press, 1-2) built: pop out the letters that leave and set the apostrophe (don't, I'm, it's, she'll, can't). `canvas-check` 5/5, pilot tier.
- 12-21 LR-18: `compound-workshop` (Word Workshop, 1-2) built on Beat Builder's mat: join two word cards for sunflower, snowman, starfish, toothbrush, ladybug, with decoys that fit one part. `canvas-check` 5/5, pilot tier.
- 12-21 LR-20: `homophone-bakery` (Sound-Alike Post, 2-3) built on the mailbox program: post each picture in the box with its spelling (sun son, pear pair, sea see, night knight, meat meet, hair hare). `canvas-check` 5/5, pilot tier.
- 12-21 LR-21: `word-thermometer` (Word Thermometer, 2-3) new program: hang word tags on a meter weakest to strongest (cold warm hot; crawl walk jog sprint; tiny to gigantic with fast left off; talk slid between whisper and shout; dry damp wet soaked with windy left off). Dropping on a full hook slides the others. `canvas-check` 5/5, pilot tier.
- 12-21 LR-22: `sentence-telescope` (Sentence Telescope, 2-3) new program: a fixed kernel grows with phrase cards slotted into sections labeled where? when? how?, chosen by what the picture shows (on the bed at night, slowly on the sand, happily in the snow in the morning, loudly in a tree after the rain). `canvas-check` 5/5, pilot tier.
- 12-21 LR-23: `root-tree` (Word Tree, 3-4) new program: graft prefix and suffix leaves onto a fixed root so each branch makes the word on its clue (player replay playful; helpless helper helpful; export portable transport import; photographer autograph paragraph), then pick the root a family shares (port, with sport as the miss). `canvas-check` 5/5, pilot tier.
- 12-21 LR-24: `suffix-press` (Ending Press, 1-4) new program: pull one lever (drop e, double, y to i) or none so base plus ending is spelled right; the rule is derived by code from the word's last letters. Problem 1 is the grade 1 step (jumping, helper, kicked, with hoping the only change). `canvas-check` 5/5, pilot tier.
- 12-21 LR-25: `join-the-clauses` (Clause Train, 3-5) new program: couple two thought cars with and, but, so or because plus a comma hook (comma before and, but, so; none before because in the middle); fix a run-on two different ways. `canvas-check` 5/5, pilot tier.
- 12-21 LR-26: `rhyme-scheme` (Rhyme Scheme, 3-5) new program: tag each poem line's ending with a letter so rhyming lines share one (AABB, ABAB, AABB with the rough/though trap, ABABCC, ABCB); lines read aloud on tap. The hopper's arrange-lines and beat-counter steps are left for a later program. `canvas-check` 5/5, pilot tier.
- 12-21 LR-27: `clue-words` (Clue Words, 3-5) new program: light up the words around a made-up word that give its meaning away, pick the meaning, and name the clue (says what it is, examples, opposite, what happens, no clue here). `canvas-check` 5/5, pilot tier.
- 12-21 LR-28: `plot-mountain` (Plot Mountain, 3-5) new program: raise or lower a point above each story event to draw the tension mountain (find the peak, set all heights, a late-peak story), and tag beginning, problem, turning point and ending. Shuffled-cards step left out. `canvas-check` 5/5, pilot tier.
- 12-21 LR-29: `prove-it` (Prove It, 3-5) new program: highlight exactly the sentences that prove a claim (stated event, feeling shown by actions, one of two topic sentences, a two-part claim) or tap No proof here. The doubter character is left out because its reaction would be the canvas's own verdict. `canvas-check` 5/5, pilot tier.
- 12-21 LR-19: `crossword-build` (Picture Crossword, 2-3) new program: spell picture-clued words on a full keyboard into a small crossword (cat and ant; fish, pig, hen, nut; bell, leg, egg; knife, knot, fish; cake, kite, hat); clues speak the word. `canvas-check` 5/5, pilot tier.
- 12-21 LR-30, LR-31: grade 1 and 2 Language Arts audits (`qa/curriculum-coverage/la-g1`, `la-g2`; snapshots fetched on Chris's PC). G1 9 of 65 subskills at level 2+, G2 3 of 62; every specialist route is level 1 until a generator read or `/eval-test`. 7 new hopper entries (`curriculum-literacy-1-2.json`: noun-sort, capital-fix, pronoun-swap, collective-corral, mirror-words, two-views, feature-finder) plus covers on built canvases. Not built: 14 canvases still wait on Chris's play. Phonics, sight words and spelling converge on the existing specialists (CV1). $0 model spend.
- 12-22 Letters, sounds and first reading as a ladder of small canvases (USER 12-22): 82 canvases on 8 shared programs (letter names and sounds three at a time, big and small partners, rhyme, joining and taking off sounds, two letters to one sentence, two little books, tracing by stroke), the word ladder's spelling canvases with help steps, and 49 kindergarten reading days. Order held by `LITERACY_NEEDS`. Three review rounds (blind play and judges). Open: q (qu) has no sound canvas; a tutor-voice listen by Chris; writing with no line to trace.
