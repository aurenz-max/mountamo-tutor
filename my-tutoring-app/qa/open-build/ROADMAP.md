# Open build — roadmap and queue (2026-10-07)

Next session: start at `../HANDOFF-open-build-wave3-2026-10-07.md` (state, verification debt, how to run a wave).

**Goal:** build is a modality, not a primitive. For every skill where a learner can MAKE an example and many makes
are correct, there is a build mode on the teaching workspace: empty scene, the learner makes it, the tutor teaches
from what they made (pause fact, `workHistory`), the primitive's code judges at "I'm done!". Spec and steps:
`.claude/skills/add-eval-modes/references/build-mode.md`. Executor: `/add-eval-modes`.

**Modality vs operation.** The catalog's per-mode `answers` (tap · spoken · build · manipulate · type) is the
modality axis: what the learner produces, served by one shared layer each. The eval mode stays the operation
(identify, compare, evaluate, make). The same skill can be asked in several modalities; build is the Constructive
rung (ICAP) and the one being spread now.

## Inventory (10-07)

- 63 catalog declarations say `answers: build`; most are TARGETED (fill our scaffold, one correct configuration).
- 8 are truly OPEN today: counting-board `build_n`, open-builder, ten-frame `decompose`, number-bond `decompose`,
  pattern-builder `create`, shape-composer `free-create`/`how-many-ways`, the engineering design builders
  (bridge, tower, gear, pulley, blueprint). Only the first two use the shared build layer.
- 13 families auto-check on 3 s of stillness (`armStillness`): Ten Frame, Number Bond, Place Value, Ordinal Line,
  Balance Scale, Compare Objects, Addition-Subtraction Scene, Cause-Effect Chain, Number Sequencer, Ramp Lab,
  Base Ten DI, DI Word Problem Setup. The shared pause fact (5 s) never fires there.
- Made quantity as a NUMERIC fact (needed for `workHistory`): counting-board, ten-frame, number-bond,
  addition-subtraction-scene, balance-scale. Text only: base-ten, fraction-circles, coin-counter, bar-model,
  equation-builder, open-builder, and the sequencers.

## Queue

