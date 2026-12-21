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
| LR-4 | `/canvas-eval` on the 12-21 literacy canvases: `short-a-words` to `short-u-words`, `vowel-sort`, `all-letter-post`, `case-jars`, `long-or-short`, `blend-tiles`, `three-beat-word`, `ed-press`, `pick-the-path`, `trace-every-letter`. Heal what fails. End with the contact sheet as Chris's play list | LR-1, LR-2, LR-3 | open |

## 3. Retire packets (substitution queue gates 1, 2 and 4; gate 3 is Chris's play)

| Row | Native | Canvases | After | Status |
|---|---|---|---|---|
| LR-5 | `cvc-speller` (all 4 modes) | short-a to short-u, ladder, `make-a-word`, `vowel-sort` | LR-4 | open |
| LR-6 | `spatial-path` | `pick-the-path`, `treasure-map`, `same-spot` | LR-4 | open |
| LR-7 | `letter-workshop`: read the native's `copy` and `write` judge first. If a freehand judge must stay, this becomes a split of `trace` only | `trace-every-letter`, `letter-trails` | LR-4 | open |
| LR-8 | `syllable-clapper`: split `build_parts` (the three spoken acts stay) | `three-beat-word` | LR-4 | open |

## 4. Splits: hands-on modes leave the native, spoken modes stay

| Row | Native: modes that move | Canvases | After | Status |
|---|---|---|---|---|
| LR-9 | `letter-spotter`: `find_it`, `match_it` | `letter-hunt`, `case-jars`, `big-and-little-letters`, `letter-cookies` | LR-4 | open |
| LR-10 | `letter-sound-link`: `hear_see` | `all-letter-post`, `letter-post`, `letter-board`, `first-letter` | LR-4 | open |
| LR-11 | `sound-swap`: `swap_build` | `change-a-letter` | | open |
| LR-12 | `rhyme-studio`: `pair_build` | `rhyme-pairs`, `rhyme-house`, `word-family` | | open |
| LR-13 | `picture-vocabulary`: `receptive_match`, `opposite`, `association`, `gradable_scale` | `into-the-picture`, `make-the-opposite`, `opposite-pairs`, `pack-the-bags`, `picture-web`, `picture-chain` | | open |
| LR-14 | `phonics-blender`: `build_blend` | `blend-tiles` | LR-4 | open |
| LR-15 | `word-flip`: `build_inflect` | `one-and-many`, `ed-press` | LR-4 | open |

## 5. Grade 1-3 builds (grade 2 and up has no literacy canvas)

Each is a hopper entry already; build it with `/canvas-primitive`. Lowest grade first.

| Row | Entry (grades, hopper file) | Status |
|---|---|---|
| LR-16 | `end-marks` (1-2, fundamentals-literacy) | open |
| LR-17 | `contraction-press` (1-2, fundamentals-literacy) | open |
| LR-18 | `compound-workshop` (1-2, fundamentals-literacy) | open |
| LR-19 | `crossword-build` (2-3, fundamentals-literacy) | open |
| LR-20 | `homophone-bakery` (2-3, fundamentals-literacy) | open |
| LR-21 | `word-thermometer` (2-3, fundamentals-literacy) | open |
| LR-22 | `sentence-telescope` (2-3, fundamentals-literacy) | open |
| LR-23 | `root-tree` (3-4, fundamentals-literacy) | open |
| LR-24 | `suffix-press` (3-5, curriculum-literacy-4-5): add grade 1 problems (-s, -ing, -ed, -er) beside `ed-press` | open |
| LR-25 | `join-the-clauses` (3-5, curriculum-literacy-4-5) | open |
| LR-26 | `rhyme-scheme` (3-5, curriculum-literacy-4-5) | open |
| LR-27 | `clue-words` (3-5, curriculum-literacy-4-5) | open |
| LR-28 | `plot-mountain` (3-5, curriculum-literacy-4-5) | open |
| LR-29 | `prove-it` (4-5, curriculum-literacy-4-5) | open |

## 6. Grow the hopper where no audit exists

| Row | Item | Status |
|---|---|---|
| LR-30 | `/curriculum-lumina-audit` Language Arts grade 1 (only `la-k` is audited), then `/canvas-backlog` on its open subskills | open |
| LR-31 | The same for grade 2 | open |

## Log

One line per run: date, row, what changed, PR.

- 12-21 LR-1: `ed-press` built (5 problems: dogs and one cat; jumping and frogs; kicked and kicking; rained, raining and an -s taken off; paints, painted, painting). `canvas-check` 5/5, pilot tier.
- 12-21 LR-2: `pick-the-path` built (over or under a log, through a tunnel or around the hill, across or around a pond, under a bridge, through a log then around a pond). `canvas-check` 5/5, pilot tier.
- 12-21 LR-3: `trace-every-letter` built: stroke templates for all 26 small letters (ball-and-stick, checked on one contact sheet), one letter group per problem, then b d p q. `canvas-check` 5/5, pilot tier.
- 12-21 LR-4 (first round): probes on all 14, blind play on 11. Heals: short-vowel pictures, Vowel Sort and Long or Short pictures, Beat Builder card counts, Then and Now Press to grade 1, Pick the Path routes, preschool drag form for Case Jars and All-Letter Post. Judge and second blind round still to run.
