# Contract: word-flip

- **Derived:** 2026-09-28 · evidence window: DI port 3 (2026-08) + reader-fit (`WordFlip.reader-fit.test.tsx`) + workspace rollout B2 + w1 payload + git
- **Component:** `primitives/visual-primitives/literacy/WordFlip.tsx` (workspace only) + boss `wordFlip.card.ts` / `wordFlip.boss.ts` + `wordFlipDomain.ts` (ask, key, misses, model pairs) + `wordFlipLevers.ts` (lever set) · **Generator:** `service/literacy/generate-word-flip.ts` · **Catalog:** `service/manifest/catalog/literacy.ts` (`...bossEntry(wordFlipCard)`)
- **Status:** ACTIVE (no open conflicts)

Static derivation for the word-flip slice of handoff 22 L2.

## Consumers (blast radius)

| Consumer | Channel | Evidence | Last seen |
|---|---|---|---|
| K-2 inflection: plurals (-s, -es, -y→ies, irregular), past tense (-ed, irregular) | catalog evalModes | `literacy.ts` word-flip entry | live |
| K PRE band | reader-fit [2] | `WordFlip.reader-fit.test.tsx`; `qa/reader-fit/word-workout-word-flip-PRE-2026-07-15.md` | 2026-07-15 |
| DI port 3 (answer chips deleted: tapping printed plurals is reading, and printed the answer) | code [5] | `wordFlipScript.ts` header | 2026-08 |
| Shared teaching workspace + live journey (boss since 2026-10-20) | live [2] + code | `wordFlip.boss.ts`; w1 payloads | 2026-10-20 |

## Requirements

### R1 — The answer is the changed word, said aloud · OBSERVED
- **Property:** plural: "one X, now N: N what?"; past: "today I X … yesterday I…". The spoken key (`flipKey`) is the changed word, alone or in the frame's phrase; the source word said back and a doubled rule (dogses, jumpeded) are not it. An answer equal to its source word (one sheep, two sheep) is rejected by `validateWordFlipData`. No answer chips; the source card is tap-to-hear only (`runner.requestHear`, silent, the word unchanged).
- **Demanded by:** DI port 3; workspace.
- **Evidence:** `wordFlipDomain.ts`; `WordFlip.workspace.test.tsx`.
- **Probe:** `npm test -- WordFlip.workspace`.

### R2 — The changed word is a blank until credit · OBSERVED
- **Property:** the many/yesterday card shows the picture(s) and a blank; the answer prints only on credit (`data-flip-reward`). A rule is modeled only on a word the session never asks (`flipModelFor`, the model levers of R4).
- **Demanded by:** Pedagogy rule #1; DI port 3.
- **Evidence:** `WordFlip.tsx` frame; `wordFlipLevers.ts` (`freePairs`).
- **Probe:** `npm test -- WordFlip`.

### R3 — Pre-reader chrome · OBSERVED
- **Property:** at K the grade and mode badges, the counter and the hint line are hidden.
- **Demanded by:** K PRE band.
- **Evidence:** `WordFlip.tsx`; `WordFlip.reader-fit.test.tsx`.
- **Probe:** `npm test -- WordFlip.reader-fit`.

### R4 — In-item levers · OBSERVED
- **Property:** `rule_model_cards` (regular) / `irregular_model` (irregular) show a before/after card pair on a word no session item uses; an irregular model never shares the item's change pattern (foot never gets tooth or goose). `familiar_noun` / `common_irregular` open an ungraded item of the same rule on another common word, not the model's. Carriers `both` / `shown`. One lever set (`FLIP_LEVERS`): the models are type `model` (the lesson's tier says when, `supportFact`), the practice items `easier`; every spoken miss is answered by a lever.
- **Demanded by:** handoff 22 L2.
- **Evidence:** `qa/eval-reports/levers-literacy-L2-2026-09-28.md`.
- **Probe:** `npm test -- wordFlipLevers WordFlip.levers.workspace`.

### R5 — `build_inflect` is a fork · OBSERVED
- **Property:** `build_inflect` (open build: base + ending cards, "I'm done!", many words pass) is its own challenge type and mounts its own surface (`WordBuildAffix` with the inflect rules and the boss's `boss` prop: assignment + bound lever set `word_frame` clue, `ending_chart` legend, `fewer_endings` easier). R1 and R2 do not apply to it: the answer is made from cards, not said, and the board shows the cards from the start. The six spoken modes are unchanged; a blend with a spoken mode leaves the build out.
- **Demanded by:** OB-8L (`qa/open-build/ROADMAP.md`).
- **Evidence:** `qa/open-build/word-flip-2026-10-08/REPORT.md`.
- **Probe:** `npm test -- WordFlip.buildInflect.workspace`.

### R-WS — Word space: a single-rule session with a support tier takes its bases from code · OBSERVED 2026-10-13
- **Property:** with a support tier, no remediation focus and one active rule, the session's 5 bases come from `service/wordSpace/wordFlipSpaces.ts`: plural_s / plural_es / plural_y from pictured countable library nouns (object categories only; no plural-form words such as goggles; no zero plurals such as moose) plus the rule's seed table; irregulars, past_ed and past_irregular from their seed tables. The answer is `deriveWordFlipAnswer`, unchanged. Beta: syllables, a final cluster, -es after s/x, an irregular's kind (vowel change < other form; run → ran < go → went), -ed as its own beat (painted). Each challenge carries a `wordSpace` stamp. Mixed sessions and build_inflect are unchanged.
- **Probe:** `npm test -- src/components/lumina/service/wordSpace/wordFlipSpaces.test.ts`; `scripts/word-space-lab/probe.sh word-flip after ...`.

## Conflicts

None open.

## Changelog
- 2026-10-20 — **Boss migration** (wave 2). Runner-era wiring re-based onto the workspace boss: R1's ask and key now come from `wordFlipDomain.ts` (`flipAsk`, `flipKey`, a `SpokenKey`) instead of `wordFlipWorkspace.ts`; R2's model pair from `flipModelFor` instead of the deleted `wordFlipScript.ts` (`pickModelPair`, DI cue lines); R4's levers are one lever set; R5's surface takes an optional `boss` prop (word-builder's `build_affix` unchanged). Deleted: `wordFlipScript.ts`, `wordFlipWorkspace.ts`, `adapters/wordFlipLive.ts`, `pip/wordFlipPipPose.ts`, the catalog tutoring block and guidance prose. Added to R1: a zero-plural item (answer = source) is rejected. The generator now stamps the lesson's `supportTier` on spoken sessions.
- 2026-10-13 — **R-WS word space** (`/add-word-space`). Before (`qa/word-space-lab/2026-10-13/word-flip/before.txt`): the tier changed nothing (cloud, cat, dog, star at easy and hard alike; box, fox, peach, bus, sandwich in every -es session). After: plural_s easy tag, car, whale → hard camera, ambulance, parrot; plural_y easy cherry, fly → hard trophy, factory, battery; past_irregular easy run, sit, give → hard go, do, say.

- 2026-09-28 — derived (initial) with R4 (levers). `MODEL_PAIRS` exported for the levers. --check COMPATIBLE: `WordFlip.workspace`, `WordFlip.reader-fit` pass.
- 2026-10-08 — R5 added: `build_inflect` open build is a fork; R1-R4 unchanged (`WordFlip.workspace` and levers tests pass).
