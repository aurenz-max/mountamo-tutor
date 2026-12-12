import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MATH_SCOPES } from './scopes/math';

const FIXTURES = 'src/components/lumina/service/misconceptions/scopes/__fixtures__';

describe.each(MATH_SCOPES.filter(s => s.grade !== '1').map(s => [s.grade, s] as const))('maths Grade %s scope', (grade, scope) => {
  const fixture = JSON.parse(readFileSync(join(process.cwd(), FIXTURES, `math-g${grade}.subskills.json`), 'utf8')) as {
    subskills: { id: string }[];
  };

  it('lists only published subskill ids', () => {
    const live = new Set(fixture.subskills.map(s => s.id));
    expect(Object.keys(scope.bySubskill).filter(id => !live.has(id))).toEqual([]);
  });

  it('offers one to three different misconceptions per subskill', () => {
    for (const [subskill, ids] of Object.entries(scope.bySubskill)) {
      expect(ids.length, subskill).toBeLessThanOrEqual(3);
      expect(new Set(ids).size, subskill).toBe(ids.length);
    }
  });
});
