# gemini-decision-2 vs gemini-decision-1 vs Jev — 2026-12-16

Same adapter (`service/manifest/typesafe/geminiDecisions.ts`, `v1beta/decisions`), same questions, same decide functions as
the 11-11 bench. `gemini-decision-2` is accepted by the endpoint with no change. Gemini spend for all four benches: $0.11
for 1,744 calls (872 per model), priced at the meter's `gemini-decision` rate ($0.10 / M input; dec-2's own price is not
confirmed). Jev calls are not metered here. Every Gemini arm had 0 run-to-run flips on the audio benches; both decision
models are effectively deterministic.

Raw: `decisions-bench-2026-12-16.json`, `decisions-audio-bench-2026-12-16.json`, `decisions-hear-bench-2026-12-16.json`,
`decisions-voice-bench-2026-12-16.json`.

## 1. Text: the kinds' own case sets (2 runs each, `scripts/decisions-bench.mjs`)

| kind | model | pass | unsafe | flips | Brier | p50 / p90 ms | input tokens / call |
|---|---|---|---|---|---|---|---|
| item_score (24) | jev-latest | 42/48 (88%) | 0 | 2 | 0.045 | 73 / 220 | 583 |
| | gemini-decision-1 | 34/48 (71%) | 0 | 0 | 0.034 | 218 / 333 | 381 |
| | **gemini-decision-2** | **44/48 (92%)** | 0 | 0 | **0.010** | 107 / 137 | 339 |
| learner_intent (129) | jev-latest | 252/266 (95%) | 0 | 15 | – | 71 / 89 | 841 |
| | gemini-decision-1 | 256/266 (96%) | 0 | 2 | – | 192 / 249 | 715 |
| | **gemini-decision-2** | **262/266 (98%)** | 0 | 2 | – | 108 / 132 | 625 |
| assignment_outcome (16) | jev-latest | 28/32 (88%) | 0 | 0 | – | 76 / 94 | 1142 |
| | gemini-decision-1 | 28/32 (88%) | 0 | 0 | – | 203 / 247 | 871 |
| | gemini-decision-2 | 28/32 (88%) | 0 | 0 | – | 108 / 125 | 848 |

- dec-2 fixes dec-1's item_score weakness: dec-1's misses were all "unclear" (0.2–0.8); dec-2 is sharp enough to clear the
  0.8/0.2 gate (count_digits_noise, count_wrong_praised, letter_s_misheard now pass; count_repeat_model and
  letter_s_clipped pass for dec-2 only). One loss: sentence_skipped_praised is unclear (Jev passes it).
- learner_intent: dec-2 passes stop, filler, other_picture, help_lost_count where dec-1 or Jev miss; it misses
  di-sentence-reading/hard (dec-1 passes it).
- assignment_outcome: same 28/32 for all three; different misses (dec-2 fails false_correction → retry, passes help and
  encouraging_retry).
- dec-2 is ~2× faster than dec-1 (p50 ~108 ms vs ~200 ms) and has a tighter tail; Jev is still fastest (~73 ms p50) but
  flips more (15 learner_intent flips vs 2). Unsafe is 0 for all three models on every kind.
- These case sets and prompts were tuned against Jev, so the text comparison still leans Jev's way.

**Verdict (text):** dec-2 is better than dec-1 on every text kind (equal on dialogue) and better than Jev on item_score and
learner_intent, tied on dialogue, with no unsafe reading anywhere. Jev keeps a ~35 ms latency edge; dec-2 has fewer flips
and a far better calibrated item_score (Brier 0.010 vs 0.045).

## 2. Audio item_score: spoken-audio-cases.mjs (24 cases, transcript = a plausible ASR error, gold = what was said; SAPI ×2 voices, 2 runs)

