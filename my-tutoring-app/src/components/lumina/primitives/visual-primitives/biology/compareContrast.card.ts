/**
 * Compare and contrast's card: how its one act is wired to the live tutor (`components/live-activity/boss.ts`). The
 * catalog reads it; the behavior is `compareContrast.boss.ts`.
 */
import { defineCard, SAY_OR_SHOW, SPOKEN_AUDIO } from '../../../components/live-activity/boss';
import type { CompareMiss } from './compareContrastWorkspace';

const MISSES: readonly CompareMiss[] = ['other_one', 'only_one', 'said_both'];

export const compareContrastCard = defineCard<CompareMiss>({
  id: 'bio-compare-contrast',
  grades: ['Kindergarten', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8'],
  modes: {
    alike_or_different: { ...SAY_OR_SHOW, moves: 'may instead tap a picture or Both; a tap is checked at once', misses: MISSES, unanswered: MISSES },
  },
  words: {
    job: 'decide, one characteristic at a time, whether it belongs to the first thing, the second thing, or both',
    answer: 'the thing it belongs to, or both',
    question: 'whom one characteristic belongs to',
  },
  audio: SPOKEN_AUDIO,
});
