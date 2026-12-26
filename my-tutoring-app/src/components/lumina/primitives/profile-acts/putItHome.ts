/**
 * "Put it home", the act of the organism card (PRINCIPLES.md principle 1: the child acts). Before the card shows where
 * the organism lives and what it eats, the child drags it to its home from three, then to its food from three. The key
 * is the card's own `habitat` and `diet` text, matched by code against a small fixed list of homes and foods that each
 * have a library drawing. The other two choices are from the same list and match nothing in the card's text, and are
 * never a near neighbour of the answer (ocean and beach, forest and garden), so no wrong choice is also true. Nothing
 * here calls a model.
 */

export interface HomeChoice {
  id: string;
  /** Printed for readers; a pre-reader sees only the drawing. */
  label: string;
  /** Library drawing id (`things/things-night.json`). */
  drawing: string;
}

interface Kind extends HomeChoice {
  keys: RegExp;
  /** Choices too close to this one to offer beside it: a child could fairly call either right. */
  near?: string[];
}

export const HOMES: Kind[] = [
  { id: 'ocean', label: 'The ocean', drawing: 'wave', keys: /\b(ocean|oceans|sea|seas|marine|saltwater|reefs?|coral)\b/i, near: ['beach'] },
  { id: 'pond', label: 'A pond or river', drawing: 'water-lily', keys: /\b(ponds?|lakes?|rivers?|streams?|freshwater|fresh water|wetlands?|swamps?|marsh(?:es)?|bogs?)\b/i },
  { id: 'forest', label: 'A forest', drawing: 'pine-tree', keys: /\b(forests?|woods|woodlands?|jungles?|rainforests?|trees)\b/i, near: ['garden'] },
  { id: 'desert', label: 'A desert', drawing: 'desert', keys: /\b(deserts?|arid|dunes?)\b/i },
  { id: 'grassland', label: 'A grassy field', drawing: 'wheat', keys: /\b(grasslands?|savann?ahs?|meadows?|prairies?|plains|fields?|grass)\b/i, near: ['farm', 'garden'] },
  { id: 'ice', label: 'Ice and snow', drawing: 'snowflake', keys: /\b(arctic|antarctic|antarctica|polar|ice|icy|snow|snowy|tundra)\b/i, near: ['mountain'] },
  { id: 'mountain', label: 'The mountains', drawing: 'mountain', keys: /\b(mountains?|mountainous|alpine|cliffs?|highlands?)\b/i, near: ['ice'] },
  { id: 'beach', label: 'The beach', drawing: 'beach', keys: /\b(beach(?:es)?|shores?|coasts?|coastal|coastlines?|seashore)\b/i, near: ['ocean'] },
  { id: 'underground', label: 'Under the ground', drawing: 'soil', keys: /\b(soil|underground|burrows?|dirt)\b/i },
  { id: 'farm', label: 'A farm', drawing: 'tractor', keys: /\b(farms?|barns?|farmland)\b/i, near: ['grassland'] },
  { id: 'garden', label: 'A garden', drawing: 'tulip', keys: /\b(gardens?|yards?|parks?)\b/i, near: ['forest', 'grassland'] },
];

export const FOODS: Kind[] = [
  { id: 'plants', label: 'Leaves and grass', drawing: 'leaf', keys: /\b(leaf|leaves|grass(?:es)?|plants?|bark|twigs?|shoots?|bamboo|hay|vegetation|herbs?|algae|seaweed)\b/i, near: ['fruit', 'seeds'] },
  { id: 'fruit', label: 'Fruit', drawing: 'apple', keys: /\b(fruits?|berry|berries|apples?|bananas?)\b/i, near: ['plants', 'seeds', 'nectar'] },
  { id: 'nectar', label: 'Flowers', drawing: 'daisy', keys: /\b(nectar|pollen|flowers?)\b/i, near: ['fruit'] },
  { id: 'seeds', label: 'Seeds and nuts', drawing: 'acorn', keys: /\b(seeds?|nuts?|acorns?|grains?)\b/i, near: ['plants', 'fruit'] },
  { id: 'insects', label: 'Bugs', drawing: 'fly', keys: /\b(insects?|bugs?|flies|fly|ants?|beetles?|crickets?|grasshoppers?|mosquito(?:es)?|caterpillars?|spiders?)\b/i, near: ['worms'] },
  { id: 'worms', label: 'Worms', drawing: 'worm', keys: /\b(worms?|earthworms?|grubs?|larvae)\b/i, near: ['insects'] },
  { id: 'fish', label: 'Fish', drawing: 'fish', keys: /\b(fish|fishes|salmon|minnows?)\b/i, near: ['meat'] },
  { id: 'meat', label: 'Meat', drawing: 'steak', keys: /\b(meat|prey|mice|mouse|rabbits?|deer|zebras?|antelopes?|seals?|small animals|other animals|carcass(?:es)?|carrion)\b/i, near: ['fish'] },
  { id: 'sunlight', label: 'Sunlight', drawing: 'sun', keys: /\b(sunlight|sun|photosynthesis|light energy)\b/i },
];

export interface HomeQuestion {
  kind: 'home' | 'food';
  answer: HomeChoice;
  /** Three choices (the answer and two that match nothing in the card's text), in a stable shuffled order. */
  choices: HomeChoice[];
  /** The card's own words, shown once the child has answered. */
  fieldText: string;
}

/** A small stable hash, so the choices and their order do not change between renders. */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

const strip = ({ id, label, drawing }: Kind): HomeChoice => ({ id, label, drawing });

/** The kinds a text names, the earliest named first. */
export function matchKinds(text: string, kinds: Kind[]): Kind[] {
  return kinds
    .map(k => ({ k, at: text.search(k.keys) }))
    .filter(x => x.at >= 0)
    .sort((a, b) => a.at - b.at)
    .map(x => x.k);
}

/** One question from one field, or null when the field names nothing in the list (the act then skips it). */
export function questionFor(kind: 'home' | 'food', text: string | undefined, seed: string): HomeQuestion | null {
  const t = (text ?? '').trim();
  if (!t) return null;
  const list = kind === 'home' ? HOMES : FOODS;
  const matched = matchKinds(t, list);
  if (!matched.length) return null;
  const answer = matched[0];
  const banned = new Set([...matched.map(k => k.id), ...(answer.near ?? [])]);
  const others = list
    .filter(k => !banned.has(k.id) && !(k.near ?? []).includes(answer.id))
    .sort((a, b) => hash(seed + kind + a.id) - hash(seed + kind + b.id))
    .slice(0, 2);
  if (others.length < 2) return null;
  const choices = [answer, ...others].sort((a, b) => hash(seed + a.id) - hash(seed + b.id)).map(strip);
  return { kind, answer: strip(answer), choices, fieldText: t };
}

/** The card's questions: its home, then its food, each only when code can key it. */
export function homeQuestions(attributes: { habitat?: string; diet?: string }, seed: string): HomeQuestion[] {
  return [questionFor('home', attributes.habitat, seed), questionFor('food', attributes.diet, seed)]
    .filter((q): q is HomeQuestion => q !== null);
}

export interface HomeAnswer {
  kind: 'home' | 'food';
  answerId: string;
  chosenId: string;
  correct: boolean;
  /** How the child answered: dragged the organism there, or tapped the place. */
  how: 'drag' | 'tap';
}