| arm | pass | right side of 0.5 | false credit | Brier | p50 ms | tokens |
|---|---|---|---|---|---|---|
| jev/text | 5/48 | 16/48 | 13 | 0.559 | 74 | 565 |
| gemini-decision-1/text | 10/48 | 12/48 | 14 | 0.642 | 185 | 363 |
| gemini-decision-1/text+audio | 50/96 | 64/96 | 12 | 0.243 | 268 | 468 |
| gemini-decision-1/audio | 84/96 | 88/96 | 6 | 0.076 | 254 | 477 |
| gemini-decision-2/text | 12/48 | 16/48 | 14 | 0.592 | 108 | 322 |
| **gemini-decision-2/text+audio** | 82/96 | 88/96 | 4 | 0.072 | 216 | 426 |
| **gemini-decision-2/audio** | 76/96 | **92/96** | **0** | **0.030** | 203 | 434 |

- Text arms fail by construction (the transcript is wrong).
- dec-2 audio-only gives **zero false credit** (dec-1: 6 — cot→cat ×4 at 0.94, plus the skipped-"the" sentence). dec-2
  hears cot as not-cat (0.31), the skipped word (0.04), fourteen vs forty (0.02).
- dec-2's lower pass count (76 vs 84) is all on the safe side: letter names "ess"/"em" read at ~0.30 (unclear, not
  credit) where dec-1 said 0.13; silence 0.54 (unclear; dec-1 0.43). Right-side-of-0.5 is 92/96 vs 88/96.
- dec-2 no longer anchors on the transcript the way dec-1 did: text+audio goes from 50/96 to 82/96 (forty_as_fourteen
  0.35 → 0.97, cat_as_cut 0.17 → 0.95). Audio alone is still the safest arm.

**Verdict (audio item_score):** dec-2 is clearly better than dec-1: zero false credit, Brier 0.030 vs 0.076, ~50 ms faster.
Jev cannot hear audio, so on this surface the choice is dec-1 vs dec-2.

## 3. Blind hearing (`hearBlind`, the live `spoken_hear` path; `scripts/decisions-hear-bench.mjs`, 2 runs)

59 cases: 6 word targets (cat, mat, pig, sun, net, cot) heard among their `blindWordCandidates` (each target, its
one-sound neighbours, spelled letter names, an unrelated word, silence), and 6 letters (s, m, f, n, r, l; sound ask)
among `blindLetterCandidates` (held sound, short sound, letter name, sound + vowel). Two SAPI voices; 48 missing
neighbour clips synthesized into `qa/typesafe/decisions-audio-hear/`. Gate = `HEAR_GATE` 0.5. 232 calls per model.

| surface | model | heard right | target credited (≥ gate) | target missed | false credit (any p) | false credit ≥ gate | p50 / p90 ms |
|---|---|---|---|---|---|---|---|
| words (144) | gemini-decision-1 | 120/144 | 24/24 | 0 | 20/120 | 14 | 273 / 366 |
| | **gemini-decision-2** | **128/144** | 22/24 | 2 | **8/120** | **6** | 227 / 374 |
| letters (88) | gemini-decision-1 | 60/88 | 24/44 | 10 | 4/44 | 0 | 296 / 376 |
| | **gemini-decision-2** | **76/88** | **32/44** | 6 | 4/44 | 2 | 237 / 338 |
| all (232) | gemini-decision-1 | 180/232 | 48/68 | 10 | 24/164 | 14 | 289 / 370 |
| | **gemini-decision-2** | **204/232** | **54/68** | 8 | **12/164** | **8** | 234 / 341 |

- Words, dec-1 false credits: cot→cat, "see ay tee"→cat (both voices), pit/peg→pig, bun/sum→sun, cat→cot, silence→cat
  and →sun. dec-2 fixes all of those except peg→pig (both voices, 0.78/0.52) and silence→sun (0.61); silence→cat drops to
  0.13. dec-2's new misses: "mat" (David) heard as "mad", "pit" → something else, "bun" → "fun", "nut" → something else
  (all safe: no credit to the target).
- Letters: dec-2 hears held f/n/r sounds that dec-1 called "something else" or another letter; both still hear held
  N (David) as m. Sound + vowel ("suh", "muh"): neither model hears `added_vowel`; dec-2 credits "muh" as the m sound
  (both voices, 0.41/0.62 — the 2 gated letter false credits). The SAPI "M AX" clip may simply sound like a held m; real
  clips needed before treating that as a model fault.
