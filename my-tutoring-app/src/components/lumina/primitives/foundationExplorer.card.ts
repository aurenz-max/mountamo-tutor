/**
 * foundation-explorer's card: how its mode is wired to the live tutor (`components/live-activity/boss.ts`). The
 * catalog reads it; the behavior is `foundationExplorer.boss.ts`. Each concept is taught as an ungraded section with
 * its own line, then checked: the learner says a choice (the tutor judges it) or taps it (the activity checks it).
 */
import { defineCard, SAY_OR_SHOW, SPOKEN_AUDIO } from '../components/live-activity/boss';

/** What a wrong answer shows. No lever answers it yet (`/add-support-tiers`). */
export const FOUNDATION_MISSES = ['wrong_choice'] as const;

export const foundationExplorerCard = defineCard<(typeof FOUNDATION_MISSES)[number]>({
  id: 'foundation-explorer',
  grades: ['Kindergarten', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8'],
  modes: {
    self_check: { ...SAY_OR_SHOW, moves: 'may instead tap a choice; a tap is checked at once', misses: FOUNDATION_MISSES, unanswered: FOUNDATION_MISSES },
  },
  words: {
    job: 'meet each part of one picture, then answer one quick question about it',
    answer: 'their choice',
    question: 'the question on screen and its choices',
  },
  audio: SPOKEN_AUDIO,
});
