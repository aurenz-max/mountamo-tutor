// @vitest-environment jsdom
import React from 'react';
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { ActivityNote } from '@/contexts/LuminaAIContext';
import { PRAISE } from '../../service/director/plan';
import { SoundManager } from '../../utils/SoundManager';
import { useActivityNotes } from './useActivityNotes';

let tell: () => void, task: { key: string; say: string; open: boolean; choices?: string[] } | undefined, ready: any, prepared: any[];
let talking: Promise<void> | undefined;
let send: (note: ActivityNote) => void, said: string[], replies: (string | null)[], asked: any[], boss: boolean, on: string | null, reopened: string[], stopped: string[];
const Host = () => {
  const [subscribe] = React.useState(() => (l: (note: ActivityNote) => void) => { send = l; return () => {}; });
  const [taskChanges] = React.useState(() => (l: () => void) => { tell = l; return () => {}; });
  useActivityNotes({ subscribe, active: () => (on ? { instanceId: on, kind: 'comparison-panel', title: 'Two diggers' } : null), hasBoss: () => boss,
    gradeLevel: 'Kindergarten', recent: () => [], say: (line, still) => { if (still()) said.push(line); return talking; }, log: () => {},
    task: () => task, subscribeTask: taskChanges, reopen: id => { reopened.push(id); }, stop: id => { stopped.push(id); } });
  return null;
};
let at = Date.now();
// Moments well apart, past the gap in which several small steps get one praise.
const settle = () => act(async () => { await vi.advanceTimersByTimeAsync(5000); });