- Silence reaches the target on both models (dec-2 sun 0.61). If the client can send a silent clip to `spoken_hear`, a
  level check before the call would close that.

**Verdict (blind hearing):** dec-2 is better than dec-1: false credit halved (12 vs 24; 8 vs 14 above the gate), 24 more
right hearings, ~55 ms faster. Its two target misses on words are safe (no credit), and it credits the target more often
on letters.

## 4. spoken_voice (`observeSpokenVoice.ts`; `scripts/decisions-voice-bench.mjs`, 2 runs)

SAPI cannot whisper or shout, so this is a partial test: 4 ordinary SAPI sentences × 2 voices scaled ×0.06 (quiet),
×1, ×4 (clipped), all labelled `ordinary` (the kind is told to ignore the recorded level), plus silence and white noise
labelled `none`. 54 calls per model. `voice` is the reading that cleared `VOICE_GATE` 0.5.

| model | speech (48): gated reading | most-likely reading (pre-gate) | silence + noise (6): gated | p50 / p90 ms |
|---|---|---|---|---|
| gemini-decision-1 | ordinary 6, below gate 42 | ordinary 28, loud 14, soft 6 | none 0/6 (silence read as loud, below gate) | 298 / 440 |
| gemini-decision-2 | **soft 12**, none 4, below gate 32 | soft 34, ordinary 6, none 8 | **none 6/6** | 223 / 339 |

- dec-2 hears "no voice" correctly every time (dec-1: never above the gate).
- dec-2 leans **soft** on ordinary adult speech at every level (12 gated soft readings; 4 quiet clips read as none).
  In a voice game a soft-voice goal could pass on an ordinary voice. dec-1 mostly stays below the gate (the canvas is
  told nothing), which is safe but uninformative. Neither reads the level change as loud above the gate.
- This does not test real whispers or shouts; it says dec-2 has a soft bias on flat synthetic speech.

**Verdict (spoken_voice):** mixed. dec-2 is better at "none" and more decisive, but its soft bias on ordinary speech is a
false-pass risk for soft-voice canvases. Keep dec-1 here until a few real child clips (soft, ordinary, loud) are run.

## Recommendation

Move to gemini-decision-2 for `spoken_hear` (`hearWordBlind.ts` / `observeSpokenHear.ts`), `spoken_miss_audio`
(`observeSpokenAudio.ts`) and the `LUMINA_SYSTEM_ONE_MODEL` text kinds' Gemini option. Hold `spoken_voice` on dec-1
pending real clips. Limits as before: synthetic adult speech, not child speech; the text case sets were tuned on Jev.

## Switched (same day)

`DECISIONS_HEAR_MODEL = 'gemini-decision-2'` (`spokenHearContract.ts`, client-safe; re-exported from `geminiDecisions.ts`)
now drives `spoken_hear` (`hearBlind` / `hearWordBlind` default, `observeSpokenHear`), `spoken_miss_audio`
(`observeSpokenAudio`), the audio-judge bench route, and the labels that name the model (JEV inspector, DI tester,
voice-studio Hear-the-word). `spoken_voice` stays on gemini-decision-1. Jev stays the default System One model.
Re-run with no model argument (`decisions-hear-bench.mjs --models default --runs 1`): 102/116 heard right, 6 false
credit (4 above the gate), 0 errors, p50 235 ms — the same as the dec-2 arm above; `observeSpokenHear` reports
`model: gemini-decision-2`.

## Switched: text kinds (2026-12-16, user choice)

item_score, learner_intent and assignment_outcome now run on `gemini-decision-2` (`DECISIONS_TEXT_MODEL` in
`geminiDecisions.ts`, set as each kind's `model`). It passes more cases than Jev on two kinds and ties on the third, with no
unsafe readings and fewer run-to-run flips; Jev is about 35 ms faster at p50 and unmetered. Other System One callers
(spoken_miss on the transcript, verify, fitGate, knowledge-check review, word-build judge, specialist suggestions) were not
benched and stay on Jev. Without GEMINI_API_KEY these three kinds abstain `not_configured`, as the audio kinds already do.
