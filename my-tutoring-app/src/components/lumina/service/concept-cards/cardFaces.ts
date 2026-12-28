/** The picture on the face of a pre-reader's concept card. Pure: the generator and its test read it. */
import type { ConceptCardData } from '../../types';
import { drawnThing, drawnThingNamed } from '../../things/things';

const SOMETHING = '⭐';

/**
 * The face is the lesson to a child who cannot read, so it must be the card's own thing: the library's drawing of its name
 * wins over the model's emoji (a lab run on 2026-12-28 showed a crane as "Excavator" and a tractor as "Backhoe"). A card with
 * no picture of its own, or with another card's thing as its picture, is dropped while two others remain.
 */
export function preReaderFaces(cards: ConceptCardData[], preReader: boolean): ConceptCardData[] {
  if (!preReader) return cards;
  const faced = cards.map(card => {
    const named = drawnThingNamed(card.title);
    const emoji = typeof card.cardEmoji === 'string' && !/^none$/i.test(card.cardEmoji.trim()) ? card.cardEmoji.trim() : '';
    return { card, named: Boolean(named), face: named ? `:${named.id}` : emoji };
  });
  const thingOf = (face: string) => drawnThing(face)?.id ?? face;
  const owned = new Set(faced.filter(f => f.named).map(f => thingOf(f.face)));
  const good = faced.filter(f => f.face && (f.named || !owned.has(thingOf(f.face))));
  return (good.length >= 2 ? good : faced).map(f => ({ ...f.card, cardEmoji: f.face || SOMETHING }));
}
