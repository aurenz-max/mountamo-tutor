// @vitest-environment jsdom
import React from 'react';
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { ActivityNote } from '@/contexts/LuminaAIContext';
import { PRAISE } from '../../service/director/plan';
import { SoundManager } from '../../utils/SoundManager';
import { useActivityNotes } from './useActivityNotes';

let send: (note: ActivityNote) => void, said: string[], replies: (string | null)[], asked: any[], boss: boolean, on: string | null, reopened: string[], stopped: string[];
const Host = () => {
  const [subscribe] = React.useState(() => (l: (note: ActivityNote) => void) => { send = l; return () => {}; });
  useActivityNotes({ subscribe, active: () => (on ? { instanceId: on, kind: 'comparison-panel', title: 'Two diggers' } : null), hasBoss: () => boss,
    gradeLevel: 'Kindergarten', recent: () => [], say: (line, still) => { if (still()) said.push(line); }, log: () => {},
    task: () => 'Put two chicks in the nest boxes.', reopen: id => { reopened.push(id); }, stop: id => { stopped.push(id); } });
  return null;
};
let at = Date.now();
// Moments well apart, past the gap in which several small steps get one praise.
const settle = () => act(async () => { await vi.advanceTimersByTimeAsync(5000); });

beforeEach(() => {
  vi.useFakeTimers({ now: at += 60_000 }); said = []; reopened = []; stopped = []; asked = []; replies = []; boss = false; on = 'panel';
  vi.stubGlobal('fetch', vi.fn(async (_url: string, init: { body: string }) => {
    asked.push(JSON.parse(init.body));
    const line = replies.shift();
    return { ok: true, json: async () => ({ result: line === null || line === undefined ? null : { line: line.replace(' STOP', ''), stop: line.endsWith(' STOP') } }) };
  }));
  render(<Host />);
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

it('introduces a question that comes up, in the director\'s words, once for one moment', async () => {
  replies = ['Here\'s a true or false one. A backhoe has two buckets. True, or false?'];
  send({ text: '[ITEM_EXPLORED] The student just explored "Backhoe".', from: 'panel' });
  send({ text: '[GATE_OPENED] A true/false check has appeared.', from: 'panel' });
  await settle();
  expect(asked).toHaveLength(1);
  expect(asked[0]).toMatchObject({ kind: 'note', activity: { kind: 'comparison-panel' }, notes: [expect.stringContaining('ITEM_EXPLORED'), expect.stringContaining('GATE_OPENED')] });
  expect(said).toEqual(['Here\'s a true or false one. A backhoe has two buckets. True, or false?']);
});

it('leaves the words about an answer to the tutor, and tells it how the activity judged', async () => {
  replies = ['Yes! The backhoe has two buckets!'];
  SoundManager.playCorrect();
  send({ text: '[GATE_CORRECT] The student answered "True" — correct!', from: 'panel' });
  await settle();
  expect(asked).toHaveLength(1);
  expect(asked[0].answer).toBe('right');
  expect(said).toEqual(['Yes! The backhoe has two buckets!']);
});

it('says something short itself when the tutor is slow, once, and drops the late line', async () => {
  let answer!: (v: unknown) => void;
  vi.stubGlobal('fetch', vi.fn(() => new Promise(r => { answer = r; })));
  SoundManager.playCorrect(); await settle();
  expect(said).toHaveLength(1);
  expect(said[0]).toMatch(PRAISE);
  answer({ ok: true, json: async () => ({ result: { line: 'Yes! Two buckets!' } }) }); await settle();
  expect(said).toHaveLength(1);
});

it('hears an activity that only plays the right or wrong sound', async () => {
  replies = ['Yes! Great job!', 'Not quite. Look at the back again!'];
  SoundManager.playCorrect(); await settle();
  SoundManager.playIncorrect(); await settle();
  expect(asked.map(a => a.answer)).toEqual(['right', 'wrong']);
  expect(said).toEqual(['Yes! Great job!', 'Not quite. Look at the back again!']);
});

it('still answers a right or wrong answer when the tutor writes nothing', async () => {
  replies = [null, null];
  send({ text: '[GATE_CORRECT] correct', from: 'panel' }); await settle();
  send({ text: '[GATE_INCORRECT] no', from: 'panel' }); await settle();
  expect(said[0]).toMatch(PRAISE);
  expect(said[1]).not.toMatch(PRAISE);
});

it('hears a boss from its notes, not its sounds; stays out of an activity that says its own line, or one not on the board', async () => {
  boss = true; SoundManager.playCorrect(); await settle();
  expect(asked).toHaveLength(0);
  boss = false; SoundManager.playCorrect(); send({ text: 'Yes! The bucket digs.', from: 'panel', said: true }); await settle();
  send({ text: '[GATE_OPENED] A check has appeared.', from: 'another' }); await settle();
  on = null; SoundManager.playCorrect(); send({ text: '[GATE_CORRECT]', from: 'panel' }); await settle();
  expect(said).toEqual([]);
  expect(asked).toHaveLength(0);
  on = 'panel'; boss = true; replies = ['Yes! That bucket carries dirt!'];
  SoundManager.playCorrect(); send({ text: 'The learner submitted "bucket". The board checked it: right.' }); await settle();
  expect(asked).toHaveLength(1);
  expect(said).toEqual(['Yes! That bucket carries dirt!']);
});

it('still asks the next question when the net had to speak for the answer', async () => {
  replies = [null, 'Next one: a backhoe has wheels. True, or false?'];
  send({ text: '[GATE_CORRECT] correct', from: 'panel' });
  send({ text: '[GATE_READ_ALOUD] Read the statement aloud: "A backhoe has wheels."', from: 'panel' });
  await settle();
  expect(asked[1].notes).toEqual([expect.stringContaining('GATE_READ_ALOUD')]);
  expect(said[0]).toMatch(PRAISE);
  expect(said[1]).toBe('Next one: a backhoe has wheels. True, or false?');
});

it('opens a missed task for another try once Pip has spoken to it, and gives the tutor the task', async () => {
  boss = true; replies = ['Not quite. Count the chicks. We need two!', 'Yes! Two chicks!'];
  send({ text: 'The learner submitted "1 counter on the frame". The board checked it: not right.' }); await settle();
  expect(asked[0]).toMatchObject({ answer: 'wrong', task: 'Put two chicks in the nest boxes.' });
  expect(said).toEqual(['Not quite. Count the chicks. We need two!']);
  expect(reopened).toEqual(['panel']);
  send({ text: 'The learner submitted "2 counters on the frame". The board checked it: right.' }); await settle();
  expect(reopened).toEqual(['panel']);
});

it('asks the tutor whether to go on after several misses running, and stops when it says so', async () => {
  boss = true; replies = ['Not quite. A STOP', 'Not quite. B', 'Not quite. C', 'Not quite. D STOP'];
  for (let i = 0; i < 4; i++) { send({ text: 'The learner submitted "1 counter". The board checked it: not right.' }); await settle(); }
  expect(asked.map(a => a.missesInARow)).toEqual([undefined, undefined, undefined, 4]);
  expect(reopened).toEqual(['panel', 'panel', 'panel']);
  expect(stopped).toEqual(['panel']);
});
