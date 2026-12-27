// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { CHECK_WHEN_DONE_HOLD_MS, useCheckWhenDone } from './useCheckWhenDone';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

type P = { work: unknown; finished: boolean; right?: boolean; judgeWrong?: boolean; closed: boolean };
const mount = (first: P) => {
  const check = vi.fn();
  const h = renderHook((p: P) => useCheckWhenDone({ ...p, check }), { initialProps: first });
  return { check, set: (p: P) => h.rerender(p) };
};

it('a one-tap answer checks at once, right or wrong', () => {
  const { check, set } = mount({ work: null, finished: false, judgeWrong: true, closed: false });
  set({ work: 'b', finished: true, right: false, judgeWrong: true, closed: false });
  vi.advanceTimersByTime(0);
  expect(check).toHaveBeenCalledTimes(1);
});

it('a finished build checks itself only when right, after a still moment', () => {
  const { check, set } = mount({ work: [], finished: false, closed: false });
  set({ work: [2, 1], finished: true, right: false, closed: false });
  vi.advanceTimersByTime(5000);
  expect(check).not.toHaveBeenCalled();
  set({ work: [1, 2], finished: true, right: true, closed: false });
  vi.advanceTimersByTime(CHECK_WHEN_DONE_HOLD_MS - 1);
  expect(check).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(check).toHaveBeenCalledTimes(1);
});

it('never checks work the child did not change since the item opened or reopened', () => {
  const { check, set } = mount({ work: 'a', finished: true, right: true, judgeWrong: true, closed: false });
  vi.advanceTimersByTime(5000);
  expect(check).not.toHaveBeenCalled();
  set({ work: 'a', finished: true, right: true, judgeWrong: true, closed: true });
  set({ work: 'k', finished: true, right: true, judgeWrong: true, closed: true });
  set({ work: 'k', finished: true, right: true, judgeWrong: true, closed: false });
  vi.advanceTimersByTime(5000);
  expect(check).not.toHaveBeenCalled();
});
