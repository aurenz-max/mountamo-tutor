import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { watchHands } from './canvasHands';

const problems = JSON.parse(readFileSync(join(process.cwd(), 'qa/canvas/specs/first-sound-basket/spec.json'), 'utf8')).problems;
beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

// "Find the pictures that start like sun": the dog in the basket got no word for five seconds, then "Keep searching!" (2026-12-28).
it('tells the thing that does not belong, and not the ones that do', () => {
  const wrong = vi.fn(), hands = watchHands(problems[1], what => wrong(what));
  const drop = (id: string, basket: string[]) => { hands.act({ type: 'drop', id }); hands.scene({ inTheBasket: basket }); vi.advanceTimersByTime(3000); };
  hands.scene({ inTheBasket: [] });
  drop('pic-1', ['sock']);
  expect(wrong).not.toHaveBeenCalled();
  drop('pic-0', ['sock', 'dog']);
  expect(wrong).toHaveBeenCalledTimes(1);
  expect(wrong.mock.calls[0][0]).toMatch(/dog$/);
  // Taking it out again is no wrong pick.
  drop('pic-0', ['sock']);
  expect(wrong).toHaveBeenCalledTimes(1);
  hands.stop();
});
it('never judges things that are all alike', () => {
  const wrong = vi.fn(), d = (n: number) => ({ do: 'drag' as const, target: `#apple-${n}`, to: '#box' });
  const hands = watchHands({ proof: [d(0), d(1)] as never, miss: [d(0), d(1), d(2)] as never, goal: 'Two apples are in the box.', params: { apples: [{ name: 'apple' }, { name: 'apple' }, { name: 'apple' }] } }, wrong);
  hands.scene({ box: 0 }); hands.act({ type: 'drop', id: 'apple-2' }); hands.scene({ box: 1 }); vi.advanceTimersByTime(3000);
  expect(wrong).not.toHaveBeenCalled();
});
