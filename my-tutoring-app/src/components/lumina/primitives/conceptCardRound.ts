/**
 * The concept cards' act (PRINCIPLES.md principle 1: the child acts). After the child has opened every card, a
 * "which card?" round shows a clue from each card's own content with the card's name taken out, and the child taps
 * the card it belongs to. Code builds every clue, choice and key from what the generator already wrote; nothing here
 * calls a model.
 */
import type { ConceptCardData, FlashcardItem } from '../types';
import { maskTerm, recallChoices } from './flashcardRecall';

export type ClueSource = 'definition' | 'curiosity' | 'component';

export interface CardClue {
  cardIndex: number;
  title: string;
  /** What the child is shown (or hears): the clue with the card's name taken out. */
  clue: string;
  /** The same clue as the card says it, read back after the tap. */
  full: string;
  source: ClueSource;
}

const mentions = (text: string, name: string) => {
  const word = name.trim().toLowerCase();
  return word.length > 0 && text.toLowerCase().includes(word);
};

/**
 * The clue for one card: its definition first (what the card is there to teach), then its curiosity note, then one of
 * its components. A clue that still says the card's name after masking, or is under three words, is never used; a
 * clue that names another card is used only when nothing else is left.
 */
export function cardClue(cards: ConceptCardData[], index: number): CardClue | null {
  const card = cards[index];
  if (!card?.title?.trim()) return null;
  const candidates: Array<{ text: string; source: ClueSource }> = [
    { text: card.definition, source: 'definition' },
    { text: card.curiosityNote, source: 'curiosity' },
    ...(card.conceptElements ?? []).map(el => ({ text: el.detail ? `${el.label}: ${el.detail}` : '', source: 'component' as const })),
  ];
  const others = cards.filter((_, i) => i !== index).map(c => c.title ?? '');
  const usable = candidates
    .filter(c => c.text && c.text.trim())
    .map(c => ({ ...c, clue: maskTerm(c.text.trim(), card.title) }))
    .filter(c => !mentions(c.clue, card.title) && c.clue.split(/\s+/).length >= 3);
  const best = usable.find(c => !others.some(o => mentions(c.clue, o))) ?? usable[0];
  return best ? { cardIndex: index, title: card.title, clue: best.clue, full: best.text.trim(), source: best.source } : null;
}

/** Every card that has a usable clue, in card order. A round needs at least two cards to choose between. */
export function whichCardRound(cards: ConceptCardData[]): CardClue[] {
  if (cards.length < 2) return [];
  return cards.map((_, i) => cardClue(cards, i)).filter((c): c is CardClue => c !== null);
}

/**
 * The cards offered for one clue, by index: every card of the grid (at most four), in an order that is stable for
 * the clue and does not follow the grid, so the answer is not always in the same place. Built with the flashcard
 * deck's `recallChoices`, which also drops a card whose title repeats another's.
 */
export function cardChoices(cards: ConceptCardData[], clue: CardClue): number[] {
  const deck: FlashcardItem[] = cards.map((c, i) => ({ id: String(i), term: c.title ?? '', definition: c.title ?? '', category: '' }));
  return recallChoices(deck, deck[clue.cardIndex], Math.min(4, cards.length)).map(c => Number(c.id));
}

/** One tap in the round. */
export interface CardRoundAnswer {
  cardIndex: number;
  title: string;
  chosenIndex: number;
  correct: boolean;
  clueFrom: ClueSource;
}
