/** Made-up children only. */
import { describe, expect, it } from 'vitest';
import { buildLearnerProfile, canPrint, childLine, gradeReads } from './profile';

const tally = (attempts: number, correct = attempts) => ({ attempts, correct });

describe('gradeReads', () => {
  it('gives each grade spelling a default, and an unknown grade the cautious one', () => {
    expect(['preschool', 'kindergarten', 'K', 'Grade K', 'toddler', ''].map(gradeReads)).toEqual(Array(6).fill('not yet'));
    expect(['1', 'Grade 1', 'first grade'].map(gradeReads)).toEqual(Array(3).fill('letters'));
    expect(['2', 'Grade 3', 'grade 5'].map(gradeReads)).toEqual(Array(3).fill('reads'));
  });
});

describe('buildLearnerProfile', () => {
  it('with nothing known, is the grade', () => {
    const p = buildLearnerProfile({ grade: 'kindergarten' });
    expect([p.reads, p.readsFrom, p.printable]).toEqual(['not yet', 'grade', []]);
  });

  it('prints only the letters the "My activity" page shows green, by the page\'s own rule', () => {
    // "Bea": a 4 of 4, t 3 of 3 (green); s 1 of 1 and m 2 of 2 (seen: too few to say); f 0 of 1.
    const letterSounds = { 'a/AE': tally(4), 't/T': tally(3), 's/S': tally(1), 'm/M': tally(2), 'f/F': tally(1, 0) };
    const p = buildLearnerProfile({ grade: 'kindergarten', letterSounds });
    expect(p.printable).toEqual(['a', 't']);
    expect(p.seen).toEqual(['f', 'm', 's']);
    expect([p.reads, p.readsFrom]).toEqual(['letters', 'letters']);
  });

  it('adds a letter\'s sounds together ("o" in hot and in dog)', () => {
    const p = buildLearnerProfile({ grade: 'K', letterSounds: { 'o/AA': tally(2), 'o/AO': tally(2) } });
    expect(p.printable).toEqual(['o']);
  });

  it('reads some words once a vowel and two consonants are secure', () => {
    const p = buildLearnerProfile({ grade: 'K', letterSounds: { 'a/AE': tally(5), 't/T': tally(4), 's/S': tally(3) } });
    expect(p.reads).toBe('some words');
  });

  it('lets curriculum mastery lift a child to letters at most, and never to print', () => {
    const p = buildLearnerProfile({ grade: 'preschool', reading: { mastered: 6, total: 8 } });
    expect([p.reads, p.readsFrom, p.printable]).toEqual(['letters', 'curriculum', []]);
  });

  it('lets counted letters outvote curriculum mastery when they disagree: the child hears it', () => {
    const many = Object.fromEntries(['a/AE', 't/T', 's/S', 'p/P'].map(id => [id, tally(4, 1)]));
    const p = buildLearnerProfile({ grade: 'K', letterSounds: many, reading: { mastered: 3, total: 8 } });
    expect([p.reads, p.readsFrom]).toEqual(['not yet', 'letters']);
  });

  it('keeps grade 2 and up as readers, and lets a grown-up\'s setting win over everything', () => {
    expect(buildLearnerProfile({ grade: 'Grade 3', letterSounds: { 'a/AE': tally(4, 0) } }).reads).toBe('reads');
    const set = buildLearnerProfile({ grade: 'K', parent: { reads: 'some words' } });
    expect([set.reads, set.readsFrom]).toEqual(['some words', 'parent']);
  });
});

describe('canPrint', () => {
  const p = buildLearnerProfile({ grade: 'K', letterSounds: { 'a/AE': tally(5), 't/T': tally(4), 's/S': tally(3) } });
  it('prints words made only of secure letters, and nothing else', () => {
    expect(canPrint(p, 'sat')).toBe(true);
    expect(canPrint(p, 'at')).toBe(true);
    expect(canPrint(p, 'The kite gets stuck in a low tree.')).toBe(false);
  });
  it('prints a single secure letter for a child who knows letters, and no word', () => {
    const l = buildLearnerProfile({ grade: 'K', letterSounds: { 'a/AE': tally(4) } });
    expect([canPrint(l, 'a'), canPrint(l, 'at')]).toEqual([true, false]);
  });
  it('the prompt line says what the child can read', () => {
    expect(childLine(p)).toMatch(/a, s, t/);
    expect(childLine(buildLearnerProfile({ grade: 'K' }))).toMatch(/cannot read yet/);
  });
});
