import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import index from '../../../../../backend/assets/pictures-drawn/index.json';
import day from './things.json';
import night from './things-night.json';
import { drawnIssues, drawnSet, drawnThing, namesColour } from './things';
import { storyPlaceFor } from '../ui/LuminaPlace';

describe('the drawn things', () => {
  it('hold a light copy of every library drawing, made from the drawing as it is now', () => {
    const rows = night as Record<string, { file: string; from: string }>, dayRows = day as typeof rows;
    for (const p of index.pictures) {
      const row = rows[p.id.replace(/-drawing$/, '')];
      expect(row, `${p.id} has no light copy: run node scripts/drawing-things.mjs`).toBeDefined();
      expect(row.from.split('.')[0], `${p.id} changed: run node scripts/drawing-things.mjs`).toBe(p.forms.drawing.file.replace(/\.\w+$/, ''));
      for (const r of [row, dayRows[p.id.replace(/-drawing$/, '')]]) expect(existsSync(join(process.cwd(), 'public/things', r.file)), r.file).toBe(true);
    }
    expect(Object.keys(rows)).toHaveLength(index.pictures.length);
  });

  it('are found by emoji, with or without the picture mark', () => {
    expect(drawnThing('🍎')?.id).toBe('apple');
    expect(drawnThing('✈️')?.id).toBe('jet');
    expect(drawnThing('🍓')?.id).toBe('strawberry');
    expect(drawnThing('⚽')?.id).toBe('soccer-ball');
  });

  it('are found by name, for a thing no emoji shows', () => {
    expect(drawnThing(':dump-truck')?.id).toBe('dump-truck');
    expect(drawnThing(':coin')?.id).toBe('coin');
    expect(drawnThing(':nothing')).toBeNull();
    expect(drawnThing(':constructor')).toBeNull();
    expect(drawnIssues([':dump-truck', '🍎'])).toEqual([]);
  });

  it('never stand for one when they show several, or for another thing', () => {
    expect(drawnThing('🎲')).toBeNull();
    for (const [e, id] of [['🍊', 'one-orange'], ['🪙', 'gold-coin'], ['🥜', 'one-peanut'], ['💡', 'light-bulb'], ['🧹', 'broom'], ['☁️', 'cloud'], ['🍂', 'fall-leaves']]) expect(drawnThing(e)?.id, e).toBe(id);
  });

  it('are shown all or none, and never the same one twice', () => {
    expect(drawnSet(['🍎', '🍌'])?.size).toBe(2);
    expect(drawnSet(['🍎', '🦠'])).toBeNull();
    expect(drawnSet([])).toBeNull();
    expect(drawnSet(['🐶', '🐕'])).toBeNull();
    expect(drawnIssues(['🐶', '🐕'])[0]).toMatch(/same drawing/);
  });

  it('stay out of an activity about colour', () => {
    expect(namesColour(['color', 'red'])).toBe(true);
    expect(namesColour(['kind', 'animal', undefined, 'bored'])).toBe(false);
  });
});

describe('a story\'s place', () => {
  it('is painted for a scene picture it knows, and null for any other, so no story gets a default place', () => {
    expect(storyPlaceFor('🏖️')).toBe('beach');
    expect(storyPlaceFor('🚜')).toBe('farm');
    expect(storyPlaceFor('🎪')).toBeNull();
  });
});
