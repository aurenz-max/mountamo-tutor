import { describe, expect, it } from 'vitest';
import { sceneById, sceneForTopic, TEN_FRAME_SCENES } from './mathScenes';
import { drawnThing } from '../../things/things';
import { askFor, itemsFromChallenges } from '../../primitives/visual-primitives/math/tenFrameDomain';
import { stampPipTries } from './generate-ten-frame';
import type { TenFrameChallenge } from '../../primitives/visual-primitives/math/TenFrame';

describe('math scenes (USER 2026-12-27: elevate the old number tools)', () => {
  it('every ten-frame scene has a Lumina drawing, so the frame keeps one look', () => {
    for (const s of TEN_FRAME_SCENES) expect(drawnThing(s.emoji), s.id).not.toBeNull();
  });

  it('a topic that names a scene gets it, and any topic gets the same scene every time', () => {
    expect(sceneForTopic(TEN_FRAME_SCENES, 'Counting on the farm').id).toBe('eggs');
    expect(sceneForTopic(TEN_FRAME_SCENES, 'Numbers to 10').id).toBe(sceneForTopic(TEN_FRAME_SCENES, 'Numbers to 10').id);
    expect(sceneById(TEN_FRAME_SCENES, 'nope')).toBeUndefined();
  });

  const ch = (id: string, type: TenFrameChallenge['type'], targetCount: number, extra: Partial<TenFrameChallenge> = {}) =>
    ({ id, type, targetCount, instruction: '', hint: '', narration: '', ...extra }) as TenFrameChallenge;

  it('the ask says the thing and its place on one-colour kinds, and keeps red and yellow on the rest', () => {
    const eggs = sceneById(TEN_FRAME_SCENES, 'eggs');
    const items = itemsFromChallenges([ch('a', 'build', 7), ch('b', 'subitize', 4), ch('c', 'split', 5), ch('d', 'build', 6, { pipStart: 4 })],
      { capacity: 10, band: 'K', scene: eggs });
    expect(items.map(askFor)).toEqual([
      'Put seven eggs in the egg box. Your turn.',
      'Eyes ready — watch the egg box! Your turn. How many eggs did you see?',
      'Here are five counters. Your turn — turn some yellow to make two groups.',
      "Pip tried to put six eggs in the egg box. Your turn — check Pip's eggs and fix it so there are six.",
    ]);
    expect(items[3]).toMatchObject({ shown: 4, answer: 6, pipStart: 4 });
  });

  it("Pip's try never equals the target, and the first two builds stay the child's own", () => {
    const set = [1, 4, 10, 6, 1, 9, 10].map((n, i) => ch(`b${i}`, 'build', n));
    stampPipTries(set, 10);
    expect(set.slice(0, 2).every(c => c.pipStart == null)).toBe(true);
    const tries = set.filter(c => c.pipStart != null);
    expect(tries.length).toBe(3);
    for (const c of tries) {
      expect(c.pipStart).not.toBe(c.targetCount);
      expect(c.pipStart!).toBeGreaterThanOrEqual(1);
      expect(c.pipStart!).toBeLessThanOrEqual(10);
    }
  });
});
