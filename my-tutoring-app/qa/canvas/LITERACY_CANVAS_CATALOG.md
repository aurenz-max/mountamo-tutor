# Literacy canvas catalog (12-21)

What literacy has today, and which native primitives canvases could replace. Read from `main` at `2460389`
(after PR 56): `service/manifest/catalog/literacy.ts`, the 471 canvas specs in `qa/canvas/specs`, and the hopper
entries in `qa/canvas/hopper/entries`. Components were sized, not read whole, so each item still starts with a read
of the native before anything is removed (the queue's own rule).

## The plan this follows

`qa/canvas/CANVAS_SUBSTITUTION_QUEUE.md` is the general "retire a primitive, replace it with a canvas" plan. Three
things in it decide literacy:

- **R3 (11-22):** a primitive whose content a model writes per topic gets better as the model gets better, so it
  stays native. A hand-written sim stays at the quality of the day it was written, so it is rebuilt as a canvas.
- **Canvas limits (hopper rule 4):** no microphone or phoneme judging, no word library, no model-written content, no
  open speech. A spoken mode cannot move to a canvas.
- **"Keep native: all K-2 literacy" (decided 11-16).** This catalog proposes reopening that for the hands-on modes
  only, because the word ladder (PRs 54 to 56) showed fixed-word canvases do CVC spelling well. Chris's call.

## Counts

| | Count |
|---|---|
| Native literacy primitives | 39 (all have a model-written generator; 36 have a boss) |
| Built literacy canvases (`serves` LANGUAGE_ARTS) | 114: PK 81, K 36, grade 1 6, grade 2+ **0** |
| Literacy hopper ideas not built | 37 (27 fundamentals G1-4, 10 for G3-5) |

So canvases already carry PK and K. Grade 1 and up is almost all native, and that is where the backlog sits.

## Verdicts

- **Retire:** a canvas set can carry every mode. Gate per the queue: `serves` covers the grades, `canvas-check` and
  `/canvas-eval` pass, Chris plays it, `canvas-manifest-bench` places it. Then remove catalog, registry, generator,
  component and tester row in one slice.
- **Split:** the tap and build modes move to canvases and are removed from the native; the spoken modes stay.
- **Keep native:** spoken, model-written passages or typed writing judged by a model. Canvases near it are listed so
  the manifest has a hands-on option, but nothing is removed.

### A. Retire candidates (4; CVC Speller held, see the alphabet check)

| Native (lines, modes) | Grades | Canvases that cover it | What is left / to build |
|---|---|---|---|
| `cvc-speller` (766, 4) | K-1 | `first-letter`, `finish-the-word`, `last-letter`, `middle-letter`, `word-in-order`, `word-with-extras`, `change-a-letter`, `word-family`, `make-a-word` | **Held (12-21 alphabet check, below).** The ladder covers the spelling action but not the alphabet or all five vowels. Not retire-ready |
| `spatial-path` (436, 1) | K | `treasure-map`, `same-spot`, `behind-the-tree`, `octopus-hide`, `up-and-down`, `tell-about-my-room` | Geometry is code-owned, so it is a hand-written sim under R3. **Build `pick-the-path`** (over / under / through / around / across routes, one shared finish) or confirm `treasure-map` covers route shape |
| `letter-workshop` (464, 3) | K (not stated) | `letter-trails`, `chalk-shapes`, `letter-maker`, `mend-the-letter`, `letter-twins` | Code owns the letter templates (no model content), so R3 applies. `trace` is covered. `copy` and `write` judge a freehand letter for form, which hopper rule 4 calls not-a-canvas: read the native's judge first. If those two must stay, this becomes a Split |
| `syllable-clapper` (488, 4) | K | `clap-the-word`, `robot-talk` (both PK) | The three spoken acts (blend, count, delete) stay unless Chris drops them. Retire only `build_parts` → **Split** if the acts stay. Listed here because both canvases are PK and K needs a step up: **build `three-beat-word`** (tap syllable cards into a word with N parts) |

### B. Split: hands-on modes move to canvases (11)

| Native | Grades | Modes that move → canvas | Modes that stay native |
|---|---|---|---|
| `letter-spotter` | K | `find_it` → `letter-hunt`; `match_it` → `big-and-little-letters`, `letter-cookies` | `name_it` (spoken) |
| `letter-sound-link` | K-1 | `hear_see` → `letter-post`, `letter-board`, `first-letter` | `see_hear`, `keyword_match` (spoken) |
| `sound-swap` | K-2 | `swap_build` → `change-a-letter` | addition, deletion, substitution (spoken phonemes) |
| `phonics-blender` | K-2 | `build_blend` → **build `blend-tiles`** (bl + ock, l + amp, on the word-ladder letter mat) | cvc, cvce_blend, digraph, advanced (read aloud) |
| `rhyme-studio` | K-2 | `pair_build` → `rhyme-pairs`, `rhyme-house`, `word-family` | recognition, identification, collection (spoken) |
| `word-flip` | K-2 | `build_inflect` → `one-and-many` (plural); **build `ed-press`** for past tense, or widen hopper `suffix-press` down to G1 | the six spoken tiers |
| `picture-vocabulary` | K-1 | `receptive_match` → `into-the-picture`; `opposite` → `make-the-opposite`, `opposite-pairs`; `association` → `pack-the-bags`, `picture-web`; `gradable_scale` → `picture-chain`, hopper `word-thermometer` | naming, sentence_frame (spoken) |
| `word-builder` | 1-8 | `build_affix` → hopper `suffix-press`, `root-tree`, `compound-workshop`, `contraction-press` | four spoken morphology tiers |
| `spelling-pattern-explorer` | 1-6 | `pattern_build` → `e-on-the-end` (long vowel), hopper `crossword-build`, `homophone-bakery` | the typed tiers (model-filled patterns) |
| `sentence-builder` | 1-6 | `build_sentence` → `word-steps`, `read-it-make-it`; hopper `sentence-telescope`, `join-the-clauses`, `end-marks` | simple to compound-complex tiers (model sentences) |
| `poetry-lab` | K-6 | `rhyme_hunt` → hopper `rhyme-scheme` | analysis, composition |

### C. Keep native (24), with the canvases beside them

| Native | Why it stays | Canvases / hopper ideas beside it |
|---|---|---|
| `phoneme-explorer` | phoneme judging (spoken) | `first-sound-basket`, `sound-spy`, `sound-boxes` |
| `word-sorter` | every answer spoken, sorts by sound | `pack-the-bags`, `picture-web` |
| `word-workout` | reading aloud | `read-it-make-it` |
| `decodable-reader` | model passages, read aloud | `read-it-make-it`, `print-page` |
| `read-aloud-studio` | fluency, read aloud | none |
| `you-and-me` | spoken pronouns | none |
| `oral-sentence-studio` | open speech | `tell-puppy`, `tell-the-tale` |
| `story-ribbon` | open speech retell | `story-train`, `three-pigs-next`, `next-page` |
| `story-talk` | listening comprehension, spoken | `bunnys-day`, `what-happened` |
| `story-bridge` | two model-written stories | `fix-the-story` |
| `interactive-book` | model-written book | `find-the-page`, `label-it`, `picture-clues` |
| `story-map` (1648 lines) | model narrative per topic | `story-train`; hopper `plot-mountain` |
| `character-web` | model narrative | `thought-bubble`; hopper `comic-talk`, `dress-character` |
| `genre-explorer` | spoken, model texts | hopper `fact-page` |
| `text-structure-analyzer` | spoken, model texts | hopper `domino-story` (cause-effect) |
| `sentence-analyzer` | spoken parts of speech | hopper `action-theater`, `grocery-commas` |
| `evidence-finder` | model passages | hopper `prove-it` |
| `context-clues-detective` | model passages | `what-is-a-zib`; hopper `clue-words` |
| `figurative-language-finder` | model passages | hopper `said-swap` |
| `paragraph-architect` | typed writing | `main-idea-nest`; hopper `main-idea-table` |
| `story-planner` | typed writing | `tell-the-tale` |
| `opinion-builder` | typed writing | none |
| `revision-workshop` | typed writing, model-judged | hopper `said-swap`, `sentence-telescope`, `headline-desk` |
| `reading-repair-studio` | model sentences, spoken repair | none |

## New canvases this catalog asks for

Needed before a native can retire or split (6): `vowel-sort`, `pick-the-path`, `three-beat-word`, `blend-tiles`,
`ed-press`, plus `suffix-press` widened to grade 1. Each would go into the hopper first (`/canvas-backlog`), then
`/canvas-primitive`.

Already in the hopper and named above as split targets (14): `suffix-press`, `root-tree`, `compound-workshop`,
`contraction-press`, `crossword-build`, `homophone-bakery`, `word-thermometer`, `sentence-telescope`,
`join-the-clauses`, `end-marks`, `rhyme-scheme`, `plot-mountain`, `prove-it`, `clue-words`.

## Suggested order

1. `cvc-speller`: closest to done (9 ladder canvases built). Build `vowel-sort`, then run the queue's four gates.
2. `spatial-path`: one native mode, six canvases nearby, R3 applies cleanly.
3. The PK-K splits whose canvases are all built: `letter-spotter`, `letter-sound-link`, `sound-swap`, `rhyme-studio`,
   `picture-vocabulary`. Each is a mode removal, not a deletion.
4. Grade 1-3 builds from the hopper, since grade 2 and up has no literacy canvas at all.

## Play days

Since PR 57 (12-21), play days have a Letters and words session. A new literacy canvas reaches play days through
`SESSION_NEW` in `playSessions.ts` (First Letter and Finish the Word were added that way), so each canvas built from
this catalog for PK-K should get a line there too.

## Alphabet check for CVC Speller (12-21, asked by Chris)

Read with the `/curriculum` skill's `curriculum-fit` records: `qa/curriculum-coverage/review.json`, `requirements.json`
and `la-k/audit.json` (published K Language Arts), plus `service/literacy/letterGroups.ts`.

**What the curriculum asks of it.** CVC Speller `spell_word` is the reviewed home of five K subskills, one per short
vowel: *Encode CVC words with short a / e / i / o / u* (examples: cat map van sad tap bag; hen wet leg bed men red;
sit pig fin big lip win; dog hot mop log top; sun bug cup mud run). It is also a candidate for *identify the medial
sound*, *segment a CVC word into three phonemes* and `LA001-03-D` (blend and segment with manipulatives), and the
audit routes `LA001-03-C` (long vs short vowel) to it as a new mode.

**What CVC Speller covers.** It draws fresh words every session from the four cumulative letter groups, which hold
the whole alphabet: s a t i p n · c k e h r m d · g o u l f b · j z w v y x qu.

**What the 9 ladder canvases cover.** Fixed problems (the same words every time). Words spelled: sun map bus dog cat
mug hen pig cap pan cup bed fox hat can log, plus the -at, -ug, -en, -un families.

| Gap | Detail |
|---|---|
| Letters never spelled | **j, k, qu, v, w, y, z** (x appears once, in fox). The curriculum's own examples van, wet, win, men, red, mud, run, hot, mop, top, lip, fin are not in any canvas |
| Short i is thin | pig is the only short-i word spelled from scratch (pin appears only as a start word). Short e has hen and bed |
| No variety | A canvas replays the same 4-5 problems. CVC Speller gives a new draw each session, which is what lets five vowel subskills be practised more than once |
| Per-vowel homes | No canvas `serves` names a vowel subskill, so the five encode subskills would lose their reviewed home |

**Same problem in the letter splits.** No letter canvas covers all 26 letters either: `letter-post` has 15, `alphabet-bug`
reaches p, `big-and-little-letters` 12, `letter-hunt` 9, `letter-board` 5. Removing the tap modes of `letter-spotter`
or `letter-sound-link` would also drop letters. **Those two move from Split to Keep native** until canvases carry the
full alphabet.

**What would make CVC Speller retire-ready** (any of these is a build, not a removal):

1. Five vowel canvases (`short-a-words` ... `short-u-words`), each spelling words across all four letter groups, so
   every letter is spelled somewhere, with `serves` naming its vowel subskill.
2. Or a canvas whose problems are drawn from a code-owned word list per letter group (no model, so it stays inside the
   canvas rules). Today a lesson serves a spec's fixed problems (the first five), so this needs a runtime change.
3. The `vowel-sort` canvas for `word_sort`, and a long-vs-short canvas for `LA001-03-C`.

Until one of those lands, CVC Speller stays native and the ladder canvases sit beside it as the hands-on warm-up.

## Hopper entries added (12-21, Chris: "increase the hopper")

14 entries in `qa/canvas/hopper/entries/curriculum-literacy-K-1.json`, each with `covers` on the K Language Arts
audit (la-k):

| Entry | Covers | Fills |
|---|---|---|
| `short-a-words` (van jam cab rat yam) | Encode CVC short a | CVC Speller, per vowel |
| `short-e-words` (web jet leg bed pen) | Encode CVC short e | same |
| `short-i-words` (zip kid six pig pin) | Encode CVC short i | same |
| `short-o-words` (fox mop log box pot) | Encode CVC short o | same |
| `short-u-words` (sun bug cup hut nut) | Encode CVC short u | same |
| `vowel-sort` | medial sound | CVC Speller `word_sort` |
| `long-or-short` | LA001-03-C | the audit's open long/short family |
| `case-jars` | Letter Groups 1-4, LA001-03-A | Letter Spotter `match_it`, all 26 letters |
| `all-letter-post` | Letter-Sound Groups 1-4, LA001-03-B | Letter Sound Link `hear_see`, all 26 letters |
| `trace-every-letter` | Letter Formation Groups 1-4 | Letter Workshop `trace`, all 26 letters |
| `pick-the-path` | LA004-05-H | Spatial Path |
| `three-beat-word` | count syllable parts | Syllable Clapper `build_parts` |
| `blend-tiles` | LA001-03-F | Phonics Blender `build_blend` |
| `ed-press` | LA001-03-G | Word Flip `build_inflect` (-s, -ing, -ed) |

The five short-vowel canvases together spell every consonant and qu (b c d f g h j k l m n p qu r s t v w x y z). The
three letter canvases each give one problem per curriculum letter group, so each covers all 26 letters.

## Built (12-21)

`short-a-words` to `short-u-words` are built on the word ladder's letter mat (5 problems each: vowel given, exact
letters, a wrong vowel in the bin, red vowels taken away, a bigger bin). All five pass `canvas-check` 5/5 and sit in
the pilot tier. Words were changed from the hopper draft to ones with a clear picture: together they spell every
consonant except q (qu needs two letters in one place; `all-letter-post` carries it). `zip` is drawn as the
zipper-mouth face, the weakest picture; a tap says its name.