beforeEach(() => {
  vi.useFakeTimers({ now: at += 60_000 }); said = []; reopened = []; stopped = []; asked = []; replies = []; boss = false; on = 'panel'; task = undefined; talking = undefined; ready = null; prepared = [];
  vi.stubGlobal('fetch', vi.fn(async (_url: string, init: { body: string }) => {
    const body = JSON.parse(init.body);
    if (body.kind === 'ready') { prepared.push(body); return { ok: true, json: async () => ({ result: typeof ready === 'function' ? ready(body) : ready }) }; }
    asked.push(body);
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

const CHICKS = { key: 'panel:1', say: 'Put two chicks in the nest boxes.', open: true };
const submitted = (what: string, right: boolean) => send({ text: `The learner submitted "${what}". The board checked it: ${right ? 'right' : 'not right'}.` });

it('says the line the tutor wrote ahead the moment the activity has judged, without asking again', async () => {
  boss = true; task = CHICKS; ready = { right: 'Yes! Two chicks!', wrong: 'Not quite. We need two!' };
  tell(); await settle();
  expect(prepared).toHaveLength(1);
  expect(prepared[0]).toMatchObject({ kind: 'ready', task: 'Put two chicks in the nest boxes.' });
  submitted('2 counters', true);
  await act(async () => { await vi.advanceTimersByTimeAsync(50); });
  expect(said).toEqual(['Yes! Two chicks!']);
  expect(asked).toHaveLength(0);
});

it('answers a wrong tap with what was tapped, and writes the next reply from the miss', async () => {
  boss = true; task = { key: 'panel:1', say: 'Tap the bucket.', open: true, choices: ['Cab', 'Bucket'] };
  ready = (b: any) => (b.missed ? { right: 'Yes!', wrong: 'Not quite. Look at the front!' } : { right: 'Yes!', wrong: 'Not quite.', taps: [{ name: 'Cab', line: 'That\'s the cab. Tap the bucket!' }] });
  tell(); await settle();
  submitted('Cab', false); await settle();
  expect(prepared[0].choices).toEqual(['Cab', 'Bucket']);
  expect(prepared[1].missed).toContain('Cab');
  submitted('Arm', false); await settle();
  expect(said).toEqual(['That\'s the cab. Tap the bucket!', 'Not quite. Look at the front!']);
  expect(reopened).toEqual(['panel', 'panel']);
});

it('keeps to the answered task when the next one is already up', async () => {
  boss = true; task = CHICKS; ready = (b: any) => ({ right: b.task.includes('chicks') ? 'Yes! Two chicks!' : 'Yes! Four eggs!', wrong: 'Not quite.' });
  tell(); await settle();
  submitted('2 counters', true); task = { key: 'panel:2', say: 'Put four eggs in.', open: true }; tell(); await settle();
  expect(said).toEqual(['Yes! Two chicks!']);
  submitted('4 counters', true); await settle();
  expect(said[1]).toBe('Yes! Four eggs!');
});

it('says something short itself, at once, when no line is ready, and never twice', async () => {
  boss = true; task = CHICKS;
  let reply!: (v: unknown) => void;
  vi.stubGlobal('fetch', vi.fn(() => new Promise(r => { reply = r; })));
  tell(); submitted('2 counters', true);
  await act(async () => { await vi.advanceTimersByTimeAsync(400); });
  expect(said).toHaveLength(1);
  expect(said[0]).toMatch(PRAISE);
  reply({ ok: true, json: async () => ({ result: { right: 'Yes! Two!', wrong: 'Not quite.' } }) }); await settle();
  expect(said).toHaveLength(1);
});

it('hears an activity that only plays the right or wrong sound', async () => {
  SoundManager.playCorrect(); await settle();
  SoundManager.playIncorrect(); await settle();
  expect(said[0]).toMatch(PRAISE);
  expect(said[1]).not.toMatch(PRAISE);
});

it('writes the replies for an activity with no boss from the question it asked', async () => {
  replies = ['A backhoe has two buckets. Is that true, or false?']; ready = { right: 'Yes! You thought hard!', wrong: 'Not quite. Count the buckets!' };
  send({ text: '[GATE_OPENED] A true/false check has appeared.', from: 'panel' }); await settle();
  expect(prepared[0].task).toContain('two buckets');
  send({ text: '[GATE_INCORRECT] no', from: 'panel' }); await settle();
  expect(said[1]).toBe('Not quite. Count the buckets!');
});

it('hears a boss from its notes, not its sounds; stays out of an activity that says its own line, or one not on the board', async () => {
  boss = true; SoundManager.playCorrect(); await settle();
  expect(asked).toHaveLength(0);
  boss = false; SoundManager.playCorrect(); send({ text: 'Yes! The bucket digs.', from: 'panel', said: true }); await settle();
  send({ text: '[GATE_OPENED] A check has appeared.', from: 'another' }); await settle();
  on = null; SoundManager.playCorrect(); send({ text: '[GATE_CORRECT]', from: 'panel' }); await settle();
  expect(said).toEqual([]);
  expect(asked).toHaveLength(0);
  on = 'panel'; boss = true;
  SoundManager.playCorrect(); send({ text: 'The learner submitted "bucket". The board checked it: right.' }); await settle();
  expect(said).toHaveLength(1);
  expect(said[0]).toMatch(PRAISE);
});

it('asks the next question that came up with the answer, after the reply', async () => {
  replies = ['Next one: a backhoe has wheels. True, or false?'];
  send({ text: '[GATE_CORRECT] correct', from: 'panel' });
  send({ text: '[GATE_READ_ALOUD] Read the statement aloud: "A backhoe has wheels."', from: 'panel' });
  await settle();
  expect(asked[0].notes).toEqual([expect.stringContaining('GATE_READ_ALOUD')]);
  expect(said[0]).toMatch(PRAISE);
  expect(said[1]).toBe('Next one: a backhoe has wheels. True, or false?');
});

it('asks the tutor whether to go on after several misses running, and stops when it says so', async () => {
  boss = true; replies = ['Not quite. D STOP'];
  for (let i = 0; i < 4; i++) { send({ text: 'The learner submitted "1 counter". The board checked it: not right.' }); await settle(); }
  expect(asked.map(a => a.missesInARow)).toEqual([4]);
  expect(reopened).toEqual(['panel', 'panel', 'panel']);
  expect(stopped).toEqual(['panel']);
});

it('leaves the task as it is when a right answer has come while she spoke to a miss', async () => {
  boss = true; task = CHICKS; ready = { right: 'Yes!', wrong: 'Not quite.' }; tell(); await settle();
  let finish!: () => void; talking = new Promise<void>(r => { finish = r; });
  submitted('1 counter', false); await settle();
  submitted('2 counters', true); await settle();
  finish(); await settle();
  expect(reopened).toEqual([]);
});
