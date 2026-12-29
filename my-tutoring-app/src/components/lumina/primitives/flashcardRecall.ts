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

// ── The live tutor's workspace (boss: `flashcardDeck.boss.ts`) ─────────────────────────────────────────────────

/** One card is one item: answer it by tapping one of its choices. */
export interface FlashcardBossItem {
  id: string;
  card: FlashcardItem;
  /** The choices in screen order; the card itself is among them. */
  choices: FlashcardItem[];
  preReader: boolean;
}

/** The cards that can be asked: at least one other card to choose from. */
export function flashcardItems(deck: FlashcardItem[], preReader: boolean): FlashcardBossItem[] {
  if (deck.length < 2) return [];
  return deck.map(card => ({ id: card.id, card, choices: recallChoices(deck, card), preReader }));
}

/** The ask. A reader sees the word and picks its meaning; a pre-reader hears the meaning, the word taken out, and picks its picture. */
export function flashcardAsk(item: FlashcardBossItem): string {
  if (!item.preReader) return `What does ${item.card.term} mean? Tap its meaning.`;
  const clue = maskTerm(item.card.definition, item.card.term).replace(/[.!?\s]+$/, '');
  return `${clue}. Which one is it? Tap its picture.`;
}

/** The workspace target of the choice in place `index` (0-based). */
export const flashcardTarget = (index: number) => `choice-${index + 1}`;

export type FlashcardMiss = 'other_card';
export const flashcardMiss = (item: FlashcardBossItem, chosen: FlashcardItem): FlashcardMiss | undefined =>
  chosen.id === item.card.id ? undefined : 'other_card';

/** The learner's tap in words, never the key. */
export function describeFlashcard(item: FlashcardBossItem, chosen: FlashcardItem | null): string {
  if (!chosen) return 'nothing tapped yet';
  return item.preReader ? `Tapped the picture of ${chosen.term}` : `Tapped "${chosen.definition}"`;
}

/** The harness's taps: the right choice and a wrong one. */
export function flashcardHarnessTargets(item: FlashcardBossItem): { correct: string; wrong: string | null } {
  const right = item.choices.findIndex(c => c.id === item.card.id), wrong = item.choices.findIndex(c => c.id !== item.card.id);
  return { correct: flashcardTarget(right), wrong: wrong < 0 ? null : flashcardTarget(wrong) };
}

/** What is drawn and asked. Until the right tap no meaning of this card is named; then the card has turned over. */
export function flashcardScene(item: FlashcardBossItem, chosen: FlashcardItem | null): { objects: []; facts: Record<string, string> } {
  const turned = chosen?.id === item.card.id;
  return {
    objects: [],
    facts: {
      kind: item.preReader ? 'hear the meaning, tap the picture' : 'see the word, tap its meaning',
      onScreen: item.preReader
        ? `a face-down card and ${item.choices.length} pictures to choose from`
        : `a card showing the word "${item.card.term}" and ${item.choices.length} meanings to choose from`,
      ...(item.preReader ? { pictures: item.choices.map(c => c.term).join(', ') } : {}),
      constraints: 'answered by tapping one choice',
      card: turned ? `turned over: ${item.card.term} means ${item.card.definition}` : 'face down until the child taps',
      learnerWork: describeFlashcard(item, chosen),
      ...(item.preReader ? { reader: 'the learner may not read' } : {}),
    },
  };
}