**Quality sweep (12-21, LR-4).** A blind play of every new literacy canvas found pictures a child names another way
(mop drawn as a broom, rat read as mouse, pot as soup, kit as a toolbox) and printed-word problems too hard for K.
Healed: the short-vowel words are now van map hat ram bat / web jet leg bed ten / zip kid six pig lip / fox dog log
box hot / sun bug cup hut nut (every consonant but q and y; `all-letter-post` posts both); Vowel Sort and Long or
Short use only clear pictures (Long or Short's word problems became pin pine tub tube and bee tree goat); Beat
Builder's last two problems show one picture with 5 and 6 cards; Then and Now Press serves grade 1 only (every
problem rests on reading a sentence); Pick the Path has three routes or more per problem; Case Jars and All-Letter
Post have a preschool form (drag, bigger parcels, no title or caption), as in Letter Board.

Not in play days: play days take only canvases that serve PK (`isPreschoolCanvas`), and spelling a whole CVC word is a
K skill, like the ladder rungs after Finish the Word. `case-jars`, `all-letter-post` and `trace-every-letter` are the
hopper entries that could serve PK and go into play days once built.

`vowel-sort` and `all-letter-post` are built on one mailbox program widened from Letter Post (up to 7 boxes and 14
parcels; a box can accept a list, so cat and kite go in c or k). Both pass `canvas-check` 5/5, pilot tier.

