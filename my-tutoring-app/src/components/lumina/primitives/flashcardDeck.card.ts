/**
 * The flashcard deck's card: how its mode is wired to the live tutor (`components/live-activity/boss.ts`). The
 * catalog reads it; the behavior is `flashcardDeck.boss.ts`.
 */
import { defineCard, TAP_ONE } from '../components/live-activity/boss';
import type { FlashcardMiss } from './flashcardRecall';

export const FLASHCARD_MISSES: readonly FlashcardMiss[] = ['other_card'];

export const flashcardDeckCard = defineCard<FlashcardMiss>({
  id: 'flashcard-deck',
  grades: ['Kindergarten', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8'],
  modes: {
    recall: { ...TAP_ONE, misses: FLASHCARD_MISSES, unanswered: FLASHCARD_MISSES },
  },
  words: {
    job: 'answer each card before it turns over: tap the meaning of the word, or for a pre-reader the picture that fits the meaning heard',
    answer: 'which choice is this card',
    question: 'the word on the card, or for a pre-reader its meaning with the word left out',
  },
});
