# Contract: di-sentence-reading

- **Derived:** 2026-10-03 (static: QA reports, tests, git history; no live census) · evidence window: 2026-07-25 → 2026-10-03
- **Component:** `primitives/visual-primitives/direct-instruction/DiSentenceReadingTeaching.tsx` (stage: `DiTeachingStage.tsx`) · **Domain:** `diSentenceReadingDomain.ts`, `diSentenceReadingLevers.ts`, `diSentenceReadingMenu.ts` · **Kit:** `ui/LuminaPrintSupport.tsx` (`dotWord`) · **Generator:** `service/direct-instruction/generate-di-sentence-reading.ts` · **Catalog:** `service/manifest/catalog/di.ts`
- **Status:** ACTIVE

## Consumers (blast radius)

| Consumer | Channel | Evidence | Last seen |
|---|---|---|---|
| K-2 connected-text accuracy: decodable_sentence, read_sentence, sentence_review, sight_phrase_sentence | catalog + QA | payloads `w1-payloads/di-sentence-reading.*.json` (four modes + `read_sentence-hard`) | 2026-10-03 |
| Live tutor + JEV; verdict probe (`--sentences`) | tutor reports | `qa/tutor-reports/di-sentence-reading-jev-*` | 2026-10-03 |
| `LuminaPrintSupport` consumers (decodable-reader, read-aloud-studio, word-workout) | kit | `dotWord` defaults to every word | 2026-10-03 |
| Support levers (DI family 6) | `/add-support-tiers` | `qa/support-levers/di-sentence-reading-lever-table-2026-10-03.md` | 2026-10-03 |

## Requirements

### R1 — The printed sentence is the answer; nothing reads it first · OBSERVED (R2 2026-10-03)
- **Property:** no "Listen" / "Together" on the child's sentence and no correction re-read; the tutor may say it back only after credit. Affordance `reader: 'emerging'` (R10).
- **Probe:** catalog guidance; `DiSentenceReading.teaching.test.tsx`.

### R2 — The model is a different sentence sharing no word · OBSERVED
- **Property:** `model_sentence` comes from the mode's pool (decodable menu sentences and all-CVC practice lines; sight-heavy menu sentences; any for read and review), shares no word with the item, is no session sentence.
- **Probe:** `diSentenceReadingLevers.test.ts` (every menu sentence × mode).

### R3 — Help draws marks that read nothing · OBSERVED
- **Property:** `tracking_underline` marks every word the same; `sound_dots` dots only CVC words and never an irregular one; sight_phrase_sentence gets no dots.
- **Probe:** `DiSentenceReading.levers.workspace.test.tsx`.

### R4 — Simplify keeps the mode and the floor · OBSERVED
- **Property:** `short_line` (3-word practice line sharing no word with the session; all-CVC on decodable_sentence); `short_sight_line` (shorter sight-heavy sentence sharing no word with the item, R8). Both refused on a 3-word item; ungraded; the full sentence returns.

### R5 — A starting position is not a pull · OBSERVED

### R6 — With a tier, the sentences come from the sentence space (2026-10-14) · OBSERVED
- **Property:** with a support tier (one mode), grade K or 1 and no remediation focus, the sentences are code-picked from the hand menu plus the build-time bank (`service/wordSpace/sentenceSpaces.ts`, `sentenceBank.json`). Every word is checked against the objective's letter scope with the word library: a VC/CVC word whose letter-sound pairs are all taught (one letter per sound at K; and, in, up keep only the pair rule), a tricky word the mode allows (a, the, I; plus is, to, has, his, as past letter group 2; the grade's sight words in read, review and sight modes), or a name spelled with taught letters. A pattern lesson (short a) binds every content word and name to the pattern; a letter-group lesson's sentence uses a new letter-sound. The tier keeps the L4 word-count band (`resolveProblemShape`); inside it the draw is random and no two sentences open on the same content word while another is left. Where bands overlap (K: 3-4, 4-5, 5-6) each tier first takes its own length (`bandTarget`: 3, 5, 6). Every bank sentence passed a build-time sense check (`build-sentences.mjs --judge`; drops in `qa/word-space-lab/2026-10-13/di-sentence-reading/judge-drops.json`). No comma, no "Yes" opener, no "my turn". Each challenge carries `wordSpace` {space, structure, beta}, never rendered or sent. A menu sentence keeps its menu id. When the space cannot fill the session, the menu path runs.
- **Probe:** `npm test -- service/wordSpace/sentenceSpaces`; `generate-di-sentence-reading.structural.test.ts`; `qa/word-space-lab/2026-10-13/di-sentence-reading/run-probe.sh`.

## Conflicts

None open.

## Changelog

- 2026-10-18: moved onto the boss framework — `diSentenceReading.card.ts` + `diSentenceReading.boss.ts` (`spokenBoss`); `DiSentenceReadingTeaching.tsx` folded into `DiSentenceReading.tsx`; `adapters/diSentenceReadingLive.ts` and the catalog `tutoring` block deleted. The success condition moved from the `assignment` scene fact into the spoken key (`spokenKeyText`: self-correction and slow sounding-out = accept rule; skipped, added or swapped word = signature error); levers are one `SENTENCE_LEVERS` set (ids, order and words kept). Guidance and key changed: one replay sample owed.
- 2026-10-03: derived (initial, static) with the DI lever slice. 5 requirements, 0 conflicts.
- 2026-10-14: R6 added (`/add-word-space`). Before: both runs of a tier gave the same four sentences in every mode; "s a t i p n" served "The red hen ran" and "The dog is hot". After: 752 bank sentences + the menu, scope-checked; group 1 gets "Pip sat at it", "Nat sat in the pan"; runs differ. The structural suite's two menu-id assertions (sam-cat-mat) restated as the requirement they protect.
- 2026-10-15: K tiers target their own length (easy and medium no longer share sentences); bank sense-checked (172 dropped, logged); bank 755.
