import { describe, it, expect } from 'vitest';
import { drawnThing } from '../../things/things';
import { FOODS, HOMES, homeQuestions, matchKinds, questionFor } from './putItHomeModel';

describe('putItHome: keyed by the card\'s own habitat and diet', () => {
  it('every home and food has a library drawing, and no two share one', () => {
    const all = [...HOMES, ...FOODS];
    for (const k of all) expect(drawnThing(`:${k.drawing}`), k.drawing).not.toBeNull();
    expect(new Set(HOMES.map(k => k.drawing)).size).toBe(HOMES.length);
    expect(new Set(FOODS.map(k => k.drawing)).size).toBe(FOODS.length);
  });

  it('keys the earliest home the text names', () => {
    expect(questionFor('home', 'Ponds, lakes and wet forests', 'Frog')!.answer.id).toBe('pond');
    expect(questionFor('home', 'Warm ocean waters near coastlines', 'Dolphin')!.answer.id).toBe('ocean');
    expect(questionFor('home', 'Arctic sea ice', 'Polar Bear')!.answer.id).toBe('ice');
    expect(questionFor('food', 'Insects, worms and spiders', 'Frog')!.answer.id).toBe('insects');
    expect(questionFor('food', 'Photosynthesis (produces food from sunlight, water, and CO2)', 'Sequoia')!.answer.id).toBe('sunlight');
  });

  it('the two other choices match nothing in the text and are never a near neighbour of the answer', () => {
    for (const [kind, text] of [
      ['home', 'Ponds, lakes and wet forests'], ['home', 'Warm ocean waters near coastlines'],
      ['home', 'Savannas, grasslands and forests of Africa'], ['food', 'Grass, leaves, bark and fruit'],
      ['food', 'Insects, worms and spiders'], ['food', 'Fish and seals'],
    ] as const) {
      const q = questionFor(kind, text, text)!;
      expect(q.choices).toHaveLength(3);
      expect(q.choices.map(c => c.id)).toContain(q.answer.id);
      const named = new Set(matchKinds(text, kind === 'home' ? HOMES : FOODS).map(k => k.id));
      const list = kind === 'home' ? HOMES : FOODS;
      const near = list.find(k => k.id === q.answer.id)!.near ?? [];
      for (const c of q.choices.filter(c => c.id !== q.answer.id)) {
        expect(named.has(c.id), `${c.id} for ${text}`).toBe(false);
        expect(near).not.toContain(c.id);
      }
    }
  });

  it('skips a field it cannot key, and is stable between renders', () => {
    expect(questionFor('food', 'tiny shrimp called krill', 'Whale')).toBeNull();
    expect(homeQuestions({ habitat: 'the open ocean', diet: 'tiny shrimp called krill' }, 'Whale').map(q => q.kind)).toEqual(['home']);
    expect(homeQuestions({}, 'x')).toEqual([]);
    const a = homeQuestions({ habitat: 'Ponds', diet: 'Flies' }, 'Frog');
    expect(homeQuestions({ habitat: 'Ponds', diet: 'Flies' }, 'Frog')).toEqual(a);
  });
});
