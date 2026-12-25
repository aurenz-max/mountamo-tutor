/**
 * Changes that play once and stay at their end: a seed grows into a flower, an egg hatches, ice melts.
 * `scripts/drawing-changes.mjs` makes the files and the list from `qa/drawings/changes/`.
 *
 * A change gives away the order of its steps. So it is shown while a lesson explains it, or once the child has put the steps
 * in order, and never beside a question about them.
 */
import list from './changes.json';

export type ChangeId = keyof typeof list;
export interface Change { id: ChangeId; /** The moving file. */ file: string; /** Its last moment. */ still: string; ratio: number; seconds: number; says: string; /** What is happening, from this share of the time on. */ steps: readonly (readonly [number, string])[] }

export const changeOf = (id: string | undefined): Change | null =>
  (id && Object.hasOwn(list, id) ? { id: id as ChangeId, ...(list[id as ChangeId] as unknown as Omit<Change, 'id'>) } : null);

/** What each change is about (`of`), and the words that mean something else. `known` topics are about the change by themselves. */
const ABOUT: Record<ChangeId, { known: RegExp; of: RegExp; not?: RegExp }> = {
  butterfly: { known: /\bchrysalis|\bcaterpillars?\b.*\bbutterfl|\bbutterfl.*\bcaterpillars?\b/, of: /\bbutterfl(y|ies)\b|\bcaterpillars?\b|\bmonarchs?\b/, not: /\b(moths?|silkworms?|stroke|kites?|nets?|very hungry)\b/ },
  chick: { known: /\begg to (a )?chick(en)?\b|\bchicks? hatch|\bhatching (chicks?|eggs?)\b/, of: /\bchicks?\b|\bchickens?\b|\bhens?\b/, not: /\b(nuggets?|soup|pox|coop|ducks?|turtles?|frogs?|snakes?|dinosaurs?|sea)\b/ },
  'ice-cube': { known: /\b(ice|icicles?|ice cubes?)\b.*\bmelt|\bmelt.*\b(ice|icicles?|ice cubes?)\b/, of: /(?!)/, not: /\b(ice cream|glaciers?|sea ice|ice caps?|polar|climate|salt|rocks?|chocolate|butter|metals?|wax)\b/ },
  moon: { known: /\b(phases? of (the|our) moon|(moon|lunar) (phases?|shapes?|cycles?)|moon s (phases?|shapes?)|shapes? of the moon|moon change)/, of: /(?!)/, not: /\b(eclipses?|landings?|tides?|jupiter|mars|saturn)\b/ },
  sunflower: { known: /\bseeds? (to|into|become|becomes|turns? into) (an? )?(plants?|flowers?|sunflowers?)\b|\b(seeds?|plants?|flowers?|sunflowers?) (grows?|sprouts?|growing|sprouting)\b|\bgermination\b/, of: /\bseeds?\b|\bplants?\b|\bflowers?\b|\bsunflowers?\b/, not: /\b(trees?|beans?|peas?|corn|pumpkins?|apples?|oaks?|acorns?|rice|wheat|grass|ferns?|moss|mushrooms?|cactus|cacti|potato(es)?|tomato(es)?|dandelions?|power|factory|cells?|photosynthesis|pollination|eaters?|animals?)\b/ },
};
const CHANGES = /\b(life ?cycles?|grow(s|ing|th)?|becom(e|es|ing)|turn(s|ing)? into|metamorphosis|hatch(es|ing)?|life stages?|stages of)\b/;

/** The change a topic is about, when it names exactly one that we have. */
export function changeIn(topic: string): ChangeId | undefined {
  const said = topic.toLowerCase().replace(/[^a-z]+/g, ' ').trim();
  const found = (Object.keys(ABOUT) as ChangeId[]).filter(id => { const { known, of, not } = ABOUT[id]; return !not?.test(said) && (known.test(said) || (of.test(said) && CHANGES.test(said))); });
  return found.length === 1 ? found[0] : undefined;
}