| # | Item | Executor | State |
|---|---|---|---|
| OB-0 | Tags: `answers: build` where the child assembles pieces | `/add-affordances` | DONE 10-07: counting-board `build_n` (was tap), area-model `build_model`, train-yard `build_train`. Left as is, correctly: word-builder (spoken answers), poetry/paragraph/story/opinion (typed), place-value `build` (writes digits), constellation `free_connect` (targeted) |
| OB-1 | Wave 1, one build mode each, code-judged, on the workspace | `/add-eval-modes` | BUILT 10-07, committed c162eda0, merged and gated (typecheck:lumina 0; Lumina vitest 774 files green; tsc no new source errors): coin-counter `show-amount` β3.6, base-ten `build_two_ways` β2.0, fraction-circles `build_equal` β4.6, equation-builder `make-n` β1.1, bar-model `make_graph` β1.9. Reports `qa/open-build/<id>-2026-10-07/REPORT.md`. Owed: a browser drive per mode; class Live gates; rulings R3, R4 |
| OB-2 | Wave 2, legacy families bound to the workspace, then one build mode each | `/add-live-tutor-tools` then `/add-eval-modes` | BUILT 10-07, committed c162eda0, merged and gated with wave 1 (typecheck:lumina 0; Lumina vitest 780 files green, 3 load timeouts pass alone; full tsc 770 = baseline): array-grid `make_array` β1.6, fraction-bar `build_equal` β4.6, polygon-area-builder `build_area` β1.6, angle-workshop `make_angle` β1.6, shape-builder `make_shape` β1.6. All five now bound (W1). Shared build layer gained `neverSay`. Reports `qa/open-build/<id>-2026-10-07/REPORT.md`. Owed: browser drive per mode; class Live gates; rulings R5-R9 |
| OB-3L | Wave 3 literacy: the plan in **Literacy wave** below. L0 shared word judge, then the word-builder pilot, then the sweep L2-L7 | `/add-eval-modes` (L0 code-only; L6-L7 bind first with `/add-live-tutor-tools`) | planned 10-07 from the [LA G2 design review](../curriculum-design-review/la-g2-2026-10-07/index.html); nothing built |
| OB-3S | Wave 3 science: habitat-diorama "a habitat the frog survives in", food-web "a 4-link chain to a hawk", molecule "any molecule with a double bond" | `/add-eval-modes` | habitat-diorama `build_habitat` + molecule-constructor `make_molecule` (family newly bound) BUILT 10-08, reports in `habitat-diorama-2026-10-07/`, `molecule-constructor-2026-10-07/`, food-web-builder `build_chain` (family newly bound) BUILT 10-08 (`food-web-builder-2026-10-07/`). OB-3S DONE; all three need a browser drive |
| OB-7L | Literacy round 2 (stream: session 17; the other Build stream stays outside literacy): R12 bind the older modes of paragraph-architect and sentence-builder (user ruling 10-08: yes); new builds on opinion-builder, revision-workshop, figurative-language-finder, story-planner | `/add-live-tutor-tools` then `/add-eval-modes` | BUILT 10-08, committed b894451e: all 6 primitives workspace-only, every mode; new build_opinion, build_figurative; judge `strict` naming asks (21/21); headless-driven. Report `literacy-round2-2026-10-08/REPORT.md`. Next: literacy class Live gate (needs go-ahead) |
| OB-8L | Literacy surface reuse (stream: session 52, split agreed with session 17 on 10-08): builds that reuse the OB-3L surfaces and the shared word judge. picture-vocabulary "two pictures that are opposites / go together" (RhymePair surface, K-1); word-flip "make a word meaning more than one / in the past" from base + ending cards (affix surface, 1-2); spelling-pattern-explorer "make a word with long a spelled ai" (letter surface, 1-3; bind first); syllable-clapper "make a word with 3 parts" from syllable cards (letter surface, K-1) | `/add-eval-modes` (spelling-pattern-explorer binds first with `/add-live-tutor-tools`) | DONE 10-08: syllable-clapper `build_parts` 2a436ea2, word-flip `build_inflect` cb6a80d8, spelling-pattern-explorer bound + `pattern_build` 056dff5c, picture-vocabulary `pair_build` (this commit). Reports `<primitive>-2026-10-08/`; none browser-driven |
| OB-4 | Engineering design builders onto the build layer ("I'm done!", watcher, workspace), each bound and given code-judged build modes | `/add-eval-modes` (binding included) | **Pilot tower-stacker BUILT 10-08**, committed f3934578: bound, 3 modes `build_tall` β2.5 / `build_few` β3.0 / `build_windproof` β3.5, code statics + wind load replace the old "stability %"; shared watcher fix (empty reply clears a stale line); browser-driven 20/20. Report `tower-stacker-2026-10-08/REPORT.md`. **gear-train-builder BUILT 10-08**, committed f3934578: bound (had no evaluation at all), 3 modes `build_direction` β2.0 / `build_speed` β2.8 / `build_ratio` β3.6, backend prior key fixed (`gear-train` → `gear-train-builder`); browser-driven 12/12. Report `gear-train-builder-2026-10-08/REPORT.md`. Next: blueprint-canvas (vision-judged). pulley-system-builder and bridge-builder dropped 11-16 (user ruling R1): they retire for canvases, `qa/canvas/CANVAS_SUBSTITUTION_QUEUE.md` CS-9, CS-4 |
| OB-9M | Math wave 3: open math families onto the build layer, pilot first (user 10-08). Pilot ten-frame, then pattern-builder create, shape-composer free-create (number-bond dropped 10-08, user: build = create; its decompose already splits counters by hand) | `/add-eval-modes` | **Pilot ten-frame `build_pair` BUILT 10-08**, committed ec956db8: a new mode (decompose kept as is, contract R13), β 2.1: an empty frame, the learner makes N from red and yellow counters, "I'm done!", split's code judge and ledger (total, both colours, a different pair on the repeated total), Try again keeps the build, levers bare. Real generation 3/3 clean; journey sweep 0 findings; browser-driven 22/24 (the two misses: a regex false flag, 38 px cells at 360 px). Report `ten-frame-2026-10-08/REPORT.md`. **pattern-builder `create` BUILT 10-08** as an open build in place (asked shape AB/ABB/AAB/ABC/AABB, any tokens, code judge, I am done, Try again keeps the row; shared watcher gained `made`), drive 17/18, report `pattern-builder-2026-10-08/REPORT.md`; levers BUILT 10-08 (`shape_model` help: the asked shape in pictures off the palette; `shape_ab` simplify: an ungraded A B row), report `qa/eval-reports/pattern-builder-levers-2026-10-08.md`; not browser-driven. **shape-composer `free-create` BUILT 10-08**, committed ec956db8, in place: code-written shape recipe ("two triangles and one square, every shape touching"), code judge (shapes asked, no stacking, one connected composite; misses missing_piece/extra_piece/overlapping/not_touching), magnet-to-touch, beta -1.0 -> -0.3, drag fixed for the letterboxed canvas + touch; drive 14/15 (fail = pre-existing svg console errors), report `shape-composer-2026-10-08/REPORT.md`; owed: workspace bind + levers (legacy primitive). OB-9M queue empty. **Overnight sweep 10-09** (5 worktree builds, merged, committed ec956db8 / f3934578 / efc5fe71): polygon-area-builder `build_perimeter` (drive 22/22), number-line `build_hops` (20/20), lever-lab `build_balance`+`build_lift` (25/28, unbound), atom-builder `make_atom` (28/29, unbound), function-machine `make_rule` (20/21, unbound); reports `*-overnight/REPORT.md`. Next: the class capabilities in `CAPABILITIES-2026-10-09.md` (C2 registry check, C1 build kit, C3 one drive harness, C4 judge extraction incl. net-folder model-written key, C5 batch binding) and 3 rulings owed (mixed sessions, what makes a second way different, stillness auto-check on build modes). |
| OB-10 | di-shapes `build_shape` (user 10-11): the tutor names a shape, the child makes it on a dot grid (the inverse of name_shape) | `/add-eval-modes` | **BUILT 10-11, committed bd2d720e (10-13).** β 2.8; shape-builder's grid judge by defining properties (misses too_few/too_many_sides, corners_not_square, sides_not_equal, made_square, parallel_off); straight-sided shapes only; levers bare (model_shape, side_ticks, corner_marks, same_length_marks, make_triangle). `DiTeachingStage` gained a gesture commit (`view.commit`) and the DI tester an Offline/Live toggle. Real generation 4/4 clean; journey sweep 7/7; vitest green. Fixed a scope bug on the way: "rhombuses" named no shape (all di-shapes modes). Report `di-shapes-2026-10-11/REPORT.md`. Owed: browser drive (blocked 10-11: the app did not compile, `drawers/drawerRegistry` missing from another session; script `browser/drive-build.mjs`); di-shapes class Live gate |
| OB-5 | Text-only families publish their made quantity as a number (base-ten per place, coin cents, fraction shaded parts) so `workHistory` works | `/add-live-tutor-tools` | folds into OB-1 per family; the rest open |
| OB-6 | Modality as a first-class layer: `answers` per mode is the routing key; a coverage matrix (skill × modality) finds skills with no build | `/lumina-portfolio` | proposed |

