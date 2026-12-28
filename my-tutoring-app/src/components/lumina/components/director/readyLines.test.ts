import { describe, expect, it, vi } from 'vitest';
import { boardTask, lineFor } from './readyLines';
import type { RuntimeSnapshot } from '../live-activity/runtime/contract';

vi.mock('server-only', () => ({}));

const state = (task: object, instanceId = 'card') => ({ instanceId, task: { itemId: 'i1', phase: 'working', task: 'Tap the bucket.', workspace: { progression: 'observer', objects: [
  { id: 'a', label: 'Cab', selected: false }, { id: 'b', label: 'Bucket', selected: false }] }, ...task } }) as unknown as RuntimeSnapshot;

describe('the task on the board', () => {
  it('is what Pip says, with what there is to tap', () => {
    expect(boardTask(state({}), 'card')).toEqual({ key: 'card:i1:Tap the bucket.', say: 'Tap the bucket.', open: true, choices: ['Cab', 'Bucket'] });
    expect(boardTask(state({ demand: { onScreen: 'an excavator', learnerWork: 'nothing yet' } }), 'card')?.shown).toBe('{"onScreen":"an excavator"}');
    expect(boardTask(state({ phase: 'checked' }), 'card')?.open).toBe(false);
  });
  it('is nobody else\'s, and never a teaching stretch', () => {
    expect(boardTask(state({}), 'another')).toBeUndefined();
    expect(boardTask(state({ workspace: { progression: 'observer', teaching: true, objects: [] } }), 'card')).toBeUndefined();
  });
});

it('answers a miss with the line for the very thing the child tapped, and only that', () => {
  const lines = { right: 'Yes!', wrong: 'Not quite.', taps: [{ name: 'Cab', line: 'That\'s the cab. Tap the bucket!' }] };
  expect(lineFor(lines, false, 'The learner submitted "Tapped the cab". The board checked it: not right.')).toBe('That\'s the cab. Tap the bucket!');
  expect(lineFor(lines, false, 'The learner submitted "cab and arm". The board checked it: not right.')).toBe('Not quite.');
  expect(lineFor(lines, true, 'The learner submitted "cab". The board checked it: right.')).toBe('Yes!');
});

it('refuses lines that give the answer away, praise a miss or name something that is not there', async () => {
  const { readyProblems } = await import('../../service/director/director');
  const ask = { task: 'How many chicks are there?', answer: 'four', choices: ['Cab'] };
  expect(readyProblems({ right: 'Yes! Four chicks!', wrong: 'Not quite. Touch each chick and count again!' }, ask)).toEqual([]);
  expect(readyProblems({ right: 'Yes!', wrong: 'Not quite. There are four!' }, ask)).toEqual([expect.stringContaining('gives the answer away')]);
  expect(readyProblems({ right: 'Four chicks.', wrong: 'Great job! Try again!' }, ask)).toHaveLength(2);
  const which = { task: 'Which part scoops up the dirt?' }, tap = (line: string) => ({ right: 'Yes!', wrong: 'Not quite. Look again!', taps: [{ name: 'Arm', line }] });
  expect(readyProblems(tap('That\'s the arm. Tap the bucket!'), which)).toEqual([expect.stringContaining('gives the answer away')]);
  expect(readyProblems(tap('That\'s the arm. Tap the part that scoops up the dirt!'), which)).toEqual([]);
  expect(readyProblems(tap('That\'s the arm. Tap the bucket!'), { task: 'Tap the bucket.' })).toEqual([]);
  expect(readyProblems({ right: 'Yes!', wrong: 'Not quite. Look again!', taps: [{ name: 'Boom', line: 'That\'s the boom.' }] }, ask)).toEqual([expect.stringContaining('must be one of the things')]);
});
