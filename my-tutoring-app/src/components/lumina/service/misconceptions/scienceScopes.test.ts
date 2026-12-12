import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { knownMisconceptions } from './registry';
import { SCIENCE_MISCONCEPTIONS } from './scienceMisconceptions';
import { SCIENCE_SCOPES } from './scopes/science';

const FIXTURES = join(process.cwd(), 'src/components/lumina/service/misconceptions/scopes/__fixtures__');

describe('science misconception scopes', () => {
  it('registers Grades 1 to 4 once each', () => {
    expect(SCIENCE_SCOPES.map(s => `${s.subject} ${s.grade}`)).toEqual(['SCIENCE 1', 'SCIENCE 2', 'SCIENCE 3', 'SCIENCE 4']);
  });

  it.each(SCIENCE_SCOPES.map(s => [s.grade, s] as const))('Grade %s subskill ids are published', (grade, scope) => {
    const fixture = JSON.parse(readFileSync(join(FIXTURES, `science-g${grade}.subskills.json`), 'utf8'));
    const published = new Set<string>(fixture.subskills.map((s: { id: string }) => s.id));
    expect(fixture.grade).toBe(grade);
    expect(Object.keys(scope.bySubskill).filter(id => !published.has(id))).toEqual([]);
  });

  it('offers one to three different science entries per listed subskill', () => {
    const science = new Set(SCIENCE_MISCONCEPTIONS.map(m => m.id));
    for (const scope of SCIENCE_SCOPES) {
      for (const [subskill, ids] of Object.entries(scope.bySubskill)) {
        const where = `G${scope.grade} ${subskill}`;
        expect(ids.length, where).toBeLessThanOrEqual(3);
        expect(new Set(ids).size, where).toBe(ids.length);
        expect(ids.filter(id => !science.has(id)), where).toEqual([]);
      }
    }
  });

  it('keeps the same subskill id in two grades apart', () => {
    const ids = (grade: string) => knownMisconceptions({ grade, subject: 'Science', subskillId: 'SCI001-01-a' }).map(m => m.id);
    expect(ids('1')).toEqual(['sound.no-movement-needed']);
    expect(ids('2')).toContain('matter.gas-is-nothing');
    expect(ids('4')).toContain('speed.farther-is-faster');
  });
});
