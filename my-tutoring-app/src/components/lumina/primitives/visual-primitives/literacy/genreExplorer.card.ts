/**
 * genre-explorer's card: how each mode is wired to the live tutor, in the shape every card shares
 * (`components/live-activity/boss.ts`). The catalog reads it; the behavior is `genreExplorer.boss.ts`.
 * Every item is one spoken answer (yes or no, which text, or the kind of writing) the tutor judges against the key,
 * so the boss is the spoken preset. Each mode is wired by STEP (`genreStep`): printed choices (the kinds menu, the two
 * texts) are `said_or_touched`, also buttons the activity checks (USER 2026-12-27, Never block a tap).
 */
import type { SpokenGenreMiss } from './genreExplorerDomain';
import { defineCard, SAY_OR_SHOW, SPOKEN, SPOKEN_AUDIO } from '../../../components/live-activity/boss';

const STEPS = {
  said: SPOKEN,
  said_or_touched: { ...SAY_OR_SHOW, moves: 'says which text or which kind of writing, or touches it' },
} as const;

export const genreExplorerCard = defineCard<SpokenGenreMiss>({
  id: 'genre-explorer',
  grades: ['Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6'],
  // Each item's known wrong answers (`genreSpokenMisses`), per mode only the misses its actions can show:
  // identify_basic has no pick-excerpt and a two-kind menu; compare_genres has no yes-or-no step.
  modes: {
    identify_basic: { steps: STEPS, misses: ['opposite_verdict', 'said_feature_back', 'close_relative'] },
    classify_genre: { steps: STEPS, misses: ['opposite_verdict', 'said_feature_back', 'close_relative', 'other_genre', 'said_broad_kind'] },
    compare_genres: { steps: STEPS, misses: ['other_text', 'said_both', 'close_relative', 'other_genre', 'said_broad_kind'] },
  },
  words: {
    job: 'say yes or no about what is in a short text, which of two texts something is true of, or what kind of '
      + 'writing a text is from the printed menu; a printed choice may also be touched',
    answer: 'the spoken answer',
    question: 'the texts and the ask',
  },
  audio: SPOKEN_AUDIO,
  levers: true,
});
