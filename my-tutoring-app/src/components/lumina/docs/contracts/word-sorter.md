# Contract: word-sorter

- **Derived:** 2026-09-28 · evidence window: workspace rollout C2 + w1 payloads + `WordSorter.workspace.test.tsx` + git
- **Component:** `primitives/visual-primitives/literacy/WordSorter.tsx` (workspace only) + `wordSorter.card.ts` + `wordSorter.boss.ts` (spoken preset) + `wordSorterDomain.ts` (build gates, ask, key, misses, scene) + `wordSorterLevers.ts` (lever set) · **Generator:** `service/literacy/generate-word-sorter.ts` · **Catalog:** `service/manifest/catalog/literacy.ts` (`word-sorter`)
- **Status:** ACTIVE (no open conflicts)

Static derivation for the word-sorter slice of handoff 22 L4.

## Consumers (blast radius)

| Consumer | Channel | Evidence | Last seen |
|---|---|---|---|
| K-2 categorisation: binary_sort, ternary_sort | catalog evalModes | `literacy.ts` word-sorter entry | live |
| K-2 word relations: match_pairs (opposite, synonym, plural, rhyme) | catalog evalModes | same | live |
| Shared teaching workspace + live journey | live + code | `wordSorter.boss.ts`; w1 payloads | 2026-10-19 |

## Requirements

### R1 — Every answer is spoken; nothing is tapped · OBSERVED
- **Probe:** `npm test -- WordSorter.workspace`.

### R2 — Nothing marks the right group or partner before credit; the bank never shrinks · OBSERVED
- **Probe:** `npm test -- WordSorter.workspace`.

### R3 — K always names the groups aloud and shows group pictures (band floor) · OBSERVED
- **Probe:** `npm test -- WordSorter.workspace` ("K always may").

### R4 — In-item levers · OBSERVED
- **Property:** `group_pictures` (sorts; a picture on every mat; answers `other_group`, `said_word_back`) and `filed_examples` (the learner's own credited words or pairs of this challenge; answers `other_group` / `other_bank_word`), both help, shown, offered only where the tier withdrew the aid. `filed_examples` is offered only once something is filed. Leak rule `groupPicturesLeak`: no pictures lever when a mat picture is the item's own picture. match_pairs `said_word_back` has no lever by decision. No simplify.
- **Demanded by:** handoff 22 L4.
- **Probe:** `npm test -- wordSorterLevers WordSorter.levers`.

## Changelog
- 2026-10-19 — **Boss migration** (`/add-live-tutor-tools`, PLAN-2026-10-18 wave 1). Card + boss on `spokenBoss`; the key is a
  `SpokenKey` (a sort that names its groups is a menu key) written by `spokenKeyText`, replacing the hand-written
  `expectedAnswer`; levers are one `leverSet` (`group_pictures` = `meaning`, `filed_examples` = `custom`), fact key
  `onScreen`. Deleted: `wordSorterLive.ts`, `wordSorterWorkspace.ts` (folded into the domain), the cue builders in
  `wordSorterScript.ts` (renamed `wordSorterDomain.ts`), the DI_PORTS row, hand-wired Pip + pose + surface test, the
  catalog `tutoring` block. R1-R4 unchanged: `npm run test:primitive -- word-sorter` green.
- 2026-10-13 — **R-WS concept sorts** (`/add-word-space`). Before (`qa/word-space-lab/2026-10-13/word-sorter/before.txt`): Animals/Food with cat, dog, pig at every tier; a ternary sort shipped eagle pictured as 🥚 and "feline". After: named animals/food varies its words (egg, snail, tiger… / lobster, bagel, kangaroo…); open sorts easy Body Parts | Home → hard Body Parts | Clothes | Places, Animals | Nature | Toys.

- 2026-09-29 — handoff 28 row 3, WS-2 (`/eval-fix`): the generator skips a sort word whose picture is a group mat's picture, so
  R4's `groupPicturesLeak` should rarely fire on generated content. R3 unchanged (K mats keep their pictures). `--check`
  **COMPATIBLE**: word-sorter vitest and the journey sweep green on all six word-sorter payloads; the K ternary payload was
  regenerated and its hard fixture re-derived at grade 1.
