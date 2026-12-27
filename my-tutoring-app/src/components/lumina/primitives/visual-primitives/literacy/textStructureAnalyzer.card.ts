/**
 * text-structure-analyzer's card: how each mode is wired to the live tutor, in the shape every card shares
 * (`components/live-activity/boss.ts`). The catalog reads it; the behavior is `textStructureAnalyzer.boss.ts`.
 * Every item is one spoken answer (the linking word of a numbered sentence, how the passage is organised, or the part
 * an idea belongs in) the tutor judges against the key, so the boss is the spoken preset. Each mode is wired by STEP
 * (`textStructureStep`): a printed menu is `said_or_touched`, its cards are also buttons the activity checks
 * (USER 2026-12-27, Never block a tap).
 */
import type { SpokenTextStructureMiss } from './textStructureAnalyzerDomain';
import { defineCard, SAY_OR_SHOW, SPOKEN, SPOKEN_AUDIO } from '../../../components/live-activity/boss';

/** Every mode runs all three actions over its passage, so every mode names every miss (`textStructureSpokenMisses`). */
const MISSES: readonly SpokenTextStructureMiss[] = ['content_word', 'not_in_sentence', 'other_structure', 'said_topic',
  'said_signal_word', 'other_part', 'said_idea_back'];

const STEPS = {
  said: SPOKEN,
  said_or_touched: { ...SAY_OR_SHOW, moves: 'says which structure or part, or touches its card' },
} as const;
const MODE = { steps: STEPS, misses: MISSES };

export const textStructureAnalyzerCard = defineCard<SpokenTextStructureMiss>({
  id: 'text-structure-analyzer',
  grades: ['Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6'],
  modes: {
    chronological_description: MODE,
    cause_effect: MODE,
    compare_contrast: MODE,
    problem_solution: MODE,
  },
  words: {
    job: 'read a printed passage and say the linking word of a numbered sentence, how the whole passage is organised '
      + 'from the printed menu, or which labelled part an idea belongs in (or touch its card)',
    answer: 'the spoken answer',
    question: 'the ask and the idea card',
  },
  audio: SPOKEN_AUDIO,
  levers: true,
});
