// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { speakLeadLines, useLeadLine } from './leadLine';

let speaking = false;
vi.mock('../../pip/WorkspacePip', () => ({ useTutorSayingOn: () => speaking }));
beforeEach(() => { vi.useFakeTimers(); speaking = false; });
afterEach(() => vi.useRealTimers());

const mount = (hear = vi.fn(), onSaid = vi.fn()) => ({ hear, onSaid, ...renderHook(({ id }: { id: string }) =>
  useLeadLine({ instanceId: 'dive', id, line: `line ${id}`, hear, onSaid, afterMs: 100 }), { initialProps: { id: 's1' } }) });

it('under a session the line is the session\'s to say, and another line of hers never ends the section', async () => {
  let done!: (said: boolean) => void;
  const speaker = vi.fn((_piece: string, _line: string) => new Promise<boolean>(r => { done = r; }));
  const stop = speakLeadLines(speaker);
  const { hear, onSaid, rerender } = mount();
  expect(speaker).toHaveBeenCalledWith('dive', 'line s1');
  expect(hear).not.toHaveBeenCalled();
  speaking = true; rerender({ id: 's1' });
  speaking = false; rerender({ id: 's1' });
  await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
  expect(onSaid).not.toHaveBeenCalled();
  await act(async () => { done(true); await vi.advanceTimersByTimeAsync(100); });
  expect(onSaid).toHaveBeenCalledWith('s1');
  stop();
});

it('a line that was never said does not move the activity on', async () => {
  const stop = speakLeadLines(async () => false);
  const { onSaid } = mount();
  await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
  expect(onSaid).not.toHaveBeenCalled();
  stop();
});

it('with no session it sends the line and waits for her voice to stop', async () => {
  const { hear, onSaid, rerender } = mount();
  expect(hear).toHaveBeenCalledWith('line s1');
  speaking = true; rerender({ id: 's1' });
  speaking = false; rerender({ id: 's1' });
  await act(async () => { await vi.advanceTimersByTimeAsync(100); });
  expect(onSaid).toHaveBeenCalledWith('s1');
});
