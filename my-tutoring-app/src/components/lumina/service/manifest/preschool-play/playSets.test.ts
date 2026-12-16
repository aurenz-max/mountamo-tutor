import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { pickSet } from '../../core/agent-canvas/canvasLesson';
import { canvasDifficulty } from '../../agent-kit/canvas/canvasPractice';
import { PLAY_DAYS } from './playDays';
import { howItWent, planPlayDay, reviewFor, setFor, type PlayResults } from './playSets';

const r = (on: string, of: number, solved: number, firstTry: number, set?: 'easy' | 'normal' | 'stretch') => ({ on, of, solved, firstTry, ...(set ? { set } : {}) });
const hippoDay = PLAY_DAYS.find(d => d.canvases[1] === 'feed-the-hippo')!;
const roundDay = PLAY_DAYS.find(d => d.canvases[1] === 'bone-for-each-dog')!;

describe('how a canvas went', () => {
  it('reads all first-time as easy, half or less (or one unfinished) as hard', () => {
    expect(howItWent(r('2026-12-15', 4, 4, 4))).toBe('easy');
    expect(howItWent(r('2026-12-15', 4, 4, 3))).toBe('fine');
    expect(howItWent(r('2026-12-15', 4, 4, 2))).toBe('hard');
    expect(howItWent(r('2026-12-15', 4, 3, 3))).toBe('hard');
  });
});

describe('the run a canvas is played on', () => {
  it('moves its own run down after a hard time and up after a clean one', () => {
    expect(setFor('feed-the-hippo', {})).toBe('normal');
    expect(setFor('feed-the-hippo', { 'feed-the-hippo': r('2026-12-15', 4, 4, 1, 'normal') })).toBe('easy');
    expect(setFor('feed-the-hippo', { 'feed-the-hippo': r('2026-12-15', 4, 4, 4, 'normal') })).toBe('stretch');
    expect(setFor('feed-the-hippo', { 'feed-the-hippo': r('2026-12-15', 4, 4, 4, 'stretch') })).toBe('stretch');
    expect(setFor('feed-the-hippo', { 'feed-the-hippo': r('2026-12-15', 4, 4, 1, 'easy') })).toBe('easy');
  });

  it('starts a new canvas on the easy run when the step below it was hard, and never on stretch', () => {
    expect(setFor('feed-the-hippo', { 'how-many-bugs': r('2026-12-15', 4, 4, 1) })).toBe('easy');
    expect(setFor('feed-the-hippo', { 'how-many-bugs': r('2026-12-15', 4, 4, 4) })).toBe('normal');
  });
});

describe('a review after a hard day', () => {
  it('brings the step below back as the warm-up, on its easy run, for a few days', () => {
    const results: PlayResults = { 'how-many-bugs': r('2026-12-14', 4, 4, 4), 'feed-the-hippo': r('2026-12-15', 4, 3, 1, 'normal') };
    const plan = planPlayDay(roundDay, results, '2026-12-16');
    expect(plan.review).toBe('how-many-bugs');
    expect(plan.canvases).toEqual(['how-many-bugs', ...roundDay.canvases.slice(1)]);
    expect(plan.sets['how-many-bugs']).toBe('easy');
    expect(reviewFor(roundDay, results, '2026-12-25')).toBeUndefined();
    // Played the same day, a review waits for tomorrow.
    expect(reviewFor(roundDay, results, '2026-12-15')).toBeUndefined();
  });

  it('brings nothing back after a fine day, or for a canvas the child has not met', () => {
    expect(planPlayDay(roundDay, { 'feed-the-hippo': r('2026-12-15', 4, 4, 3) }, '2026-12-16').review).toBeUndefined();
    expect(planPlayDay(roundDay, { 'feed-the-hippo': r('2026-12-15', 4, 3, 1) }, '2026-12-16').review).toBeUndefined();
  });

  it('keeps a warm-up that brings in a new hand skill', () => {
    const intro = PLAY_DAYS.find(d => d.canvases[0] === 'puddle-jump')!;
    expect(reviewFor(intro, { 'how-many-bugs': r('2026-12-14', 4, 4, 4), 'feed-the-hippo': r('2026-12-15', 4, 3, 1) }, '2026-12-16')).toBeUndefined();
  });

  it('is the day as written with no results', () => {
    expect(planPlayDay(hippoDay, {}, '2026-12-16')).toEqual({ canvases: [...hippoDay.canvases], sets: Object.fromEntries(hippoDay.canvases.map(id => [id, 'normal'])) });
  });
});

describe('canvases with runs', () => {
  const RUN_CANVASES = ['count-the-chicks', 'how-many-bugs', 'feed-the-hippo', 'digger-scoops'];
  it('run easiest first, so easy, normal and stretch climb', () => {
    for (const id of RUN_CANVASES) {
      const spec = JSON.parse(readFileSync(`qa/canvas/specs/${id}/spec.json`, 'utf8')) as { problems: Array<{ demand: unknown; proof: never[] }> };
      const problems = spec.problems.map(p => ({ ...p, difficulty: canvasDifficulty(p) }));
      expect(problems.length, id).toBe(8);
      problems.forEach((p, i) => { if (i) expect(p.difficulty!.score, `${id} problem ${i + 1}`).toBeGreaterThanOrEqual(problems[i - 1].difficulty!.score); });
      const mean = (set: 'easy' | 'normal' | 'stretch') => pickSet(problems, 4, set).reduce((s, p) => s + p.difficulty!.score, 0) / 4;
      expect(mean('easy'), id).toBeLessThan(mean('normal'));
      expect(mean('normal'), id).toBeLessThan(mean('stretch'));
    }
  });
});