- `vowel-sort` (K-1): two boxes up to all five vowels, words sharing first or last sounds, then 8 pictures across all five with the close e and i pair. (A printed-words last problem was dropped: a child could match the letter by sight without hearing the vowel.)
- `all-letter-post` (PK-K): one problem per letter group (s a t i p n; c k e h r m d; g o u l f b; j z w v y qu),
  then b d p g look-alikes. Every letter sound except x, which no common picture word starts with; x is spelled in
  six, fox and box. It is in play days through `SESSION_NEW` on Letter Board Day; a play day shows 4 problems, which
  are exactly the four letter groups.

With these, CVC Speller's four modes all have canvases (spell_word and fill_vowel: the short-vowel canvases and the
ladder; make_word: make-a-word; word_sort: vowel-sort). Its retirement still runs the queue's gates: Chris plays
them, they are promoted, and `canvas-manifest-bench` places them on its objectives.

`case-jars` (PK-K) is built on the same mailbox program, drawn as jars: small letters (printed parcels) go into the
jar of their capital, one letter group per problem (all 26 pairs), with a d that has no jar on the G O U L F B round
and a b d p q round last. `canvas-check` 5/5, pilot tier; in play days through `SESSION_NEW` on Birthday Day.
With it, Letter Spotter's `match_it` has a full-alphabet canvas. `long-or-short` (K-1) posts pictures into a Short or Long box (cap and cape, kit and kite, tub and tube, then go, me
and bed). `blend-tiles` (K-1) builds a picture's word from onset and rime cards (st + op, sh + ip, l + amp, fr + og,
ch + i + ck). `three-beat-word` (Beat Builder, K-1) builds a word one syllable card per beat, up to four beats
(wa ter mel on); its card bin wraps into two rows. All three pass `canvas-check` 5/5, pilot tier.