## Rulings owed

| Ruling | Why it matters |
|---|---|
| R1: should 3 s stillness still auto-submit? A child who stops to think is checked; the pause fact and reflection never happen on 13 families | OB-1 build modes use "I'm done!" regardless; R1 decides the existing modes |
| R2: the build watcher's 👀 line on screen, or fed to the tutor as one voice | Shared-layer change (`useBuildWatcher`), so no wave waits on it |

| R3: fraction-circles `build_equal` fails a build that uses the target's own cut (asked for a fraction equal to 3/4, 4 pieces with 3 shaded is the target itself), so the mode cannot be passed with the plain `build` skill. Keep? | One line in `equalBuildMiss` |
| R4: wave-1 modes join MIXED (unpinned) sessions for coin-counter, equation-builder, bar-model, base-ten (fraction-circles left out). Keep? | Changes what unpinned lessons contain |

| R5: two-ways asks — a turned array (4×3 after 3×4) counts as different (array-grid); a shape with a hole is one shape (polygon) | One line each |
| R6: angle-workshop sends `openingDegrees` to the tutor with a "never say the degrees or the kind" rule, vs sending nothing; tolerances right ±3°, straight ≥ 177°, 5° minimum; a catalog sentence extends it to grades 4–6 | Tutor sees the work vs stays blind |
| R7: mixed (unpinned) sessions now include build modes for array-grid and polygon-area (a Grade 3 build beside Grade 6–7 formula tiers) | Same question as R4 |
| R8: shape-builder pinned `make_shape` makes no model call (code owns every ask) | Fine for code-owned asks? |
| R9: fraction-bar commits a wrong numerator/denominator step as a miss (Try again before the next step), vs only the final step committing (BalanceScale pattern) | Changes how step misses are recorded |
| ~~R12~~ RULED 10-08 (user): bind the older modes too (OB-7L). Was: partial binding. paragraph-architect and sentence-builder now bind the teaching workspace ONLY for their build mode: the live adapter refuses the older modes' payloads, so those keep their scripted path and tutoring block, unchanged. No mode is withheld from lessons (the ruling of 09-20), but these are the first families half on the workspace. Keep, or bind the older modes too (W1 binding work)? | Decides whether L6/L7 stand as built |
| R13: grade 1-2 openings. Following R11, cvc-speller (now K-2) and word-builder (now 1-8) admit more grades for their builds; the spoken modes of word-builder still raise content to grade 3+ inside the generator | Which grades a lesson can bind |
| ~~R11~~: ~~word-builder build at grade 2~~ | Ruled 10-07 (user): no heavy grade floors; the build's scope follows the lesson grade, 1-8 |
| ~~R10~~: ~~a real word missing from a code-owned list~~ | Withdrawn 10-07 (user): no list. Literacy builds are judged like open-builder, by a model (Jev, flash-latest fallback) reading the build against the ask |

