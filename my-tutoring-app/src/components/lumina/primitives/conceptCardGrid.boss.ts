/**
 * The concept cards' boss, on the tap preset (`components/live-activity/boss.ts`): the card is
 * `conceptCardGrid.card.ts`; this file is what the preset cannot know: the content check, the items, the ask and the
 * harness's taps.
 */
import type { ConceptCardGridData } from '../types';
import { hasText as text, tapBoss } from '../components/live-activity/boss';
import { conceptCardGridCard } from './conceptCardGrid.card';
import { cardAsk, cardItems, cardHarnessTargets, openTarget, type CardItem, type CardMiss } from './conceptCardGridWorkspace';

/** Reject a grid whose clues cannot be asked: 2-4 cards with distinct titles, and a usable clue on at least two. */
export function validateConceptCardGridData(value: unknown): ConceptCardGridData {
  const d = value as ConceptCardGridData;
  if (!d || !Array.isArray(d.cards) || d.cards.length < 2 || d.cards.length > 4 || d.cards.some(c => !text(c?.title))
      || new Set(d.cards.map(c => c.title.trim().toLowerCase())).size !== d.cards.length)
    throw new Error('Generated concept cards have invalid lesson content.');
  if (cardItems(d.cards).length < 2) throw new Error('Concept cards need a clue for at least two cards.');
  return d;
}

export const conceptCardGridBoss = tapBoss<ConceptCardGridData & { title: string }, CardItem, CardMiss>({
  card: conceptCardGridCard,
  validate: v => validateConceptCardGridData(v) as ConceptCardGridData & { title: string },
  items: data => cardItems(data.cards),
  // The cards are opened first (ungraded); then each clue is one tap on a card.
  choice: { ask: cardAsk, play: (right, item, ctx) => {
    const data = ctx.data as ConceptCardGridData;
    // Open the cards not yet open (the scene names them), so a second try never turns an open card back over.
    const opened = String(ctx.demand?.opened ?? 'none yet');
    const toOpen = opened === 'every card' ? [] : data.cards.map((c, i) => ({ c, i })).filter(({ c }) => !opened.split(', ').includes(c.title));
    const { correct, wrong } = cardHarnessTargets(item, data.cards);
    const tap = right ? correct : wrong;
    if (!tap) throw new Error('concept-card-grid: no wrong card to tap');
    return [...toOpen.map(({ i }) => ({ type: 'touch' as const, target: openTarget(i) })), { type: 'touch' as const, target: tap }];
  } },
  drive: {
    component: 'primitives/ConceptCardGrid.tsx',
    instanceId: 'concept-card-grid',
    defaults: { grade: 'Kindergarten', mode: 'which_card', topic: 'Farm animals' },
    mounted: '[data-pip-object="open-1"]',
  },
});
