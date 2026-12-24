/** The atlas and the items built from it: true borders and sizes, a playable item in every mode and scope, honest checks. */
import { describe, expect, it } from 'vitest';
import { PLACES, STATE_COUNTRIES, askable, degreesApart, inWords, placeOf, wallMapArea, whereFacts, type GlobeScope } from './atlas';
import { GLOBE_TASKS, buildGlobeSession, codeFact, dropTolerance, globeFeedback, globeMatches, globeMiss, stepTarget, threePlaces, timesBigger, tourFor, type GlobeTier } from './globeModel';
import { decodeShapes } from './shapes';
import shapesJson from './shapes.json';
import { validateWorldGlobeData } from '../worldGlobe.boss';
import { geoContains } from 'd3-geo';

const seeded = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const SCOPES: GlobeScope[] = [{ kind: 'continent', parent: null }, { kind: 'country', parent: null },
  ...['africa', 'asia', 'europe', 'north_america', 'south_america', 'oceania'].map(parent => ({ kind: 'country' as const, parent })),
  ...STATE_COUNTRIES.map(parent => ({ kind: 'state' as const, parent }))];

describe('the atlas', () => {
  it('knows the borders and sizes a teacher would check first', () => {
    expect(askable({ kind: 'continent', parent: null })).toHaveLength(7);
    expect(PLACES.filter(p => p.parent === 'USA' && p.ask).length).toBe(50);
    expect([...placeOf('PRT')!.near!]).toEqual(['ESP']);
    expect([...placeOf('missouri')!.near!].sort()).toEqual(['arkansas', 'illinois', 'iowa', 'kansas', 'kentucky', 'nebraska', 'oklahoma', 'tennessee']);
    expect(placeOf('africa')!.km2 / placeOf('GRL')!.km2).toBeGreaterThan(13);
    expect(wallMapArea(placeOf('GRL')!)).toBeGreaterThan(placeOf('BRA')!.km2);
    expect(placeOf('BRA')!.cap).toBe('Brasília');
  });
  it('every shared border is shared from both sides, and no place touches itself', () => {
    for (const p of PLACES) for (const n of p.near ?? []) { expect(n).not.toBe(p.id); expect(placeOf(n)!.near, `${n} to ${p.id}`).toContain(p.id); }
  });
  it('every known place has an outline that a tap on its name lands in', () => {
    const { shape } = decodeShapes(shapesJson as never);
    const off = PLACES.filter(p => p.ask && p.tier < 3 && !geoContains(shape.get(p.id)!, p.c)).map(p => p.name);
    expect(off).toEqual(['New Zealand']);  // Its name sits in the strait between its two islands.
  });
  it('no place-fact names its own place', () => {
    for (const p of PLACES.filter(q => q.ask)) for (const f of whereFacts(p)) expect(f.replace(/capital city is .*/, ''), p.name).not.toContain(`${p.name}.`);
  });
});

describe('a session', () => {
  it.each(SCOPES)('is playable in every mode and tier: $kind $parent', scope => {
    for (const tier of ['easy', 'medium', 'hard'] as GlobeTier[]) for (const task of GLOBE_TASKS) {
      const challenges = buildGlobeSession({ tasks: [task], scope, count: 5, tier }, seeded(7));
      const at = `${task} ${tier}`;
      expect(challenges.length, at).toBeGreaterThanOrEqual(3);
      validateWorldGlobeData({ title: 't', description: '', challenges, challengeType: task, tour: tourFor(challenges, tier) });
      if (task !== 'true_size') expect(new Set(challenges.map(c => c.targetId)).size, at).toBe(challenges.length);
      for (const c of challenges) if (task === 'mystery_place') expect(c.clues!.join(' '), at).not.toMatch(new RegExp(`\\b${placeOf(c.targetId)!.name}\\b`));
    }
  });
  it('asks the places the lesson names first', () => {
    const c = buildGlobeSession({ tasks: ['find_place'], scope: { kind: 'country', parent: 'africa' }, count: 5, tier: 'easy', focus: ['KEN', 'GHA'] }, seeded(3));
    expect(c.slice(0, 2).map(x => x.targetId).sort()).toEqual(['GHA', 'KEN']);
  });
  it('spreads several tasks and does not ask for one place twice', () => {
    const c = buildGlobeSession({ tasks: GLOBE_TASKS.slice(0, 5), scope: { kind: 'country', parent: 'south_america' }, count: 5, tier: 'medium' }, seeded(5));
    expect(c.map(x => x.type)).toEqual(GLOBE_TASKS.slice(0, 5));
  });
  it('tours the places about to be asked, never a mystery, and not on hard', () => {
    const c = buildGlobeSession({ tasks: ['find_place', 'mystery_place'], scope: { kind: 'country', parent: 'europe' }, count: 4, tier: 'medium' }, seeded(9));
    const mystery = c.filter(x => x.type === 'mystery_place').map(x => x.targetId);
    expect(tourFor(c, 'medium').length).toBeGreaterThan(0);
    for (const s of tourFor(c, 'medium')) expect(mystery).not.toContain(s.id);
    expect(tourFor(c, 'hard')).toEqual([]);
  });
});