## Gates per build mode

vitest (item builds, misses over/under, lever text) · `typecheck:lumina` 0 · domain tester drive pinned to the mode
(one over → miss → Try again keeps the build → fix → pass; 5+ watcher lines against the leak rules) · report under
`qa/open-build/<primitive>-<date>/`. No Live per mode: the class Live gate covers the tutor's words once a wave lands.


## Literacy wave (OB-3L), planned 2026-10-07

**How a literacy build is judged.** The same way open-builder is judged: no key, a model reads the build against
the ask. Open-builder sends a picture to `gemini-flash-latest` through the `judgeOpenBuild` route action and gets
back `{met, miss, noticed, nudge}`. Knowledge-check's review asks Jev (TypeSafe `systemOne`) typed questions and
lets code decide from probabilities with thresholds calibrated on a hand-labelled set (62/64). A literacy build is
text (a word, a sentence, an ordered set of cards), so the judge reads the text, not a picture:

1. **Code first, for what is structural and instant:** boxes filled, parts in prefix-root-suffix order, the row
   ends with ? when the ask is a question, the second way is not the first way again. These misses need no model.
2. **Then Jev on the build as the child made it:** state = the ask, the board, the build; typed questions such as
   `real_word` (noul), `fits_ask` (choice: yes / close / no) and `miss` (choice over the mode's miss enum, each
   with a rubric line). Code turns the probabilities into pass or a named miss. The thresholds come from a
   hand-labelled set of builds per mode (real words, non-words, real words with the wrong meaning).
3. **flash-latest as the fallback** when `typesafeConfigured()` is false, with the same output shape, the way
   open-builder's judge does it.

The verdict reaches the tutor as facts (`inspectorSaid` in open-builder); the tutor talks, the judge does not.
A literacy build is a row of tiles like equation-builder `make-n`, so the watcher is skipped and the scene publishes
counts (`partsPlaced`, `lettersPlaced`) for `workHistory`. No word list is built: "zap" passes because it is a word,
not because a list holds it.

**Open or not.** A build mode only where many builds are correct. "Spell cat" has one answer, and cvc-speller
`spell_word` already serves it. "Make a real word with short a" has dozens. Recognition modes (sort, identify,
name) get none.