`ed-press` (Then and Now Press, K-1): each card is a sentence with one word in a press; the child stamps -s, -ing, -ed or
no ending so the word fits (yesterday, now, is, two are the cues; tapping the picture reads the sentence as it
stands). With it, Word Flip's `build_inflect` has canvases for all three endings. `canvas-check` 5/5, pilot tier.

`pick-the-path` (K): every route runs from the rabbit to the same tree, so only the way it passes each thing (over,
under, through, around, across) can be right; side view for over and under, a map for the rest, and two things in a
row last. It gives Spatial Path its canvas. `canvas-check` 5/5, pilot tier.

`trace-every-letter` (K): Letter Trails' ladybug with stroke templates for all 26 small letters; one curriculum letter
group per problem (numbered start dots first, faint outlines from problem 3), then b d p q. With it, Letter
Workshop's `trace` has a full-alphabet canvas. `canvas-check` 5/5, pilot tier.

Every hopper entry from 12-21 is now built. The rest of this catalog is now a queue:
`LITERACY_ROADMAP.md`, worked one row per run by `/loop /literacy-roadmap`.

## Grade 1-3 builds (roadmap section 5)

- `end-marks` (Sign Painter, 1-2): paint a period, question mark or exclamation mark on the sign each person holds; the face carries the meaning, so the mark comes from meaning, not the first word. Beside `sentence-builder` and `sentence-analyzer`. `canvas-check` 5/5, pilot tier.- `contraction-press` (Word Press, 1-2): two words sit in a press as letter tiles; the child pops out the letters that leave (they drop down in place) and sets the apostrophe in their gap: don't, I'm, it's, she'll, can't. Beside `word-builder` `build_affix`. `canvas-check` 5/5, pilot tier.
- `compound-workshop` (Word Workshop, 1-2): join two word cards on the mat to name the picture (sunflower, snowman, starfish, toothbrush, ladybug); each decoy fits one part, so both meanings decide. `canvas-check` 5/5, pilot tier.
- `homophone-bakery` (Sound-Alike Post, 2-3): the picture carries the meaning and the box the spelling; post each picture where its spelling is (sun son, pear pair, sea see, night knight, meat meet, hair hare), one box left empty last. Beside `spelling-pattern-explorer`. `canvas-check` 5/5, pilot tier.
- `word-thermometer` (Word Thermometer, 2-3): shades of meaning; hang word tags on a meter from weakest at the bottom to strongest at the top, leave off a word for another idea, slide a new word between two already hung. Every set is chosen so ordering by word length is wrong. Beside `picture-chain` (K, pictures). `canvas-check` 5/5, pilot tier.
- `sentence-telescope` (Sentence Telescope, 2-3): expanding sentences; slot phrase cards into telescope sections that ask where, when and how, picking the phrases the picture shows. A phrase in the wrong question's section, or one the picture does not show, is the miss. Beside `sentence-builder`. `canvas-check` 5/5, pilot tier.
- `root-tree` (Word Tree, 3-4): roots and affixes; graft leaves onto one root so each branch makes the word on its clue, and pick the root a word family shares. Beside `word-build-affix` (one word at a time). `canvas-check` 5/5, pilot tier.
- `suffix-press` (Ending Press, 1-4): spelling with endings; pull drop e, double, y to i, or no lever so the press spells the word right (hoping, hopping, happiness, played, careful, biggest). Levers act on the last letter whatever it is, so a lever pulled where no rule calls for it shows a wrong spelling. Beside `ed-press` (meaning of -s, -ing, -ed) and `word-build-affix`. `canvas-check` 5/5, pilot tier.
- `join-the-clauses` (Clause Train, 3-5): compound and complex sentences; couple two clause cars with the link word that says how they relate and a comma where it belongs, and fix a run-on two ways. Beside `sentence-telescope` and `sentence-builder`. `canvas-check` 5/5, pilot tier.
- `rhyme-scheme` (Rhyme Scheme, 3-5): tag each line's ending with a letter so rhyming lines share one; rhyme by sound (rough and though). Beside `rhyme-studio` (native). `canvas-check` 5/5, pilot tier.
- `clue-words` (Clue Words, 3-5): context clues; light the clue words around a made-up word, pick its meaning and the kind of clue, or say there is no clue. Beside `two-meanings` and the vocabulary natives. `canvas-check` 5/5, pilot tier.
- `plot-mountain` (Plot Mountain, 3-5): story structure; set how tense each event is so the points draw the story's mountain, and tag beginning, problem, turning point and ending. Beside `domino-story` and `story-ribbon` (native). `canvas-check` 5/5, pilot tier.
- `prove-it` (Prove It, 3-5): text evidence; highlight exactly the sentences that prove a claim, skip ones that only share its words, or tap No proof here. Beside `who-saw-it` and the comprehension natives. `canvas-check` 5/5, pilot tier.
- `crossword-build` (Picture Crossword, 2-3): spell picture words into a small crossword whose words share letters (double letters, silent k, silent e); full keyboard, the clue says the word. Beside `cvc-speller` and `spelling-pattern-explorer`. `canvas-check` 5/5, pilot tier.