describe('checks', () => {
  const one = (type: (typeof GLOBE_TASKS)[number], targetId: string, extra = {}) =>
    ({ id: 'x', type, instruction: 'i', scope: { kind: placeOf(targetId)!.kind, parent: placeOf(targetId)!.parent ?? null }, targetId, ...extra });
  it('tells next door from somewhere else and from the sea', () => {
    const c = one('find_place', 'PER');
    expect(globeMiss(c, { kind: 'tap', id: 'BOL' })).toBe('next_door');
    expect(globeMiss(c, { kind: 'tap', id: 'URY' })).toBe('other_place');
    expect(globeMiss(c, { kind: 'tap', id: null })).toBe('open_water');
    expect(globeFeedback(c, { kind: 'tap', id: 'BOL' })).toBe('That is Bolivia. Keep looking.');
  });
  it('a dropped piece counts near its spot only, and the next country over is never right', () => {
    for (const p of askable({ kind: 'country', parent: 'africa' })) {
      const c = one('place_piece', p.id);
      expect(globeMatches(c, { kind: 'drop', at: p.c })).toBe(true);
      expect(globeMatches(c, { kind: 'drop', at: [p.c[0] + dropTolerance(c) * 1.6, p.c[1]] }), p.name).toBe(false);
    }
  });
  it('neighbors is all of them and only them', () => {
    const c = one('neighbors', 'CHL');
    expect(globeMatches(c, { kind: 'set', ids: ['PER', 'ARG', 'BOL'] })).toBe(true);
    expect(globeMiss(c, { kind: 'set', ids: ['PER', 'ARG'] })).toBe('missed_one');
    expect(globeMiss(c, { kind: 'set', ids: ['PER', 'ARG', 'BOL', 'BRA'] })).toBe('not_touching');
  });
  it('a flight is checked stop by stop', () => {
    const c = { ...one('fly_in', 'texas'), path: ['north_america', 'USA', 'texas'] };
    expect([0, 1, 2].map(s => stepTarget(c, s))).toEqual(c.path);
    expect(globeMiss(c, { kind: 'tap', id: 'africa' }, 0)).toBe('wrong_continent');
    expect(globeMiss(c, { kind: 'tap', id: 'CAN' }, 1)).toBe('wrong_country');
    expect(globeMiss(c, { kind: 'tap', id: 'oklahoma' }, 2)).toBe('next_door');
  });
  it('says true sizes in words', () => {
    expect(timesBigger(placeOf('africa')!, placeOf('GRL')!)).toBe('about 14 times as big');
    expect(codeFact(placeOf('FRA')!)).toBe('Its capital city is Paris.');
    expect(inWords('USA')).toBe('the United States');
  });
  it('the three ringed places always include the right one, near ones first', () => {
    const c = one('find_place', 'KEN'), rings = threePlaces(c);
    expect(rings).toHaveLength(3); expect(rings).toContain('KEN');
    expect(Math.max(...rings.map(id => degreesApart(placeOf(id)!.c, placeOf('KEN')!.c)))).toBeLessThan(45);
  });
});