| # | Item | Mode (draft name) | Judge | Grade | Covers | State |
|---|---|---|---|---|---|---|
| L0 | Shared literacy build judge: one route action (`judgeWordBuild`) with the mode's structural checks in code, then Jev typed questions over the build with code-owned thresholds, then flash-latest when TypeSafe is down. The open-builder judge and the knowledge-check review are the patterns. A labelled set per mode sets the thresholds before the mode ships | none | code + Jev | K-3 | every row below | BUILT 10-07, committed 0553a6e7: `judgeWordBuild` (Jev, flash-latest second opinion on a Jev rejection), 50-case labelled set, 0-1 false rejects per run. Report `word-builder-2026-10-07/REPORT.md` |
| L1 | **Pilot.** word-builder: "Make a word that means *do it again*" from a board of prefixes, roots and suffixes with their meanings. Every board word with that meaning passes (redo, replay, rewrite). Every second item asks for another word with the same affix. Misses `wrong_meaning` (happy+ly for "not happy"), `not_a_word` (un+jump), `root_only`, `affix_only`, `same_word`. A new challenge type (contract R1 "nothing is tapped" and R6 floor are the stated fork, R11) | `build_affix` | code + Jev | 2-3 | LA001-03-c (sweep lesson 3, brief 3) | BUILT 10-07, committed 0553a6e7, driven in headless Chromium (offline bench, real judge): every miss path, Try again, two ways, ladder pull. Owed: phone width, class Live gate |
| L2 | cvc-speller: "Make a real word in the -at family" or "with the short a sound" from the letter bank in its boxes. The old OB-3 row put "-at words" on word-builder; it is phonics, so it belongs here. Misses `not_a_word`, `wrong_vowel`, `wrong_family`, `same_word` | `make_word` | code + Jev | K-1 | CVC spelling, word families | BUILT 10-08 (shared letter build surface with L3), headless-driven. Report `cvc-speller-2026-10-08/REPORT.md` |
| L3 | sound-swap: "Change one letter in *cat* to make a new real word" (bat, cot, cap). Letter tiles over the spoken mode | `swap_build` | code + Jev | 1-2 | phoneme substitution, word chains | BUILT 10-08 on the L2 surface, headless-driven. Report `cvc-speller-2026-10-08/REPORT.md` |
| L4 | phonics-blender: onset tiles (bl, st, cl, fr and single consonants) plus rime tiles (-ack, -op, -amp, -and) make a blend word; final-blend asks too. Needs PHB-1 first (split `cvce_blend`, eval-fix), because today the mode cannot serve a blend | `build_blend` | code + Jev | 1-2 | LA001-02-b (sweep lesson 9) | BUILT 10-08 after fixing PHB-1; two-tile blend kinds on the L2 surface; headless-driven. Report `literacy-wave-2026-10-08/REPORT.md` |
| L5 | rhyme-studio, pre-reader: a board of 6-8 pictures; drag two that rhyme together, then a different pair. Pictures, not print, so the watcher can run with `neverSay` = the picture words | `pair_build` | Jev (do the two picture words rhyme), code (two different pictures) | K | rhyme recognition by making a pair | BUILT 10-08, code-judged from code-owned pictures (no model); headless-driven. Report `literacy-wave-2026-10-08/REPORT.md` |
| L6 | paragraph-architect, legacy (bind first): sentence cards (a topic sentence, 4-5 details of which 1-2 are off topic, a closing sentence). Make a paragraph: topic first, at least two on-topic details, close last, no off-topic card. Many orders pass. It does not judge writing (that is brief 1), only organization | `build_paragraph` | code (card roles, positions), Jev (does each kept detail fit the topic) | 1-3 | LA002-02-b, partly LA002-02-a/c | BUILT 10-08, bound ONLY for build_paragraph (the adapter refuses the writing modes' payloads); code-judged; journey sweep drives it; headless-driven. Report `literacy-wave-2026-10-08/REPORT.md` |
| L7 | sentence-builder, legacy (bind first): "Make any question about the dog" from word tiles. Code checks the tile-role pattern (question word or helping verb first, ends with ?); sense ("The ball eats the dog") needs a flash-lite check, so this one is code plus model | `build_type` | code + model | 1-3 | sentence types | BUILT 10-08, bound ONLY for build_sentence; judge sentence mode 20/20; headless-driven. Report `literacy-wave-2026-10-08/REPORT.md` |

**Order and gates.** L0 then L1 alone, and L1 is driven in the running app before any sweep (pilot-then-sweep).
Then L2, L3 and L5 serially (each on a bound workspace already), L4 after PHB-1, and L6-L7 last because each needs
a binding first. Per mode: the build-mode reference steps 1-8 and the gates above. One class Live gate after the
wave, not per mode. Stop after L1 if the drive shows the tile row or the word judge is wrong for children.

**Not build modes, still owed from the same sweep** (tracker, `/eval-fix`): PHB-1, SYC-1, MP-SA1, RAS-1/2/3,
DR-G2-1, WW-T1. Brief 1 (judged topic and closing sentences) and brief 2 (listening main message and key details)
are new response modes, not builds.
