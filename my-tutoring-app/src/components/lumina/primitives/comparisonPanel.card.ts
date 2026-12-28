/**
 * The comparison panel's card: how its mode is wired to the live tutor (`components/live-activity/boss.ts`). The
 * catalog reads it; the behavior is `comparisonPanel.boss.ts`.
 */
import { defineCard, TAP_ONE } from '../components/live-activity/boss';
import type { CompareMiss } from './comparisonPanelWorkspace';

/** What a wrong tap shows (`compareMiss`). No lever answers them yet. */
export const COMPARE_MISSES: readonly CompareMiss[] = ['other_thing', 'said_true', 'said_false'];

export const comparisonPanelCard = defineCard<CompareMiss>({
  id: 'comparison-panel',
  grades: ['Kindergarten', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8'],
  modes: {
    compare: { ...TAP_ONE, misses: COMPARE_MISSES, unanswered: COMPARE_MISSES },
  },
  words: {
    job: 'tap the picture a feature belongs to, then thumbs up or down on a sentence about the two',
    answer: 'which of the two things a feature belongs to, or whether a sentence about them is right',
    question: 'the feature or the sentence, and the names of the two things',
  },
});
