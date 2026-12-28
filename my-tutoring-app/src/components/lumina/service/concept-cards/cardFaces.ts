/** The picture on the face of a concept card. Pure: the generator and its test read it. */
import type { ConceptCardData } from '../../types';
import { partMeant, partName } from '../../things/partPictures';
import { drawnThing, drawnThingNamed } from '../../things/things';

const SOMETHING = '⭐';

/**
 * Our picture for each card, or null. In a lesson about a thing we have drawn (`things`), a card about one of its parts shows
 * that part cut from the drawing (Chris, 12-28: the excavator's cards showed a person's arm and a wagon wheel). Any
 * other card shows the drawing of its whole name. Two cards never show the same part.
 */
function ownPictures(cards: readonly ConceptCardData[], things: readonly string[]): (string | null)[] {
  const meant = cards.map(c => partMeant(c.title ?? '', things)), whole = cards.map(c => drawnThingNamed(c.title)), used = new Set<string>();
  const take = (name: string) => (used.has(name) ? null : (used.add(name), name));
  const sure = meant.map((m, i) => (m?.sure && !things.includes(whole[i]?.id ?? '') ? take(partName(m.thing, m.part)) : null));
  return cards.map((_, i) => sure[i] ?? (whole[i] ? `:${whole[i]!.id}` : null) ?? (meant[i] ? take(partName(meant[i]!.thing, meant[i]!.part)) : null));
}

/** Cards for a child who reads keep the picture they ask for, except a card about a part we have drawn: it shows that part. */
export const readerFaces = (cards: ConceptCardData[], things: readonly string[]): ConceptCardData[] => {
  const own = ownPictures(cards, things);
  return cards.map((c, i) => (own[i]?.includes('/') ? { ...c, cardEmoji: own[i]! } : c));
};

/**
 * The face is the lesson to a child who cannot read, so it must be the card's own thing: our picture of it wins over the
 * model's emoji (a lab run on 2026-12-28 showed a crane as "Excavator" and a tractor as "Backhoe"). A card with
 * no picture of its own, or with another card's thing as its picture, is dropped while two others remain.
 */
export function preReaderFaces(cards: ConceptCardData[], preReader: boolean, things: readonly string[] = []): ConceptCardData[] {
  if (!preReader) return cards;
  const own = ownPictures(cards, things);
  const faced = cards.map((card, i) => {
    const emoji = typeof card.cardEmoji === 'string' && !/^none$/i.test(card.cardEmoji.trim()) ? card.cardEmoji.trim() : '';
    return { card, named: Boolean(own[i]), face: own[i] ?? emoji };
  });
  const thingOf = (face: string) => drawnThing(face)?.id ?? face;
  const owned = new Set(faced.filter(f => f.named).map(f => thingOf(f.face)));
  const good = faced.filter(f => f.face && (f.named || !owned.has(thingOf(f.face))));
  return (good.length >= 2 ? good : faced).map(f => ({ ...f.card, cardEmoji: f.face || SOMETHING }));
}
