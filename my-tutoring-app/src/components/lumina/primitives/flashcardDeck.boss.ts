/**
 * The flashcard deck's boss, on the tap preset (`components/live-activity/boss.ts`): the card is
 * `flashcardDeck.card.ts`; this file is what the preset cannot know: the content check, the items, the ask and the
 * harness's taps.
 */
import type { FlashcardDeckData } from '../types';
import { hasText as text, tapBoss } from '../components/live-activity/boss';
import { isPreReaderGrade } from '../utils/kindergartenMode';
import { flashcardDeckCard } from './flashcardDeck.card';
import { flashcardAsk, flashcardHarnessTargets, flashcardItems, type FlashcardBossItem, type FlashcardMiss } from './flashcardRecall';

type Deck = FlashcardDeckData & { title: string };

/** Reject a deck that cannot be asked: at least three named cards whose meanings differ. */
export function validateFlashcardDeckData(value: unknown): Deck {
  const d = value as FlashcardDeckData;
  if (!d || !Array.isArray(d.cards) || d.cards.length < 3 || d.cards.some(c => !text(c?.id) || !text(c?.term) || !text(c?.definition)))
    throw new Error('Generated flashcard deck has invalid lesson content.');
  if (new Set(d.cards.map(c => c.definition.trim().toLowerCase())).size < 3) throw new Error('A flashcard deck needs three different meanings.');
  return { ...d, title: d.title?.trim() || 'Flashcards' };
}

export const flashcardDeckItems = (data: FlashcardDeckData): FlashcardBossItem[] => flashcardItems(data.cards, isPreReaderGrade(data.gradeLevel));

export const flashcardDeckBoss = tapBoss<Deck, FlashcardBossItem, FlashcardMiss>({
  card: flashcardDeckCard,
  validate: validateFlashcardDeckData,
  items: flashcardDeckItems,
  choice: { ask: flashcardAsk, targets: item => flashcardHarnessTargets(item) },
  drive: {
    component: 'primitives/FlashcardDeck.tsx',
    instanceId: 'flashcard-deck',
    defaults: { grade: 'Kindergarten', mode: 'recall', topic: 'Farm animals' },
    mounted: '[data-flashcard-surface]',
    leakTokens: ['FLASHCARD_READ_ALOUD', 'FLASHCARD_ASK', 'DECK_COMPLETE'],
  },
});
