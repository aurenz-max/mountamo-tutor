import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ALL_MISCONCEPTIONS, MISCONCEPTIONS, MISCONCEPTION_SCOPES, gradeKey, knownMisconceptions } from './registry';

describe('misconception registry', () => {
  it('ids are unique and fit the backend field', () => {
    expect(MISCONCEPTIONS.size).toBe(ALL_MISCONCEPTIONS.length);
    for (const m of ALL_MISCONCEPTIONS) {
      expect(m.id).toMatch(/^[a-z0-9.-]{1,80}$/);
      expect(m.idea.length).toBeGreaterThan(10);
      expect(m.wrongAction.length).toBeGreaterThan(10);
    }
  });

  it('every scope entry names a registered misconception, and every misconception is used', () => {
    const used = new Set<string>();
    for (const scope of MISCONCEPTION_SCOPES) {
      for (const [subskill, ids] of Object.entries(scope.bySubskill)) {
        expect(ids.length, subskill).toBeGreaterThan(0);
        for (const id of ids) {
          expect(MISCONCEPTIONS.has(id), `${subskill} -> ${id}`).toBe(true);
          used.add(id);
        }
      }
    }
    expect(ALL_MISCONCEPTIONS.filter(m => !used.has(m.id)).map(m => m.id)).toEqual([]);
  });

  it('Grade 1 maths subskill ids exist in the audited curriculum snapshot', () => {
    const snapshot = JSON.parse(readFileSync(join(process.cwd(), 'qa/curriculum-coverage/math-g1/snapshot.json'), 'utf8'));
    const live = new Set<string>(snapshot.curriculum.flatMap((u: { skills: { subskills: { id: string }[] }[] }) =>
      u.skills.flatMap(s => s.subskills.map(ss => ss.id))));
    const g1 = MISCONCEPTION_SCOPES.find(s => s.subject === 'MATHEMATICS' && s.grade === '1')!;
    expect(Object.keys(g1.bySubskill).filter(id => !live.has(id))).toEqual([]);
  });

  it('looks up by grade and subskill, in the grade formats the app sends', () => {
    expect(gradeKey('Grade 1')).toBe('1');
    expect(gradeKey('Kindergarten')).toBe('K');
    const ids = (grade: string, subject?: string) =>
      knownMisconceptions({ grade, subject, subskillId: 'NBT001-06-a' }).map(m => m.id);
    expect(ids('1')).toEqual(['place.ten-added-to-ones']);
    expect(ids('Grade 1', 'Mathematics')).toEqual(['place.ten-added-to-ones']);
    expect(ids('1', 'LANGUAGE_ARTS')).toEqual([]);
    expect(ids('3')).toEqual([]); // the same id in another grade is another subskill
    expect(knownMisconceptions({ grade: '1' })).toEqual([]);
  });
});
