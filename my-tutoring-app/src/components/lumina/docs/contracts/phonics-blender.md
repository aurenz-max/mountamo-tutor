# Contract: phonics-blender

- **Derived:** 2026-07-15 · evidence window: curriculum-fit probe 2026-07-15 (live Firestore + Gemini embeddings) + reader-fit PRE 2026-07-15 + grade-fidelity close-out 2026-07-15 + EVAL_TRACKER (RF-1/RF-2, PB2-1..4, SP-7) + K census tally (`qa/reader-fit/BACKLOG.md`) + git to 2026-03.
- **Component:** `primitives/visual-primitives/literacy/PhonicsBlender.tsx` · **Generator:** `service/literacy/generate-phonics-blender.ts` · **Catalog:** `service/manifest/catalog/literacy.ts:117`
- **Status:** ACTIVE (no open conflicts; 2 resolved on record; 4 gap requirements OPEN; 2 catalog divergences flagged; 1 queued live-probe follow-up — see R2).
- **jsdom band tests:** `.../literacy/__tests__/PhonicsBlender.reader-fit.test.tsx` (7/7 as of 2026-07-15).

Second contract after the sorting-station pilot. phonics-blender is the K-band blending
surface: it absorbed two 2026-07-15 consumer-driven edit waves in one day (RF-1/RF-2 PRE
band-gate in `7cb5e5f`; `clampGradeToK2` grade fix in the same commit), which is exactly the
"edited for one consumer while others depend on it" profile the contract system exists to
protect. The structural parallel to sorting-station is deliberate: the PRE presentation
conflict (C1 here / C2 there) and the tap-simplicity-vs-commit-step near-miss (C2 here /
C3 there) are the same two conflicts, resolved the same two ways (band gate + scoping).

## Consumers (blast radius)

| Consumer (skill/band/topic family) | Channel | Evidence | Last seen |
|---|---|---|---|
| K PRE band — CVC blending (`cvc`) | census 2/6 + reader-fit + live | `qa/reader-fit/phonics-blender-PRE-2026-07-15.md`; EVAL_TRACKER RF-1/RF-2 (~474–475); live 3/3 | 2026-07-15 |
| Grade 1 (reader) — `cvce_blend`, `digraph` full-chrome modes | catalog + component reader branch | catalog evalModes (Tier 2/3); component `!isPreReader` path | 2026-07-15 |
| Grade 2 (reader) — `advanced` (r-controlled / diphthong) | catalog + grade ladder | catalog evalModes (Tier 4); `clampGradeToK2` 2→r-controlled | 2026-07-15 |
| Curriculum blend/decode subskills (K blend-CVC, G1 decode-CVC, G2 digraph/blend/vowel-team) | curriculum-fit probe 2026-07-15 | probe best-cosine K 0.813 / G1 0.809 / G2 0.830 (MATCH); several G2 subskills NAME phonics-blender | 2026-07-15 |
| Live tutor (Gemini Live, not TTS) | tutor-report + bespoke journey | `qa/tutor-reports/phonics-blender-live-lesson-2026-07-15.md` (3/3); `build_phonics_blender_journey` | 2026-07-15 |
| Content-contract / phoneme accuracy | EVAL_TRACKER + generator | PB2-1..4 (~626–629); SP-7 (~172–178) | 2026-03-15 |
| Eval-test / IRT calibration (4 modes) | EVAL_TRACKER | 4/4 pass row (~19, 2026-07-15) | 2026-07-15 |
| Grade-fidelity ladder (K/1/2) | git + generator | `qa/topic-fidelity/grade-fidelity-closeout-2026-07-15.md` (Task 4); commit `7cb5e5f` | 2026-07-15 |

> **Note — support tier: WIRED 2026-08-02 (scaffold withdrawal only); structural
> difficulty still absent.** ~~The generator destructures `difficulty` and immediately
> `void`s it; there is no `config.difficulty` lever.~~ Superseded — see the 2026-08-02
> changelog entry. `ctx.supportTier` now stamps four presentation/instruction fields
> (`showBlendPreview`, `showSlotCount`, `showTileLetters`, `nameTargetPhonemes`) plus
> `supportTier` itself, in CODE after the parse. The standing ruling is unchanged and now
> ENFORCED rather than merely asserted: **difficulty here is the eval-mode ladder**
> (cvc → cvce/blend → digraph → advanced); the tier is strictly WITHIN-mode and must never
> become a word-difficulty axis. Nothing tier-related reaches the prompt, so the draw is
> identical across tiers (R9). `config.difficulty` is still stripped from the merge — the
> tier is read from the normalized `ctx.supportTier`, never re-parsed here.

## Requirements

### R1 — PRE-READER HOW-TO-PLAY, durable ORIENT carrier · OBSERVED (live 3/3, committed 7cb5e5f) · ⚠ RE-BASED 2026-10-20 (boss)
- **Re-based (boss, 2026-10-20):** the scripted `[ACTIVITY_START]`/`[DI_BLEND_ITEM]` how-to-play and the catalog directive are gone. The carrier is now the boss: the task ("Blend the sounds of the letters on screen and say the whole word out loud."), the card `job` and `moves` ("may tap a letter to hear its sound first") in the guidance, and the shared doctrine's rule to read the instruction aloud to a learner who cannot read (never the letters: reading them is the task). Still answer-free by construction (`askLeaks`). Probe: `node scripts/boss-card.mjs phonics-blender`; `PhonicsBlender.workspace.test.tsx` (the task never contains the word).
- **Property:** at Grade K the tutor voices the play protocol (tap each sound → put the sounds in order → say the whole word) at `[ACTIVITY_START]`, and voices "tap the tiles in the order you hear them" at `[PHASE_TO_BUILD]` — answer-free (never says which tile is correct or spells the word), and **explicitly overriding the lesson one-sentence cap** because the on-screen labels the K band-gate hid (R3) are the child's only other instruction channel. A pre-reader who cannot read "Tap each sound"/"Arrange the sounds"/"Sound Bank"/the Check button gets the whole protocol by voice.
- **Demanded by:** K PRE band.
- **Evidence:** catalog `PRE-READER HOW TO PLAY` aiDirective (`literacy.ts:201–213`); EVAL_TRACKER RF-1; live report activity_start + phase_to_build beats (3/3).
- **Probe:** `/tutor-test phonics-blender --probe` — 0 findings, all contextKeys resolve, PRE directive present in the prompt preview. Runtime: `run_tutor_live.py --lesson --runs 3` with `build_phonics_blender_journey` at Grade K → a tap/listen action + the first word voiced at activity-start, "put the sounds in order" at build, survives the cap.

