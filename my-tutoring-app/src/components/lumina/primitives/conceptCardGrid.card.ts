/**
 * The concept cards' card: how their mode is wired to the live tutor (`components/live-activity/boss.ts`). The
 * catalog reads it; the behavior is `conceptCardGrid.boss.ts`.
 */
import { defineCard, TAP_ONE } from '../components/live-activity/boss';
import type { CardMiss } from './conceptCardGridWorkspace';

/** What a wrong tap shows (`cardMiss`). No lever answers it yet. */
export const CARD_MISSES: readonly CardMiss[] = ['other_card'];

export const conceptCardGridCard = defineCard<CardMiss>({
  id: 'concept-card-grid',
  grades: ['Kindergarten', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8'],
  modes: {
    which_card: { ...TAP_ONE, misses: CARD_MISSES, unanswered: CARD_MISSES },
  },
  words: {
    job: 'open each card, then tap the card a clue is about, one clue at a time',
    answer: 'which card a clue is about',
    question: 'the clue, with the card’s name taken out',
  },
});
