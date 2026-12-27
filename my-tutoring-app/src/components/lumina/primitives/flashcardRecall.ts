/**
 * The flashcard deck's act (PRINCIPLES.md principle 1: the child acts). The child answers each card before it
 * turns over, choosing from the deck's own cards, so code builds every choice and every key from the cards the
 * generator already wrote. Nothing here calls a model.
 *
 * Readers see the word and choose its meaning. Pre-readers hear the meaning, with the word itself taken out, and
 * choose its picture.
 */
import type { FlashcardItem } from '../types';

/** A small stable hash, so a card's choices and their order do not change between renders. */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * The cards offered as answers for `card`: the card itself and up to `count - 1` others from the deck, cards of the
 * same category first (closer meanings make a real choice), in an order that is stable for the card and never
 * puts the answer in the same place every time. Cards whose answer text repeats the card's own are left out, so
 * two choices never read the same.
 */
export function recallChoices(deck: FlashcardItem[], card: FlashcardItem, count = 3): FlashcardItem[] {
  const seen = new Set([card.definition.trim().toLowerCase(), card.term.trim().toLowerCase()]);
  const others = deck
    .filter(c => c.id !== card.id)
    .filter(c => {
      const keyDef = c.definition.trim().toLowerCase();
      const keyTerm = c.term.trim().toLowerCase();
      if (seen.has(keyDef) || seen.has(keyTerm)) return false;
      seen.add(keyDef);
      seen.add(keyTerm);
      return true;
    })
    .sort((a, b) => {
      const sameA = a.category === card.category ? 0 : 1;
      const sameB = b.category === card.category ? 0 : 1;
      return sameA - sameB || hash(card.id + a.id) - hash(card.id + b.id);
    })
    .slice(0, Math.max(0, count - 1));
  return [card, ...others].sort((a, b) => hash(card.term + a.id) - hash(card.term + b.id));
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * The meaning with the word itself taken out, for a pre-reader who hears the meaning and picks the picture: "A cow
 * says moo." becomes "It says moo." The word and its plural are replaced, with a leading "a", "an" or "the".
 */
export function maskTerm(definition: string, term: string): string {
  const word = term.trim();
  if (!word) return definition;
  const re = new RegExp(`\\b(?:(?:a|an|the)\\s+)?${escapeRe(word)}(?:e?s)?\\b`, 'gi');
  return definition
    .replace(re, (m, offset: number) => (offset === 0 || /[.!?]\s*$/.test(definition.slice(0, offset)) ? 'It' : 'it'))
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/** What one card's answers were: the first is what counts, a missed card comes back once at the end. */
export interface CardAnswer {
  cardId: string;
  term: string;
  chosenId: string;
  correct: boolean;
  attempt: number;
}