### R2 — per-tap STIMULUS is spoken · OBSERVED (component emit; live-tap UNVERIFIED — see caveat) · RE-BASED 2026-10-20
- **Re-based (boss, 2026-10-20):** a tapped letter calls the runner's `requestHear(soundRequest(sound))`: silent, host-authored, the sound only, never the word; never withdrawn by band or tier. The `[PRONOUNCE_SOUND]` tag and its caveat below are history. Probe: `PhonicsBlender.workspace.test.tsx` ("a tapped letter asks for its sound silently, as the host, never the word"), reader-fit and support-tier suites.
- **Property:** tapping a sound tile speaks that phoneme, and tapping the word speaks the whole word — via a per-tap `[PRONOUNCE_SOUND]` sendText that carries its own self-contained content ("This sound is /k/. /k/."). This is a per-tap message, NOT the greeting/switch path, so it is never subject to the lesson one-sentence cap (the key contrast with `addition-subtraction-scene`, whose whole story had to ride the capped greeting).
- **Demanded by:** K PRE band (a pre-reader receives the sound only by voice) + every reader grade (the sound channel is the point of the primitive).
- **Evidence:** component `[PRONOUNCE_SOUND]` sends (`PhonicsBlender.tsx:282,295`); jsdom test "tapping a sound tile speaks it via [PRONOUNCE_SOUND]"; reader-fit Audit B STIMULUS = PASS.
- **Probe:** jsdom `PhonicsBlender.reader-fit.test.tsx` — tapping `sound /k/` fires exactly one `[PRONOUNCE_SOUND]`. **Live-tap probe (queued):** drive a K session and tap a tile → the tutor actually says the sound.
- **⚠ Caveat (queued verification):** the component emits `[PRONOUNCE_SOUND]` but the catalog `PRONUNCIATION COMMANDS` directive (`literacy.ts:221`) triggers on `[PRONOUNCE]` — a tag-prefix mismatch (`[PRONOUNCE_SOUND]` does not literally start with `[PRONOUNCE]`). In practice the message body is self-executing so Gemini most likely still pronounces it, and the live-lesson runs never tapped a tile, so tap-pronunciation is **verified in jsdom (emit) but unverified at runtime (Gemini response)**. Queued as a phonics-blender reader-fit follow-up (executor `/tutor-test`, add a tap-pronounce beat) — do NOT "fix" the tag by renaming in place without a `--check` run; a rename touches every reader grade's audio path.

### R3 — K band-gate presentation (letter-primary, chrome hidden) · OBSERVED (live 3/3, committed 7cb5e5f)
- **Property:** at `isPreReaderGrade(gradeLevel)` (Grade K) the tiles are **letter-primary** — the letter the child sees in the built word is the tile face, and the `/k/` slash notation (rule-6 unreadable) is gone (the sound is still spoken on tap, R2); the phase stepper (Listen/Build/Blend), the "Word N of M / N completed" counter, the Grade/pattern + phase-description badges are hidden (rule 7); the instruction labels ("Tap each sound to hear it", "Arrange the sounds", "Sound Bank", "Blended together") are hidden (the tutor voices them, R1); the redundant text feedback card is hidden (drop-zone slot flash + SFX + spoken `[BUILD_CORRECT/INCORRECT]` carry it, rule 5); the Clear affordance is dropped (tap a placed tile to remove). **Grade 1+ demands the inverse** — full chrome, `/k/` notation, instruction labels, Clear — the gate is `isPreReaderGrade`, nothing leaks across (see C1).
- **Demanded by:** K PRE band. Grade 1+ demands the inverse.
- **Evidence:** component `isPreReader` gate (`PhonicsBlender.tsx:178`, `:647`); `isPreReaderGrade` import from `utils/kindergartenMode`; EVAL_TRACKER RF-2; reader-fit Audit C rules 1/3/6/7.
- **Probe:** jsdom `PhonicsBlender.reader-fit.test.tsx` at `makeData('K')` vs `makeData('1')` — K hides counter/badges/stepper/labels/`/k/`, tiles letter-primary; Grade 1 keeps counter, "Grade 1" badge, "Tap each sound to hear it:", `/k/` notation, Clear + "Sound Bank:".

### R4 — the answer is SPOKEN, and only a tutor verdict advances · OBSERVED · ⚠ RE-BASED 2026-08-09 (was "Check retained at K")
- **Property:** the child's answer to a blending item is **the whole word said aloud**, judged in-band from the audio by the Live tutor. Nothing on screen commits, checks, or advances: no Check, no Ready-to-Build, no Blend, no Next Word, no push-to-talk mic, and no `setTimeout`-to-advance. Progression has exactly one cause — a sentinel-classified tutor verdict.
- **What this replaced, and why the original property is moot.** R4 originally pinned an explicit **Check** button, on the reasoning that arranging sound tiles is a multi-part construction that needs a commit step (rule-2 exception; C2). **There is no longer anything to commit** — the tile-arranging step is gone entirely (C3). The letters are a stimulus the child READS, not pieces they assemble, so the "never judge an unfinished build" guarantee has no unfinished build to guard. It survives only in the trivial sense that a spoken answer is atomic: the child either said a word or did not.
- **Demanded by:** pedagogy (blending is a verbal skill); the DI modality; K PRE declutter is no longer a counter-party — it agrees.
- **Evidence:** the single voice-anchored attempt per word in `PhonicsBlender.tsx`; `judgingContract` in `phonicsBlenderScript.ts`; jsdom "no button may carry the child forward"; the lane's grep gate (no advance timer, no PTT hook, no next/check action in the file).
- **Probe:** jsdom — no `Check`, `Ready to Build`, `Blend!`, `Next Word` or `Clear` control renders at K **or** at Grade 1. Grep — `setTimeout(…advance/next…)`, `AUTO_ADVANCE`, `useSpokenWordCapture` and `LuminaDropZone` are all absent from the component.

