import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('../../geminiClient', () => ({ ai: {} }));

import { targetedOffers } from './canvasCandidates';
import { CANVAS_LIBRARY } from './library';
import { MISCONCEPTION_SCOPES } from '../../misconceptions/registry';

const ID = 'place.digit-face-value';
const pool = CANVAS_LIBRARY.map(entry => ({ entry, pilot: false }));
/** A subskill of that grade on which the registry lists the id. */
const subskillWith = (grade: string) => {
  const scope = MISCONCEPTION_SCOPES.find(s => s.subject === 'MATHEMATICS' && s.grade === grade)!;
  return Object.keys(scope.bySubskill).find(k => scope.bySubskill[k].includes(ID))!;
};

describe('targetedOffers', () => {
  it('offers the canvas built for an idea the child holds, on an objective where that idea can occur', () => {
    const offers = targetedOffers(pool, [{ id: 'o1', subskillId: subskillWith('3'), grade: '3' }], [ID, 'frac.top-bottom-swapped']);
    expect(offers.map(o => [o.entry.id, o.objectiveIds, o.targets])).toEqual([['digit-value', ['o1'], [ID]]]);
  });
  it('offers nothing when the child does not hold the idea, or the objective has no subskill', () => {
    expect(targetedOffers(pool, [{ id: 'o1', subskillId: subskillWith('3'), grade: '3' }], ['frac.top-bottom-swapped'])).toEqual([]);
    expect(targetedOffers(pool, [{ id: 'o1', grade: '3' }], [ID])).toEqual([]);
  });
  it('does not offer a canvas made for a higher grade than the objective', () => {
    expect(targetedOffers(pool, [{ id: 'o1', subskillId: subskillWith('1'), grade: '1' }], [ID])).toEqual([]);
  });
  it('every library target is a registered id', async () => {
    const { MISCONCEPTIONS } = await import('../../misconceptions/registry');
    for (const c of CANVAS_LIBRARY) for (const t of c.targets ?? []) expect(MISCONCEPTIONS.has(t), `${c.id}: ${t}`).toBe(true);
  });
});
