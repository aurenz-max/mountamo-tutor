// @vitest-environment jsdom
import React from 'react';
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { START_QUIET_MS, QUIET_NUDGE_MS } from '../../service/director/beta/quiet';
import { useQuietNudges } from './useQuietNudges';

let on: string | null, task: any, busy: boolean, said: string[], helpLine: string | null, acted: () => void;
const Host = () => {
  const n = useQuietNudges({
    active: () => on,
    task: () => task,
    board: () => (task ? { key: `canvas:${task.itemId}`, say: task.task, open: task.phase === 'working' } : undefined),
    busy: () => busy, preReader: true,
    help: () => { const h = helpLine; helpLine = null; return h; },
    say: line => { said.push(line); }, log: () => {},
  });
  acted = n.acted;
  return null;
};
const working = (itemId = 'i1', objects: any[] = []) => ({ itemId, phase: 'working', task: 'Put two chicks in the nest.', demand: { response: 'gesture' },
  evidence: { attemptNumber: 0 }, workspace: { objects, progression: 'observer' } });
const wait = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

beforeEach(() => {
  vi.useFakeTimers(); on = 'canvas'; task = working(); busy = false; said = []; helpLine = 'Count them with me: one, two!';
  render(<Host />);
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

it('says the task again to a pre-reader who has not started, then the help line, then waits', async () => {
  await wait(START_QUIET_MS + 2000);
  expect(said).toEqual(['Put two chicks in the nest.']);
  await wait(QUIET_NUDGE_MS + 1000);
  expect(said).toEqual(['Put two chicks in the nest.', 'Count them with me: one, two!']);
  await wait(QUIET_NUDGE_MS * 3);
  expect(said).toHaveLength(2);
});

it('says nothing while the child works or Pip talks', async () => {
  for (let i = 0; i < 6; i++) { task = working('i1', [{ id: `c${i}`, label: 'chick', selected: true }]); await wait(4000); }
  busy = true; await wait(QUIET_NUDGE_MS);
  expect(said).toEqual([]);
});

it('a spoken word or answer starts the wait again', async () => {
  await wait(START_QUIET_MS - 3000);
  acted();
  await wait(START_QUIET_MS);
  expect(said).toEqual([]);
});

it('leaves a question answered aloud to its boss mode', async () => {
  task = { ...working(), demand: { response: 'speech' } };
  await wait(QUIET_NUDGE_MS * 2);
  expect(said).toEqual([]);
});

it('says nothing when it is not the child\'s turn', async () => {
  on = null;
  await wait(QUIET_NUDGE_MS * 2);
  expect(said).toEqual([]);
});
