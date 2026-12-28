/**
 * The concept cards on the shared tutor/JEV teaching workspace. One mode, `which_card`: the child opens each card
 * (ungraded: the tutor teaches from it), then each item is one clue from a card's own content with its name taken out
 * (`conceptCardRound.ts`), answered by tapping the card it belongs to. How it is wired to the tutor is its boss
 * (`conceptCardGrid.boss.ts`). Pure: the key is checked by code and never reaches the tutor.
 */
import type { WorkspaceScene } from '../components/live-activity/runtime/useTeachingWorkspace';
import type { ConceptCardData } from '../types';
import { whichCardRound, type CardClue } from './conceptCardRound';

export type CardItem = CardClue & { id: string };

/** One item per card that has a usable clue, in card order. */
export const cardItems = (cards: ConceptCardData[]): CardItem[] =>
  whichCardRound(cards).map(c => ({ ...c, id: `clue-${c.cardIndex + 1}` }));

/** The ask: the clue with the card's name taken out. */
export const cardAsk = (item: CardItem) => `Which card is this about? "${item.clue}" Tap that card.`;

export const cardMatches = (item: CardItem, chosen: number) => item.cardIndex === chosen;

export function describeCardTap(cards: ConceptCardData[], chosen: number | null): string {
  return chosen === null ? 'No card tapped yet' : `Tapped the ${cards[chosen]?.title ?? 'card'} card`;
}

/** What a wrong tap shows: `other_card`, any card but the clue's. */
export type CardMiss = 'other_card';
export const cardMiss = (item: CardItem, chosen: number): CardMiss | undefined => (cardMatches(item, chosen) ? undefined : 'other_card');

/** The tap targets on screen (`data-pip-object`): a card to answer with, and a card still to open. */
export const cardTarget = (index: number) => `card-${index + 1}`;
export const openTarget = (index: number) => `open-${index + 1}`;

export function cardHarnessTargets(item: CardItem, cards: ConceptCardData[]): { correct: string; wrong: string | null } {
  const wrong = cards.findIndex((_, i) => i !== item.cardIndex);
  return { correct: cardTarget(item.cardIndex), wrong: wrong >= 0 ? cardTarget(wrong) : null };
}

/** What is drawn and asked: the cards and what each says, which are open, and the child's tap. No item's card. */
export function workspaceScene(cards: ConceptCardData[], opened: ReadonlySet<number>, chosen: number | null, preReader: boolean): WorkspaceScene {
  const allOpen = cards.length > 0 && opened.size >= cards.length;
  return {
    objects: [],
    facts: {
      kind: 'which card',
      cards: cards.map(c => `${c.title}: ${c.definition}`).join(' | '),
      opened: allOpen ? 'every card' : cards.filter((_, i) => opened.has(i)).map(c => c.title).join(', ') || 'none yet',
      constraints: allOpen ? 'answered by tapping one of the cards' : 'the child opens every card first; the clue is answered after that',
      learnerWork: describeCardTap(cards, chosen),
      ...(preReader ? { reader: 'the learner may not read' } : {}),
    },
    // The clue is answered only once every card has been opened.
    ...(allOpen ? {} : { readyForResponse: false }),
  };
}
