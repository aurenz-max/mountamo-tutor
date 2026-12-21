# Grade 2 Language Arts to Lumina audit

Scope: `LANGUAGE_ARTS`, grade 2. 7 units, 62 subskills, grouped into 34 families.
Snapshot `snapshot.json` (fetched 2026-12-21 from the backend on Chris's PC; sha256 `ca7f0bfeb97d`). Model spend: $0 (no generation).
Records and routes: `audit.json`, rebuilt with `python la-build.py la-g2` from `families_src.py`. No grade 2 LA panel existed to carry over.

## Score

**3 of 62 at level 2+** (5%). 0 at level 3, 0 at level 4. Level 1: 52. Level 0: 7.

Level 2 here means a canvas that passed `canvas-check` with its screenshots read during the literacy roadmap. Every specialist route is level 1: the catalog text was read, no generator or component was read for this audit, so those are routed, not covered.

| Unit | Level 2+ | Level 1 | Level 0 | Subskills |
|---|---|---|---|---|
| Reading Foundations | 0 | 12 | 0 | 12 |
| Writing | 0 | 11 | 0 | 11 |
| Listening Comprehension and Oral Language | 0 | 6 | 0 | 6 |
| Grammar and Conventions | 1 | 4 | 4 | 9 |
| Vocabulary | 2 | 5 | 1 | 8 |
| Reading Literature | 0 | 7 | 1 | 8 |
| Reading Informational Text | 0 | 7 | 1 | 8 |

| Route | Level 2+ | Subskills |
|---|---|---|
| specialist | 0 | 50 |
| canvas-existing | 1 | 4 |
| canvas-new | 2 | 8 |

## Canvases to build

Not built in this run: 14 literacy canvases already wait on Chris's play (roadmap LR-5 to LR-15), and the audit skill says the user's play is the limit on throughput. Each new one is a hopper entry for `/canvas-primitive`.

| Rank | Canvas | Family | Action | Subskills | Cost |
|---|---|---|---|---|---|
| 1 | contraction-press (possessive problems) | G06 | add 's or s' to show ownership | 1 | new params on a built canvas |
| 2 | collective-corral | G01 | drag animals into their group names | 1 | new program on a sort |
| 3 | mirror-words | G03 | match reflexive pronoun to who did it | 1 | new program |
| 4 | guide-words | V03 | find a word in alphabetical order | 1 | new program |
| 5 | two-views | T03 | sort each character's view of one event | 1 | new program |
| 6 | feature-finder | I02 | use caption, bold, index to find a fact | 1 | new program |

## Converge

- **Vowel teams, digraphs, irregular words (LA001-01, -02, -04, -05-a)**: signals open value space, voice, tracked below the subskill, frequency. Target: existing specialists: spelling-pattern-explorer, phonics-blender, decodable-reader. Executor: /eval-test (verify grade 2 range); no new canvases.
- **Writing process (LA002)**: signals open value space (free text), levers and named misses. Target: existing specialists: opinion-builder, paragraph-architect, story-planner, revision-workshop. Executor: /eval-test at grade 2.

## Modes to add, native gaps, existing canvases to extend

- P03 Split and build two-syllable words (LA001-03-a, LA001-03-b): canvas-existing -> syllable-clapper build_parts; three-beat-word (built) (/canvas-primitive)
- G06 Apostrophes: contractions and possessives (LA004-04-b, LA004-04-c): canvas-existing -> contraction-press (built); possessive problems to add (/canvas-primitive)

## Not verified

- No generation run (`/eval-test`) for any specialist route, so none is above level 1.
- No play by Chris on any grade 2 canvas; no voice path tested.
- Canvases built for grades 3-5 (sentence-telescope, root-tree, join-the-clauses, plot-mountain, prove-it, clue-words) fit some grade 2 actions but were not counted: their problems and serves target older grades.
