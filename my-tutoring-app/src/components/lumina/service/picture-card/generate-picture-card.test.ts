import { describe, expect, it } from 'vitest';
import { generatePictureCard, pictureCardFor } from './generate-picture-card';
import { validatePictureCardData } from '../../primitives/visual-primitives/core/pictureCard.boss';
import list from '../../things/views.json';

const card = (topic: string, mode?: string, text?: string) => generatePictureCard({ topic, objective: { text }, targetEvalMode: mode } as never);

describe('picture card', () => {
  it('asks first for the parts the objective names', () => {
    const c = card('Excavators and backhoes', 'find_part', 'Point to the bucket and the boom');
    expect(c.things[0].id).toBe('excavator');
    expect(c.challenges.slice(0, 2).map(x => x.answer).sort()).toEqual(['Boom', 'Bucket']);
  });
  it('offers only what the library can show, and nothing for a topic with no drawing', () => {
    expect(pictureCardFor('Being kind to a friend', ['Say one kind thing'])).toBeNull();
    expect(pictureCardFor('Bulldozers and dump trucks', [])?.modes).toContain('find_thing');
    expect(() => card('Being kind to a friend')).toThrow(/no drawing/);
  });
  it('never puts a part on the card before it is found, for every thing in the library', () => {
    for (const id of Object.keys(list)) {
      const can = pictureCardFor(id.replace(/-/g, ' '), []);
      if (!can?.thing) continue;
      for (const mode of can.modes.filter(m => m !== 'find_thing')) {
        const c = card(id.replace(/-/g, ' '), mode);
        expect(() => validatePictureCardData(c)).not.toThrow();
        for (const q of c.challenges) {
          if (mode !== 'find_part') expect(c.things[0].says, `${id}: ${q.answer}`).not.toMatch(new RegExp(`\\b${q.answer.replace(/s$/, '')}`, 'i'));
          if (mode !== 'find_part') expect(q.ask.toLowerCase().split(/[^a-z]+/), `${id}: ${q.ask}`).not.toContain(q.answer.toLowerCase());
        }
      }
    }
  });
});
