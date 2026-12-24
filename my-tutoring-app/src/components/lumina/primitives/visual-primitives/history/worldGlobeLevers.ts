/**
 * The in-item levers on a world-globe ask, as one lever set (`bossLevers.ts`). No real-learner evidence yet: the
 * misses are what `globeMiss` and `globeSpokenMisses` observe. Every worded clue is written by code from the map.
 */
import { leverSet } from '../../../components/live-activity/bossLevers';
import { containsPhrase } from '../../../components/live-activity/spokenKey';
import { GLOBE_MISSES } from './worldGlobe.card';
import { kindWord, nameOf, placeOf, whereFacts } from './globe/atlas';
import { stepTarget, threePlaces, type GlobeChallenge } from './globe/globeModel';

export interface GlobeLeverCtx { /** fly_in: how many stops are done. */ step: number }

export const LEVER = { where: 'where_clue', three: 'three_places', lines: 'draw_borders', onTop: 'lay_on_top', clue: 'last_clue',
  sound: 'name_start', count: 'how_many' } as const;

const NUMBER = ['no', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];

/** The first letter of the name and one true fact that does not say it. */
export function nameStart(c: GlobeChallenge): string {
  const p = placeOf(c.targetId)!;
  const fact = whereFacts(p).find(f => !containsPhrase(f, p.name));
  return `The name of this ${kindWord(p)} starts with ${p.name.replace(/^The /, '')[0]}.${fact ? ` ${fact}` : ''}`;
}
export function howMany(c: GlobeChallenge): string | null {
  const n = placeOf(c.targetId)?.near?.length ?? 0;
  return n ? `${NUMBER[n] ?? n} ${n === 1 ? 'place touches' : 'places touch'} it.` : null;
}

export const GLOBE_LEVERS = leverSet<GlobeChallenge, GlobeLeverCtx>({
  modeOf: c => c.type,
  missesOf: mode => GLOBE_MISSES[mode as keyof typeof GLOBE_MISSES] ?? [],
  answersOf: (c, { step }) => [nameOf(stepTarget(c, step))],
  specs: [
    {
      id: LEVER.where, type: 'clue', modes: ['find_place', 'place_piece'],
      answers: ['open_water', 'other_place', 'far_spot'],
      when: 'the learner is looking in the wrong part of the globe',
      does: 'a true clue about which part of the map it is in appears under the ask',
      content: c => whereFacts(placeOf(c.targetId)!).slice(0, 1).join('') || null,
      fact: (clue: string) => `The clue on screen says: ${clue}`,
    },
    {
      id: LEVER.three, type: 'marks', modes: ['find_place', 'place_piece', 'mystery_place', 'fly_in'],
      answers: ['next_door', 'other_place', 'near_spot', 'far_spot', 'open_water', 'wrong_continent', 'wrong_country'],
      when: 'the learner has the right area but not the place, or has tried more than once',
      does: 'three places glow with rings; the one asked for is among them',
      content: (c, { step }) => (threePlaces(c, step).length === 3 ? true : null),
      fact: 'Three places have rings. One of them is the one asked for: compare their shapes and where they are.',
    },
    {
      id: LEVER.lines, type: 'layout', modes: ['place_piece'],
      answers: ['near_spot'],
      when: 'the learner is close but cannot see the gap the piece fits',
      does: 'every border is drawn on the globe, so the learner can match the shape of the piece',
      content: c => (c.lines === 'coast' ? true : null),
      fact: 'Every border is drawn now, so the shape of the piece can be matched.',
    },
    {
      id: LEVER.onTop, type: 'marks', modes: ['true_size'],
      answers: 'all',
      when: 'the learner goes by the flat wall map, or has not compared the two places yet',
      does: 'the first place slides over the second one on the globe, at its true size',
      fact: 'The first place now lies on top of the second one on the globe. Look at what sticks out.',
    },
    {
      id: LEVER.clue, type: 'clue', modes: ['mystery_place'],
      answers: ['next_door', 'other_place', 'open_water'],
      when: 'the first two clues were not enough',
      does: 'the last and easiest clue appears',
      content: c => c.clues?.[2] ?? null,
      fact: (clue: string) => `The last clue is on screen: ${clue}`,
    },
    {
      id: LEVER.sound, type: 'clue', modes: ['name_place'],
      answers: 'all',
      when: 'the learner knows the place but cannot get its name out, or names a place beside it',
      does: 'the first letter of the name and one true fact about the place appear',
      content: nameStart,
      fact: (clue: string) => `The clue on screen says: ${clue}`,
    },
    {
      id: LEVER.count, type: 'clue', modes: ['neighbors'],
      answers: 'all',
      when: 'the learner stops too soon, or chooses a place that only looks close',
      does: 'the number of places that touch it appears',
      content: howMany,
      fact: (clue: string) => `The clue on screen says: ${clue}`,
    },
  ],
});
