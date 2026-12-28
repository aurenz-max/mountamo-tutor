/**
 * The picture card's boss, on the spoken preset (`components/live-activity/boss.ts`): a lit part's name is said and the
 * tutor judges it; every other item is a tap the activity checks (no key, so `show`). The card is `pictureCard.card.ts`.
 */
import type { PictureCardChallenge, PictureCardData } from './PictureCard';
import { viewedThing } from '../../../things/views';
import { hasText as text, spokenBoss } from '../../../components/live-activity/boss';
import { pictureCardCard, type PictureCardMiss } from './pictureCard.card';
import { partObject, pictureCardKey, pictureCardSpokenMisses } from './pictureCardWorkspace';

const partsOf = (thing: string) => viewedThing(thing)?.views.parts?.labels.map(l => l.name) ?? [];

/** Reject a card the drawing library cannot show or the tap check cannot judge. */
export function validatePictureCardData(value: unknown): PictureCardData {
  const d = value as PictureCardData;
  if (!d || !text(d.title) || !Array.isArray(d.things) || !d.things.length || !Array.isArray(d.challenges) || !d.challenges.length
      || new Set(d.challenges.map(c => c?.id)).size !== d.challenges.length)
    throw new Error('Generated picture card has invalid lesson content.');
  const things = new Set(d.things.map(t => t.id));
  for (const c of d.challenges) {
    const ok = text(c.ask) && things.has(c.thing) && (c.type === 'find_thing' ? things.size >= 2 && things.has(c.answer) : partsOf(c.thing).includes(c.answer));
    if (!ok) throw new Error(`Picture card item ${c.id} cannot be shown or checked.`);
  }
  return d;
}

export const pictureCardBoss = spokenBoss<PictureCardData, PictureCardChallenge, PictureCardMiss>({
  card: pictureCardCard,
  validate: validatePictureCardData,
  items: data => data.challenges,
  speech: {
    ask: c => c.ask,
    key: pictureCardKey,
    misses: pictureCardSpokenMisses,
    say: c => ({ correct: c.answer.toLowerCase(), plainWrong: 'banana' }),
    show: (right, c) => [{ type: 'touch', target: partObject(right ? c.answer : c.others[0]) }],
    modeOf: c => c.type,
  },
  drive: {
    component: 'primitives/visual-primitives/core/PictureCard.tsx',
    instanceId: 'picture-card',
    defaults: { grade: 'Kindergarten', mode: 'find_part', topic: 'Excavators' },
    mounted: '[data-picture-card]',
  },
});
