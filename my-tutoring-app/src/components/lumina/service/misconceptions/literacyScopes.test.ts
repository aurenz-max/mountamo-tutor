import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LITERACY_MISCONCEPTIONS } from './literacyMisconceptions';
import { knownMisconceptions } from './registry';
import { LITERACY_SCOPES } from './scopes/literacy';

const FIXTURES = join(process.cwd(), 'src/components/lumina/service/misconceptions/scopes/__fixtures__');
const publishedIds = (grade: string) => {
  const fixture = JSON.parse(readFileSync(join(FIXTURES, `literacy-g${grade}.subskills.json`), 'utf8'));
  return new Set<string>(fixture.subskills.map((s: { id: string }) => s.id));
};

describe('language arts misconception scopes', () => {
  it('has one scope per grade', () => {
    const grades = LITERACY_SCOPES.map(s => s.grade);
    expect(new Set(grades).size).toBe(grades.length);
    expect(LITERACY_SCOPES.every(s => s.subject === 'LANGUAGE_ARTS')).toBe(true);
  });

  it.each(LITERACY_SCOPES.map(s => [s.grade, s] as const))('Grade %s lists only published subskills, with 1-3 entries each', (grade, scope) => {
    const published = publishedIds(grade);
    expect(Object.keys(scope.bySubskill).filter(id => !published.has(id))).toEqual([]);
    for (const [subskill, ids] of Object.entries(scope.bySubskill)) {
      expect(ids.length, subskill).toBeGreaterThanOrEqual(1);
      expect(ids.length, subskill).toBeLessThanOrEqual(3);
      expect(new Set(ids).size, subskill).toBe(ids.length);
      const found = knownMisconceptions({ subject: 'LANGUAGE_ARTS', grade, subskillId: subskill }).map(m => m.id);
      expect(found, subskill).toEqual(ids);
    }
  });

  it('every language arts entry is offered somewhere in language arts', () => {
    const used = new Set(LITERACY_SCOPES.flatMap(s => Object.values(s.bySubskill).flat()));
    expect(LITERACY_MISCONCEPTIONS.filter(m => !used.has(m.id)).map(m => m.id)).toEqual([]);
  });
});
