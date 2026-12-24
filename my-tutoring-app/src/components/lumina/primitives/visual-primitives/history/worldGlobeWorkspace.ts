/**
 * What the tutor and the observer are told about a world-globe item. The scene names what is drawn and asked, never
 * the answer: a place the learner has not yet found is not named in it (except the one the ask itself names).
 */
import type { KnownMiss } from '../../../components/live-activity/runtime/spokenMissContract';
import type { SceneOf } from '../../../components/live-activity/bossLevers';
import type { SpokenKey } from '../../../components/live-activity/spokenKey';
import { inWords, kindWord, listWords, nameOf, placeOf, scopeWords } from './globe/atlas';
import { stepScope, type GlobeChallenge, type TourStop } from './globe/globeModel';

export const globeAsk = (c: GlobeChallenge): string => c.instruction;

/** Other names a child may say for a place, each as right as the one on the map. */
const ALSO: Record<string, string[]> = {
  USA: ['United States of America', 'America', 'USA', 'the US'], GBR: ['UK', 'Britain', 'Great Britain'], NLD: ['Holland'], CZE: ['Czech Republic'],
  CIV: ["Cote d'Ivoire"], MMR: ['Burma'], SWZ: ['Swaziland'], TUR: ['Turkiye'], COD: ['Congo', 'Democratic Republic of the Congo'], CPV: ['Cabo Verde'],
  TLS: ['Timor-Leste'], ARE: ['UAE', 'Emirates'], KOR: ['Korea'], RUS: ['Russian Federation'], oceania: ['Oceania', 'Australia and Oceania'], new_york: ['New York State'],
  washington: ['Washington State'],
};

/** A place's name said out loud: its key on "What is its name?" and on "Which is really bigger?" (or tapped). */
export function globeKey(c: GlobeChallenge): SpokenKey | null {
  if (c.type !== 'name_place' && c.type !== 'true_size') return null;
  const p = placeOf(c.targetId)!;
  return { answer: p.name.replace(/^The /, ''), ...(c.pair ? { menu: c.pair.map(id => nameOf(id).replace(/^The /, '')) } : {}), alsoAccept: ALSO[p.id] ?? [],
    acceptRule: 'A young child\'s own way of saying the name counts when it is clearly this place.' };
}

export function globeSpokenMisses(c: GlobeChallenge): KnownMiss[] {
  const p = placeOf(c.targetId)!;
  if (c.type === 'true_size') {
    const other = nameOf(c.pair!.find(id => id !== c.targetId)!);
    return [{ id: 'wall_map_size', pattern: `The answer is "${p.name}". The learner names the smaller place, "${other}".`, examples: [other] }];
  }
  if (c.type !== 'name_place') return [];
  const near = (p.near ?? []).map(nameOf).slice(0, 6);
  const up = placeOf(p.parent);
  return [
    ...(near.length ? [{ id: 'names_next_door', pattern: `The answer is "${p.name}". The learner names a place that touches it: ${near.map(n => `"${n}"`).join(' or ')}.`, examples: near }] : []),
    ...(up && up.name !== p.name ? [{ id: 'names_the_bigger_place', pattern: `The answer is "${p.name}". The learner names the bigger place it is inside, "${up.name}".`, examples: [up.name] }] : []),
  ];
}

export function globeHarnessWords(c: GlobeChallenge): { correct: string; plainWrong: string } {
  const key = globeKey(c);
  if (c.type === 'true_size') return { correct: key!.answer, plainWrong: nameOf(c.pair!.find(id => id !== c.targetId)!) };
  return { correct: key?.answer ?? '', plainWrong: ['Japan', 'Kenya'].find(n => n !== key?.answer)! };
}

export interface GlobeView {
  /** The tour stop on screen, before the first ask. */
  tour?: { stop: TourStop; left: number } | null;
  /** fly_in: stops reached so far. */
  step: number;
  /** neighbors: the places chosen so far. */
  chosen: readonly string[];
  /** Names on the globe: found places and tour places already met. */
  named: readonly string[];
  checks: number;
  lastFeedback: string | null;
  /** The checked sentence shown after a right answer. */
  wonder?: string | null;
}

const WHERE: Record<GlobeChallenge['type'], string> = {
  find_place: 'The names are hidden until a place is found.',
  true_size: 'Both places are lit on the globe and can be slid over each other at their true size. A small flat wall map beside the globe shows the same two places stretched.',
  place_piece: 'The puzzle piece keeps its true size and shape as it moves over the globe.',
  name_place: 'One place is glowing gold, and its name is hidden.',
  mystery_place: 'The names are hidden until the place is found.',
  fly_in: 'The camera starts in space and flies closer after each right tap.',
  neighbors: 'The place in the middle is glowing gold. A name appears on each place the learner taps.',
};

export function globeScene(c: GlobeChallenge, v: GlobeView): SceneOf {
  const base = { globe: 'a real globe with true borders, as Earth looks from space, which the learner spins with one finger and zooms' };
  if (v.tour) {
    const p = placeOf(v.tour.stop.id)!;
    return { objects: [], facts: { ...base, stage: 'the tour, before the first ask: nothing is being asked yet',
      onTheGlobeNow: `${inWords(p.id)}, a ${kindWord(p)}, lit up with its name showing`,
      factOnScreen: v.tour.stop.fact, stopsLeft: v.tour.left,
      learnerCan: 'spin the globe, look, and press Next' } };
  }
  const scope = stepScope(c, v.step);
  return { objects: [], facts: { ...base, showing: scopeWords(scope), rule: WHERE[c.type],
    ...(c.type === 'fly_in' ? { flownIntoSoFar: v.step ? listWords(c.path!.slice(0, v.step)) : 'nothing yet, still in space', nextTap: `the ${kindWord({ kind: scope.kind, parent: scope.parent ?? undefined })}` } : {}),
    ...(c.type === 'mystery_place' && c.clues ? { cluesOnScreen: c.clues.slice(0, 2).join(' ') } : {}),
    ...(c.type === 'neighbors' ? { chosenSoFar: v.chosen.length ? listWords(v.chosen) : 'none yet' } : {}),
    namesShown: v.named.length ? listWords(v.named) : 'none',
    checksSoFar: v.checks,
    ...(v.lastFeedback ? { lastCheckShowed: v.lastFeedback } : {}),
    ...(v.wonder ? { factOnScreen: v.wonder } : {}),
    neverSay: c.type === 'name_place' ? 'Never say the name of the glowing place, or its first sound, before the learner has said it, unless a clue on screen shows the first letter.'
      : 'Never say where the answer is, which way to spin, or what it is next to, unless a clue on screen already says so. After a check, talk about what the screen says.',
  } };
}
