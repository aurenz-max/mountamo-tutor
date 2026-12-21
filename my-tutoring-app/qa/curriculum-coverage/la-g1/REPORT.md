# Grade 1 Language Arts to Lumina audit

Scope: `LANGUAGE_ARTS`, grade 1. 7 units, 65 subskills, grouped into 34 families.
Snapshot `snapshot.json` (fetched 2026-12-21 from the backend on Chris's PC; sha256 `71f1ca4b0cac`). Model spend: $0 (no generation).
Records and routes: `audit.json`, rebuilt with `python la-build.py la-g1` from `families_src.py`. No grade 1 LA panel existed to carry over.

## Score

**9 of 65 at level 2+** (14%). 0 at level 3, 0 at level 4. Level 1: 47. Level 0: 9.

Level 2 here means a canvas that passed `canvas-check` with its screenshots read during the literacy roadmap. Every specialist route is level 1: the catalog text was read, no generator or component was read for this audit, so those are routed, not covered.

| Unit | Level 2+ | Level 1 | Level 0 | Subskills |
|---|---|---|---|---|
| Phonics and Decoding | 4 | 5 | 0 | 9 |
| Writing Foundations | 2 | 6 | 2 | 10 |
| Reading Comprehension & Fluency | 0 | 13 | 0 | 13 |
| Grammar and Sentence Building | 1 | 4 | 6 | 11 |
| Vocabulary and Word Study | 0 | 8 | 0 | 8 |
| Writing Practice | 2 | 4 | 1 | 7 |
| Speaking and Listening | 0 | 7 | 0 | 7 |

| Route | Level 2+ | Subskills |
|---|---|---|
| specialist | 4 | 32 |
| canvas-existing | 1 | 17 |
| canvas-new | 4 | 11 |
| native | 0 | 5 |

## Canvases to build

Not built in this run: 14 literacy canvases already wait on Chris's play (roadmap LR-5 to LR-15), and the audit skill says the user's play is the limit on throughput. Each new one is a hopper entry for `/canvas-primitive`.

| Rank | Canvas | Family | Action | Subskills | Cost |
|---|---|---|---|---|---|
| 1 | noun-sort | G01 | drag nouns into person, place, thing | 2 | new program on the mailbox sort (all-letter-post) with word cards |
| 2 | capital-fix | G08 | tap and fix missing capitals | 2 | new program |
| 3 | pronoun-swap | G04 | swap a noun for its pronoun | 2 | new program |
| 4 | grocery-commas | G07 | drag commas into dates and lists | 1 | hopper entry; new program |
| 5 | story-train (grade 1 problems) | R05 | order events, tag first/next/then/last | 3 | new params on a built K canvas |

## Converge

- **Phonics, sight words and spelling by sound (LA001-01, -02, -07; LA002-02; LA005-08; LA006-07)**: signals open value space (words), voice (read the word), tracked below the subskill (per pattern), frequency (daily practice). Target: existing specialists: phonics-blender, cvc-speller, spelling-pattern-explorer, word-workout; a sight-word mode is the one gap. Executor: /add-eval-modes word-workout (sight words); /primitive add-word-space where a mode lacks one. Absorbs: blend-tiles, short-a-words, short-e-words, short-i-words, short-o-words, short-u-words, make-a-word, sound-boxes, e-on-the-end, crossword-build.
- **Oral reading and speaking (LA003-01..03, LA007)**: signals voice, levers and named misses. Target: existing specialists: read-aloud-studio, reading-repair-studio, oral-sentence-studio, story-ribbon. Executor: none (already native); verify with /eval-test.

## Modes to add, native gaps, existing canvases to extend

- P02 Tell short from long vowel in minimal pairs (LA001-01-c): canvas-existing -> long-or-short (built); e-on-the-end (built, not re-checked) (/canvas-primitive)
- P04 Read sight words on sight and in text (LA001-07-a, LA001-07-b, LA005-08-a): native -> word-workout sentence_reading; decodable-reader read_along (/add-eval-modes word-workout)
- W01 Draw to plan or tell (LA002-01-a, LA002-05-a): native -> a drawing surface with a vision judge (the letterWorkshopJudge pattern) (/lesson-evidence)
- W02 Label a picture with letters or words (LA002-01-b, LA002-03-b): canvas-existing -> label-it (built, K) (/canvas-primitive)
- R05 Order story events (LA003-05-a, LA003-05-b, LA006-06-a): canvas-existing -> story-train, picture-chain (built); decodable-reader sequence (/canvas-primitive)
- R07 Find details that support a main idea (LA003-07-a, LA003-07-b): canvas-existing -> main-idea-nest (built, K); prove-it (built, 3-5) (/canvas-primitive)
- R08 Predict what happens next (LA003-09-a): canvas-existing -> what-happens-next, three-pigs-next (built) (/canvas-primitive)
- G03 Choose the word that fits a frame (adjective, preposition) (LA004-03-a, LA004-06-a): canvas-existing -> where-is-kitty, behind-the-tree (built, K); sentence-telescope (built, 2-3) (/canvas-primitive)
- G05 Add describing words and phrases to a sentence (LA004-09-a, LA006-06-b): canvas-existing -> sentence-telescope (built, 2-3); revision-workshop add_details (/canvas-primitive)
- V02 Sort words by category; find the odd one out (LA005-04-a, LA005-04-b, LA005-07-a): canvas-existing -> not-that-one, pack-the-bags (built, K) (/canvas-primitive)
- L03 Follow 2-3 step spoken directions (LA007-04-a): canvas-existing -> do-two-things, first-this-then-that, simon-bear (built, K) (/canvas-primitive)

## Not verified

- No generation run (`/eval-test`) for any specialist route, so none is above level 1.
- No play by Chris on any grade 1 canvas; no voice path tested.
- Canvases built for grades 3-5 (sentence-telescope, root-tree, join-the-clauses, plot-mountain, prove-it, clue-words) fit some grade 1 actions but were not counted: their problems and serves target older grades.