### R5 — grade ladder tracks the canonical grade (K is not the default) · OBSERVED (probe-confirmed, committed 7cb5e5f)
- **Property:** the pattern ladder reads the canonical curriculum grade `ctx.grade` via `clampGradeToK2` — Grade K → `cvc`, Grade 1 → `blend` (default), Grade 2 → `r-controlled`; grade > 2 clamps to `'2'` (a K-2 primitive tops out by design — grade-above is WRONG-PRIMITIVE, not a taller rung). Grades 1–2 must **NOT** be served pinned-K CVC content. This was a real dead lever before `7cb5e5f`: the generator read the PROSE band (`ctx.gradeContext`, "kindergarten students…") and matched it against `['K','1','2']`, which never equaled a grade key, so every objective fell to the `'K'` fallback — and it destructured `objectiveGrade` then immediately `void`ed it.
- **Demanded by:** grade-fidelity sweep (`7cb5e5f`); Grade 1 and Grade 2 reader consumers.
- **Evidence:** generator `clampGradeToK2(ctx.grade, …)` (`generate-phonics-blender.ts:228–232`); grade-fidelity close-out Task 4 (before: `grade 1 → cvc/K`; after: `grade 1 → blend/1`, `grade 2 → r-controlled/2`).
- **Probe:** grade-discrimination draw via `eval-test?...&grade=K|1|2` with NO pinned mode → K emits `cvc`/K, 1 emits `blend`/1, 2 emits `r-controlled`/2 (the close-out's confirmation line). tsc is never this probe.

### R6 — phoneme letters concatenate exactly to the target word · OBSERVED
- **Property:** every word's `phonemes[]` is in blending order and the concatenation of all `letters` fields (no separator) exactly spells `targetWord`; every sound gets its own phoneme entry (no skipped sounds — "nine" = 4 phonemes, not 2). This is not cosmetic: the build mechanic IS "arrange the tiles to spell the word," so a broken concatenation makes the challenge unsolvable or mis-keyed.
- **Demanded by:** every eval mode (the interaction depends on it); content-contract consumer (PB2-2, SP-7).
- **Evidence:** generator CRITICAL PHONEME RULES (`generate-phonics-blender.ts:276–292`); EVAL_TRACKER PB2-2, SP-7; jsdom fixture (letters `c`+`a`+`t` = `cat`).
- **Probe:** oracle-style — for every generated word, `word.phonemes.map(p => p.letters).join('') === word.targetWord`. eval-test `cvc` @ K passes today (5 CVC words, letters concatenate).
- **⚠ Note:** SP-7's status line claims phonics-blender cvce has *post-generation validation*, but the current generator enforces the concatenation rule via **prompt only** (no code-level validator in `generate-phonics-blender.ts`). Treat R6/R7 as prompt-enforced; the probe is the oracle check above, not a code path. A code-level validator is a candidate hardening (not a demand — no consumer has reported a failure since the 2026-03 prompt fix).

### R7 — silent-e is its own phoneme; irregular words excluded (cvce) · OBSERVED
- **Property:** in `cvce` words the silent-e is its **own** phoneme (sound `"//"`, letters `"e"`) and the vowel before it uses its long sound; **never** underscore notation (`a_e`, `i_e`) in the `letters` field; irregular words that don't follow the pattern are excluded (one, done, gone, come, some, love, have, give, live).
- **Demanded by:** `cvce_blend` mode consumer (Grade 1); content-contract (PB2-1, PB2-3).
- **Evidence:** generator guidelines + rules (`generate-phonics-blender.ts:198–201,285–290`), CHALLENGE_TYPE_DOCS.cvce (`:27–36`), schema `letters` description (`:113–116`); EVAL_TRACKER PB2-1, PB2-3.
- **Probe:** pin `cvce_blend` → each cvce word carries a silent-e phoneme with `letters:'e'` and `sound:'//'`; no `letters` field contains `_`; no word is in the irregular-exclusion list.

### R8 — one emoji per word (the visual anchor) · OBSERVED
- **Property:** every word carries exactly one emoji as the picture anchor for young/pre-readers; it is schema-`required`. At K this is load-bearing (the word emoji is the picture surface the reader-fit audit relies on when text is hidden).
- **Demanded by:** K PRE band (picture stimulus); schema contract.
- **Evidence:** schema `emoji` required (`generate-phonics-blender.ts:122–125,131`); prompt emoji rules (`:269–273`); reader-fit Audit A (word emoji COVERED — "emoji is schema-REQUIRED"); jsdom "the word emoji still shows".
- **Probe:** every generated word has a non-empty single-emoji `emoji`; jsdom renders `🐱` at K.

### R9 — mode purity under a pinned targetEvalMode · OBSERVED
- **Property:** a pinned `config.targetEvalMode` constrains the `patternType` enum to that mode's challenge types (`constrainChallengeTypeEnum`) so the draw is homogeneous — per-mode β anchors stay clean (a `cvc` pin never yields a `digraph` word). If Gemini drops `patternType`, post-process injects it from the eval constraint → config → grade default.
- **Demanded by:** eval-test / IRT calibration (4/4 modes; β is per-mode).
- **Evidence:** generator `resolveEvalModeConstraint` + `constrainChallengeTypeEnum` (`:164–176`) + post-process patternType injection (`:335–339`, PB2-4); EVAL_TRACKER 4/4 pass.
- **Probe:** pin each of the 4 eval modes ×2 → `patternType` and every word's phoneme structure match that mode's challenge types.

### R10 — intent sets scope; a theme decorates, it never picks the words · OBSERVED · ⚠ NARROWED 2026-09-16
- **Property:** `ctx.intent` supplies the skill and scope (a named pattern or sound is binding). A theme or interest in it (student interests, live since 2026-09-16; every intent is themed at PreK) goes to the title. The words are chosen as with no theme, plus at most 2 everyday theme words that obey every rule (dig, mud), never a rarer word to fit the theme (rig, truck). The shared line is `themedFocusLine` (`service/literacy/themeFocus.ts`).
- **Demanded by:** topic/intent consumers; student-interests rollout row 0 (`qa/personalization/ROLLOUT.md`).
- **Evidence:** before the change a themed K intent drew rig 2/4 and cop 1/4 (controls: cat dog sun bus hat); after, dig + mud only, 0/35 non-CVC words across pinned and unpinned draws.
- **Probe:** `node scripts/probe-literacy-themed-targets.mjs --only=phonics-blender` — themed and control draws, 0 non-CVC words; R6 holds on every word.

### build_blend — open build fork · OBSERVED (2026-10-08)
- **Property:** The shared letter build (`LetterBuildSurface.tsx`, blend kinds in `letterBuild.ts`), mounted for `task: 'letter_build'`. A start tile and an ending tile; code checks the tile order and the blend, the shared word judge whether the word is real. Separately, PHB-1 (2026-10-08): `cvce_blend` now serves blends when the objective names them (R9 mode purity holds: one pattern per session). The existing modes are unchanged.
- **Probe:** `LetterBuild.workspace.test.tsx`; headless drive `qa/open-build/phonics-blender-2026-10-08/drive/`.

### R11 — word space: with a support tier, code picks the words · OBSERVED 2026-10-13
- **Property:** with `ctx.supportTier` set and no `ctx.remediationFocus`, `cvc`, `cvce_blend` (cvce or blend), `digraph` and `advanced` (r-controlled or diphthong) take their words from `service/wordSpace/phonicsSpaces.ts`: every word inside the objective's letter scope (`scope.ts`: a letter group, one short vowel, named blends), its tiles built from the library's letter-to-sound alignment, ranked by a structural beta, and picked by tier (`tierPick`; a letter group draws two thirds from its new letters, `tierPickFocus`). No model call. Each word carries a `wordSpace` stamp {space, structure, beta}, not passed to the tutor (`blendItems` maps fields). Every word passes `isBlendWordUsable` (R6 concatenation, R7 silent-e tile, the pattern's tile); fewer than 4 words → the model path. The emoji is set only when the library has a reviewed picture (R8 narrowed: the emoji is the post-credit reward). `build_blend` is unchanged (code-built, shared judge).
- **Narrows R9's "the draw is identical across tiers":** that holds on the model path only. On the space path the tier changes the words; the pattern still never changes (mode purity holds).
- **Probe:** `npm test -- src/components/lumina/service/wordSpace/phonicsSpaces.test.ts`; `scripts/word-space-lab/probe.sh phonics-blender after ...` reads "code space" for every mode but build_blend.

## Conflicts

### C1 — PRE letter-primary/declutter (R3) vs Grade-1+ full chrome — RESOLVED 2026-07-15 via fork rung 2 (band gate)
Both demands are right for their consumers: a pre-reader cannot read `/k/` notation or the instruction labels, while a Grade 1+ reader is served by them (and by the phoneme notation itself, which is part of what they're learning). Resolved with the `isPreReaderGrade` presentation gate — one component, two presentations, zero leakage (committed `7cb5e5f`, jsdom 7/7, live 3/3). Structurally identical to sorting-station C2. A future edit in this zone (e.g. a shared PRE-pattern extraction with rhyme-studio) must preserve the gate, not collapse the two presentations.

### C2 — PRE tap-simplicity vs multi-item construction commit-step — RESOLVED 2026-07-15 via scoping (near-miss)
The PRE declutter pass dropped the Clear affordance (tap a placed tile to remove instead). A tempting over-general edit — "at K, tap=choose everywhere, drop Check too" — would have ablated the sort/build family's commit-your-work step. Resolved by scoping the declutter: Clear goes, **Check stays** because arranging sounds is a multi-part construction (R4). Recorded because the over-general "auto-submit at K" edit is exactly what a future declutter or K-stage pass would reach for. Same near-miss class as sorting-station C3 (R7 there).

### C3 — the tile-build mechanic vs blending as a verbal skill — RESOLVED 2026-08-09 by DELETING the build, NOT by forking
The DI port removes every button that advanced the child (Check, Ready to Build, Blend!, Next Word) and the push-to-talk mic. R4 as originally written **pinned the Check button by name**, so the port contradicted it — and the contract system's default answer to a contradiction is *fork, do not edit in place*.

**Forking was rejected, by user ruling.** The complaint that opened this lane was that the primitive's own modality is wrong: *"if the existing primitive asks the student to click the mic, then answer, the existing primitive is wrong. these instructions will result in worse pedagogy."* A fork would have left the click-driven version shipping next to the fixed one and let the manifest choose — preserving the defect under a routing decision. That is the same move the lane's handoff proposed as "ROUTE", rejected for the same reason.

**The build did not survive the first live run, and that is the real resolution.** The first port kept the tile-arranging step and made it a judged *gesture* attempt, so a word took two answers: arrange, then speak. Driven live at Grade K, the tutor said *"Your turn — put the sounds in order"* and the child answered by **saying "k-a-t"** — the pedagogically correct response to a blending task, and not the one the screen was asking for. User ruling: *"the exercise should be purely verbal using the DI capability, not a combination of clicking on tiles and speaking."*

**The pedagogical statement, so it is not re-litigated:** blending IS a verbal act — look at the letters, say each sound, run them together. Dragging tiles into order is *sequencing* practice wearing a blending costume; it can be performed correctly by a child who cannot blend, and it can be failed by a child who can. The letters remain on screen because reading them is the stimulus; they are no longer pieces to assemble.

**What a future edit must keep:** the answer stays spoken. If a later change reintroduces a placement, sort, or multiple-choice step *as the graded response*, it has ablated R4 whatever the UI looks like — and it should be a different primitive (see G1's segmentation gap, which genuinely wants a produce-the-tiles interaction and is a fork, not this mode).

### C4 — R8's always-visible emoji vs the answer-leak rule — RESOLVED 2026-08-09 by scoping R8 to POST-answer
R8 makes one emoji per word schema-required and calls it the visual anchor, *"load-bearing at K … the picture surface the reader-fit audit relies on when text is hidden"*. Under the verbal task that reading is a direct answer leak: 🐱 on screen tells a five-year-old the word is "cat" without a single sound being blended, and the child can answer the tutor correctly having decoded nothing. Same class as di-word-reading's founding rule (*"the printed word is the answer: no pictures or audio pre-cues before the child reads"*).

**Resolved by scoping, not by removal.** The emoji stays schema-required and still renders — as a **reward, after an affirmed blend**, and in the completion recap. R8's demand (every word carries a picture) is untouched; only its *timing* is constrained. The K reader-fit premise that made it load-bearing has also changed: text is no longer hidden at K, because the letters ARE the task.

**Related, same slice:** R3's *"Grade 1+ keeps `/k/` slash notation"* clause has no surface any more. The notation lived on the draggable phoneme tiles in the sound bank, and there is no sound bank — the stage shows the word's letters, and printing `/k/ /a/ /t/` next to them would hand over the sound-out. R3's band gate survives for **chrome** (badges, counter, the reader instruction line); its notation clause is dormant, not withdrawn.

## Gap requirements (close matches — the improvement queue)

Source: `curriculum_fit_probe.py --primitive phonics-blender --domain literacy --grades K,1,2`
run 2026-07-15 (subject `LANGUAGE_ARTS`). Verdicts: **K ABSTAIN (diffuse)** best-cosine
0.8133 — the top single match "Blend three phonemes into a CVC word (/d/ /o/ /g/ → dog)" is a
near-perfect fit and is fully served today; the "diffuse" flag comes from coherent-skill
count (2 < 3), i.e. *adjacent* tasks (segmentation, onset-rime) crowd the neighborhood.
**G1 ABSTAIN (diffuse)** best-cosine 0.8091 — the neighborhood is split between decoding
(served: "Decode short vowel CVC words", 0.7945) and **encoding/spelling** subskills
(0.8091/0.7910 — NOT ours, see G4). **G2 MATCH** best-cosine 0.8301, 5 coherent — and
several G2 subskills **name phonics-blender explicitly in their authored constraints**. The
core blend identity is served; the gaps are the adjacent tasks the neighborhood demands.

### G1 — CVC segmentation (word → sounds, the inverse of blending) · OPEN
- **Near-consumer:** K `Segment a CVC word into three phonemes (dog → /d/ /o/ /g/)` (probe 0.8034) + `Blend and segment individual sounds in CVC words using manipulatives` (LA001-03-D, 0.8054). The published K curriculum pairs blend AND segment on the same skill node ("Phoneme Blending & Segmentation").
- **Shortfall:** the primitive only **blends** (arrange sound tiles → build the word). There is no **segment** task (hear/see the word → break it into its sounds). At K this must be tap/spoken, not typed.
- **Path:** eval-mode split (`segment`) → `/add-eval-modes` (reuse the phoneme model; the interaction inverts: start from the whole word, produce the ordered tiles). If the segment answer is spoken, see `docs/SPOKEN_INTERACTION_DOCTRINE.md` — and for this primitive specifically, check `qa/di/BACKLOG.md` item 16 FIRST: phonics-blender is the DI loop-port pilot ([[production-modality-roadmap]]).
- **Relation to R-series:** additive — shares R6's phoneme model but reverses the interaction. No conflict.

### G2 — onset-rime blending (2-part grain) · OPEN
- **Near-consumer:** K `Blend onset and rime (/c/ + /at/ → cat)` (probe 0.7919).
- **Shortfall:** the primitive tiles at the **phoneme** grain (3 tiles for cat: /k/ /a/ /t/). Onset-rime is a coarser 2-part grain — one onset tile + one rime chunk (/c/ + /at/) — a legitimate earlier decoding step the K curriculum teaches before full phoneme segmentation.
- **Path:** eval-mode split or config axis (`onset_rime`) where the tile set is `[onset, rime]` rather than per-phoneme → `/add-eval-modes`. Touches the "one phoneme per tile" assumption baked into the schema/prompt — the fork declares the coarser grain as its task identity.
- **Relation to R-series:** touches R6 (concatenation still holds: onset-letters + rime-letters = word) but relaxes "every sound its own tile" for this mode only. Additive; the fork carries the exemption in its declared identity, not by weakening R6.

### G3 — vowel teams at Grade 2 (ai, ay, ee, ea, oa, ow) · OPEN — STRONGEST (curriculum names the primitive)
- **Near-consumer:** G2 `Vowel Teams — blend and read words with long vowel team patterns … manipulate letter tiles to build words in the phonics-blender` (LA001-01-a, probe **0.8301 — the TOP Grade-2 match**). The curriculum author wrote "in the phonics-blender" directly into the subskill constraint — this subskill was authored to route here.
- **Shortfall:** phonics-blender has **no vowel-team eval mode**. Its Grade-2 modes are `r-controlled` and `diphthong` (`advanced`, Tier 4) only. Vowel teams (ai/ay/ee/ea/oa/ow) are a distinct "multiple letters, one vowel sound" pattern — the same *shape* the schema already handles for digraphs/r-controlled/diphthongs (a multi-letter `letters` field = one phoneme), just not enumerated.
- **Path:** eval-mode split (`vowel_team`) → `/add-eval-modes` — add a CHALLENGE_TYPE_DOCS entry, extend the `patternType` enum + the Grade-2 guidelines, mirror the digraph one-phoneme-two-letters treatment. Low-friction because the phoneme model already supports the shape.
- **Relation to R-series:** additive; extends R9's mode family and R6/R7's multi-letter-phoneme handling. No conflict. Sequence this FIRST among the gaps — highest cosine, explicitly authored to the primitive, cheapest lift.

### G4 — decode↔encode routing boundary (NOT a build gap) · BOUNDARY NOTE
- **Near-consumer / non-consumer:** at Grade 1 the diffuse verdict is driven by **encoding/spelling** subskills sitting next to phonics-blender's decode identity: `Spell common CVC and CVCe words by dragging letters` (LA006-07-a, 0.8091), `Encode all three sounds in a CVC word` (LA002-02-b, 0.7910).
- **Ruling:** these are **cvc-speller's** job (encode/spell: word → produce spelling), not phonics-blender's (decode/blend: sounds → build/read the word). This is the same routing boundary as sorting-station↔comparison-builder. Do NOT build spelling/encoding into phonics-blender to "win" these matches — that would blur two β ladders and duplicate cvc-speller. Recorded so a future densifier reads the boundary instead of re-discovering it. If the manifest is mis-routing encode subskills HERE, that's a catalog-description sharpening job (see projection), not a primitive gap.
- **Relation to R-series:** none — this protects the primitive's identity, not a requirement.

## Catalog projection

Curator prompt sees `id`/`description`/`constraints` only (`generate-manifest.ts` catalogContext).
**These are proposals — NOT applied in this derive-only run** (phonics-blender catalog is out of
scope per the handoff; only the sorting-station rider was authorized). Queue the apply behind a
`--check` run.

- **description:** **DIVERGENT ×2.**
  - "Audio playback via **TTS**" is wrong — phonics audio is **Gemini Live**, not TTS
    ([[audio-architecture-gemini-live]]); every pronunciation rides `sendText`/`[PRONOUNCE_SOUND]`
    through the live tutor. Proposed: "Sounds and words are voiced by the live tutor on tap."
  - "AI-generated word **images** on success" overstates — the visual is a single schema-required
    **emoji** per word (R8), not a generated image. Proposed: "an emoji word-picture per word."
  - The blend-vs-encode identity could be sharpened (lead "decode/blend sounds into words" so the
    curator stops drawing G4's encoding subskills here).
- **constraints:** currently "Grades K-2 only. Requires phonics/decoding content." — thin vs the
  enforced band reality. Proposed BAND FLOOR (mirroring decodable-reader / sorting-station):
  "BAND FLOOR: at Kindergarten route only `cvc` (pre-reader letter-primary tiles, sounds voiced on
  tap); `cvce`/`blend`/`digraph` are Grade 1; `r-controlled`/`diphthong` are Grade 2. Decode/blend
  only — spelling/encoding is cvc-speller's job."
- **evalModes:** the four per-mode descriptions are terse but accurate and load-bearing for the
  resolver. No change proposed (adding grade-band notes would help the resolver but eval-mode
  descriptions are deliberately excluded from catalogContext for load — a resolver-only edit).

## Changelog
- 2026-11-11 — **`look_again` added** (lever bench LB-22, `literacy/lookAgainLever.ts`): after a word read with one sound changed, a ring on that letter, its place only, at every tier (the split rows had no help lever for that miss; `sound_dots` stays hard-tier only). Nothing is said, the scene fact names the position and never the letter. R2 (tap-to-hear) and R4 (spoken answer, practice ungraded) hold; no requirement edited. The runner now exposes `lastMiss`, and a lever set's `onScreen` takes the miss each lever was pulled after. Probe: `lookAgainLever.test.ts`, `PhonicsBlender.levers.workspace.test.tsx`.

- 2026-10-20 — **Boss migration** (`phonicsBlender.card.ts` + `phonicsBlender.boss.ts`, spokenBoss). R1 and R2 RE-BASED (above); R3-R11 and the build_blend fork hold. Word items: a `SpokenKey` (the word; a sound-out that ends in it is right; separate sounds, letter names and a one-sound-off word are not). build_blend: a null key, the shared `LetterBuildSurface` now takes the boss's assignment and lever set (`boss` prop; the other four letter-build families keep the shared defaults). One lever set (`BLEND_LEVERS`): blend_slide `layout`, sound_dots/tracking_arrow `marks`, name_sound_model `model` (support: the lesson tier, default medium), short_word `easier`; build: pattern_card `clue`, model_word `model`, small_bank `easier`. Deleted: `phonicsBlenderScript.ts` (DISTAR cues), `phonicsBlenderWorkspace.ts` (merged into `phonicsBlenderDomain.ts`), `adapters/phonicsBlenderLive.ts`, hand Pip + `phonicsBlenderPipPose.ts` + its surface test, the catalog `tutoring` block and guidance prose, the scripted-cue tests in the support-tier suite (the key carries what the judging contract said). Catalog description corrected (no TTS, no generated images; an emoji after credit). The submission's metrics are unchanged.

- 2026-10-13 — **R11 word space** (`/add-word-space`). Before (`qa/word-space-lab/2026-10-13/phonics-blender/before.txt`, 2 runs per tier): every mode gave the same 4-5 words at every tier (cat dog sun bus pig; cake bike bone cute; ship chop thin fish; boy coin cow cloud house), cute pictured as a rabbit. After: every tier changes the words (cvc easy win/men/nut → hard tug/pig/bed; silent e lake/hole → snake/flute/bride; digraph chat/hush → chimp/which/shrimp). R9 narrowed to the model path; R8 narrowed (emoji only from reviewed pictures). `pickBundledPattern` now also reads r-controlled and diphthong objectives (an r-controlled objective drew diphthongs before).

- 2026-10-08: `build_blend` open build added as a fork (OB-3L). New challenge type; no existing requirement edited.

- 2026-09-29 — handoff 24 (table from the L3 report, user OK 09-28): in-item levers on every mode, `phonicsBlenderLevers.ts`. Help is visual except one model: `blend_slide` (split rows), `sound_dots` (only on the hard tier's joined row, which it re-segments per the 09-28 ruling), `tracking_arrow`, and `name_sound_model` (a letter no session word has, name and sound side by side, voiced). Simplify `short_word`: cvc a two-letter word that is no session word's ending; other modes a CVC word with the item's vowel. R2 holds (tap-to-hear unchanged), R4 holds (the practice word is ungraded; only the full word is credited). The tier stays the starting position. Catalog `levers: true`. `npm test -- phonicsBlender PhonicsBlender` 25/25.

- 2026-09-27 — handoff 19 (shared runtime, `/add-live-tutor-tools`): the workspace reads the eval mode from the wrapper's lesson pin, not a mode rebuilt in this primitive (slice 1), and publishes the scene after every render, so the scene setter drops its publish call and default fields (slice 3). Wiring only: no content, check, miss, verdict or tutor input changed; the sweep over saved payloads (J1-J8) and this primitive's tests pass. Compatible: no requirement changed.
- 2026-09-24 — **Teaching workspace, workspace only (rollout B2). R4 RE-BASED; R2 restated; all
  other requirements hold.** R4's property "only a sentinel-classified tutor verdict advances"
  protected one progression owner and no unearned credit: restated against the workspace, the
  observer's committed outcome advances, and nothing on screen commits or advances (unchanged).
  R2: a tapped letter now sends a silent host request for its sound (`soundRequest`), not the
  `[PRONOUNCE_SOUND]` tag the workspace tutor has no directive for; never the word. R3, the
  answer-leak rule (picture only while the credited word is held) and the tier levers hold;
  `nameTargetPhonemes` no longer reaches the tutor (the scripted model line is gone), and the
  `none` segmentation tier tells the tutor not to split the word. Probes: the reader-fit and
  support-tier jsdom suites, now mounted under a runtime; `PhonicsBlender.workspace.test.tsx`;
  smoke `cvc` text + `--audio` PASS.
- 2026-09-16 — **Student-interests rollout row 0. R10 NARROWED; R6 now also enforced in code.
  All other requirements hold.** The intent line is now the shared `themedFocusLine` (theme →
  title; ≤2 everyday theme words), and the K guideline "use words from the topic theme" became
  "words a five-year-old already says". New post-parse gate: a `cvc` word must be spelled C-V-C
  (`isCvcSpelling`, `letterGroups.ts`), carry 3 phonemes and have phoneme letters that spell it;
  failures drop, and the whole set is kept (with a warning) if fewer than 3 would remain.
  Probe: 8 themed + 4 control live draws at K (cvc pinned and unpinned), 0/35 non-CVC after;
  `typecheck:lumina` 0, full tsc 770 = baseline. Not browser-driven (generator-only change).
- 2026-08-09 — **DI MODALITY PORT, and then the task went PURELY VERBAL after one live run.
  R4 RE-BASED (C3), R8 SCOPED to post-answer (C4), R3's notation clause dormant (C4).
  R1/R2/R5–R7/R9/R10 hold.** phonics-blender is the pilot for `qa/di/BACKLOG.md` item 16.
  - **Deleted:** the push-to-talk mic (`useSpokenWordCapture`), the `Ready to Build!`,
    `Check`, `Blend!`, `Next Word` and `Clear` buttons, the three-phase stepper, the
    tile-arranging build (drop zones, sound bank, slot count), and the `setTimeout` that
    carried the child between phases. **No advance timer survives anywhere in the path** —
    the lane's checkable success gate, verified by grep.
  - **The shipped task.** The child sees the word's letters as cards, may tap any letter to
    hear that sound (never the word — the word is the answer), and SAYS the whole word into
    an open mic. One voice-anchored attempt per word; the Live tutor models, waits, judges
    the audio in-band, corrects contrastively, and its own affirmation is the advance.
    Hand-authored DISTAR script in `phonicsBlenderScript.ts`.
  - **TWO RULINGS, one day, and the second one reversed a design decision this contract had
    already recorded.** The first port kept the tile-build and made it a judged *gesture*
    attempt (two answers per word). Driven live at K, the tutor said *"put the sounds in
    order"* and the child said **"k-a-t"** — the right answer to a blending task, and not
    what the screen wanted. Ruling: *"the exercise should be purely verbal using the DI
    capability, not a combination of clicking on tiles and speaking."* See C3.
  - **Two answer-leaks the live run exposed, both closed:** the model row printed
    `c · a · t → cat` (the whole word, in green, before the child spoke) and 🐱 sat above
    it. Both are gone from the ask; the emoji is now a post-affirmation reward (C4).
  - **ENGINE CHANGE, generic and now UNUSED BY THIS PRIMITIVE:** `useJudgedSpeechLoop` could
    only anchor an attempt on a closed voice turn (DI-1), so any primitive whose answer is a
    manipulation was locked out of the tutor-owned clock. `LoopAttempt.source` + the
    `gesture-close` event + `submitGestureAttempt` widen the anchor (the cue is sent BEFORE
    the attempt opens — an attempt opened at commit time would block the very cue meant to
    provoke its verdict, `schedulePendingCue` refusing to send under an open attempt). The
    verbal ruling means **phonics-blender no longer calls it**; it is kept, tested, and
    waiting for the ports where touching genuinely IS the skill (word-sorter,
    sentence-builder, story-map). Flagged rather than buried: it has no production caller
    today.
  - **Support tiers: two levers live, two dead and asserted dead.** `showBlendPreview` now
    withdraws SEGMENTATION help (`full` separated letters with dots → `word` separated, no
    dots → `none` joined into one solid word). `nameTargetPhonemes` gates whether the
    scripted line models the sounds in order or only the word. `showSlotCount` and
    `showTileLetters` have no surface left — there are no build slots, and the letters ARE
    the stimulus; both are pinned as dead by test rather than silently ignored.
  - **Catalog:** `audioInput: { manual_activity: true }` added (the amplitude detector
    brackets each learner turn; Gemini's VAD is unusable for short spoken answers), and the
    tutoring block rewritten to the DI frame — sentinel discipline, a BLENDING directive
    naming what counts as an answer, a WAIT directive, and `contextKeys` **trimmed from 9 to
    4** to exactly what the component pushes (an unpushed key renders the literal string
    `(not set)` into the prompt).
  - **Verification:** typecheck:lumina **0**; full `tsc` **803 = baseline**, zero errors in
    any touched file; full Vitest **195 files / 2487 passing** (baseline 2483). Both
    literacy suites rewritten off the old modality, **30/30**; engine + DI-family
    **382/382**. Engine revert-bite bit (letting a gesture supersede an open voice attempt
    fails the strand test).
  - **⚠ PARTIALLY VERIFIED AT RUNTIME.** The live K run proved the loop connects, the tutor
    models from the script, the mic captures and the child's speech transcribes — that is
    what exposed the modality mismatch. **The verbal task as now shipped has NOT been
    driven:** that the tutor waits, judges a real blend strictly, affirms a sound-out that
    ends in the word, and advances on its own affirmation is unproven. Needs one mic
    sitting.
- 2026-08-02 — **`/add-support-tiers` (axis 3, scaffold withdrawal). COMPATIBLE — all 10
  requirements hold; no requirement weakened, no property changed for an existing consumer.**
  The tier is WITHIN-MODE only and lives entirely in code after the parse — **no tier text
  reaches the prompt**, so the item draw is unchanged (probe evidence: `digraph`@G1 drew
  ship/chop/fish/chat/shop at hard, medium AND no-tier; `cvc`@K drew cat/hat/pan/map at both
  easy and no-tier; `patternType` identical across tiers — **R9 intact**, tier and mode stay
  separable for calibration).
  - **Levers (all OPTIONAL; absent ⇒ byte-identical legacy full-help render).**
    `showBlendPreview` `'full'`→`'word'`→`'none'` (the listen-phase "c · a · t → cat" row:
    medium drops the ordered letter chain, hard hides the row); `showSlotCount` (hard
    collapses the exact-phoneme-count "?" slots into ONE open drop zone); `showTileLetters`
    (hard drops the letters sub-label under `/k/` on **reader** tiles); `nameTargetPhonemes`
    (hard: `[ACTIVITY_START]`/`[PHASE_TO_BUILD]`/`[NEXT_WORD]` introduce the word without
    enumerating its sounds or their count, and `[BUILD_INCORRECT]` no longer hands the tutor
    the correct order — it leans the catalog level-1 hint style).
  - **Band supports compose and WIN — nothing K needs is withdrawable.** R1 the Grade-K
    how-to-play protocol is exempt (protocol, not answer) and the hard reveal policy says so
    in-band; R2 tap-to-hear phoneme/word audio (`[PRONOUNCE_SOUND]`) is untouched at every
    tier and grade; R3 letter-primary K tiles make `showTileLetters` a **NO-OP at K**;
    R4 the Check confirm stays and its enable rule stays length-based (no auto-submit at any
    tier); R6/R7 no distractor or extra tiles were added; R8 the emoji is untouched. The
    deterministic "Blend!" fallback is never tier-gated.
  - **Tutor:** `supportTier` added to `aiPrimitiveData` + a `tutorRevealPolicy()` line
    appended to the three introduce-the-word sends, so the voice channel cannot re-reveal
    what the screen just withdrew. Catalog rider (applied by the batch orchestrator, not in
    this slice): `supportTier` added to `tutoring.contextKeys` + a `SUPPORT TIER — REVEAL
    POLICY` aiDirective.
  - **Verification:** jsdom 31/31 — the pre-existing `PhonicsBlender.reader-fit.test.tsx`
    7/7 still green (untouched) plus a new `PhonicsBlender.support-tiers.test.tsx` (24).
    Non-vacuity: reverting the four gates to hardcoded full-help fails exactly 10 of the new
    assertions and 0 reader-fit ones. Six live Gemini probes via `/api/lumina/eval-test`
    (`cvc`@K × hard/easy/none, `digraph`@G1 × hard/medium/none): hard carries the withdrawal
    stamps, easy/medium carry full-help values, **no-difficulty carries no tier fields at
    all**, and R6 concatenation + R8 emoji hold on 27/27 generated words.
  - **Lever dropped:** none of the answer-form levers were attempted — adding phoneme choice
    buttons or distractor tiles would violate R6/R7 and would convert the build mechanic.
- 2026-07-15 (baseline `--check`) — **COMPATIBLE, 10/10 requirements hold**: 13 eval-test draws (grade ladder exact K→cvc / 1→blend / 2→r-controlled; mode purity 8/8; concatenation + emoji 63/63 words; cvce silent-e clean; intent bias behaves) + jsdom 7/7 + scaffold probe (0 findings, PRE directive + PRONOUNCE present). R2 live-tap caveat unchanged (stays QUEUED). No property or code changes. Report: `qa/primitive-contracts/phonics-blender-check-2026-07-15.md`.
- 2026-07-15 — derived (initial, second contract after the sorting-station pilot). 10 requirements (all OBSERVED; R2 carries a queued live-tap caveat, R6 a prompt-vs-code note), 2 conflicts (both RESOLVED via the same band-gate + scoping forks as sorting-station C2/C3), 4 gap requirements from `curriculum_fit_probe` (K/G1 ABSTAIN-diffuse, G2 MATCH): G1 segmentation, G2 onset-rime, G3 vowel-teams (strongest — curriculum names the primitive), G4 decode↔encode boundary ruling. 2 catalog divergences flagged (TTS→Gemini-Live, images→emoji) — projection NOT applied (derive-only). Evidence: curriculum-fit probe 2026-07-15, reader-fit PRE + live 3/3, grade-fidelity close-out, EVAL_TRACKER RF-1/RF-2 + PB2 + SP-7, git to 2026-03.
