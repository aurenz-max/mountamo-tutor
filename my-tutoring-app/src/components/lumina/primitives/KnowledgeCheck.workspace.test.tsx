// @vitest-environment jsdom
/**
 * Knowledge check on the teaching workspace: what is its own. The generic W1 contract
 * (runtime/workspaceContract.test.tsx) covers ownership, the packet and self-advance; Pip is the shared boss
 * contract (`pip/WorkspacePip.surface.test.tsx`).
 */
vi.mock('@/contexts/LuminaAIContext', async () => (await import('@/components/lumina/components/live-activity/runtime/testing/liveRuntimeSeams')).luminaAIContextSeam());
vi.mock('@/components/lumina/hooks/useLiveVoiceTurns', async original => (await import('@/components/lumina/components/live-activity/runtime/testing/liveRuntimeSeams')).voiceTurnsSeam(original as any));
vi.mock('@/components/lumina/evaluation', async () => (await import('@/components/lumina/components/live-activity/runtime/testing/liveRuntimeSeams')).evaluationSeam());
vi.mock('@/components/lumina/utils/SoundManager', async () => (await import('@/components/lumina/components/live-activity/runtime/testing/liveRuntimeSeams')).soundSeam());

import React from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { installRuntimeTimers, restoreRuntimeTimers, seam } from '../components/live-activity/runtime/testing/liveRuntimeSeams';
import { mountWorkspace } from '../components/live-activity/runtime/testing/workspaceHarness';
import { LIVE_ADAPTERS } from '../components/live-activity/activityContract';
import { workspaceBinding } from '../components/live-activity/lessonWorkspacePlan';
import { KnowledgeCheck } from './KnowledgeCheck';
import { knowledgeCheckItems } from './knowledgeCheckWorkspace';

beforeEach(() => { installRuntimeTimers(); });
afterEach(() => { cleanup(); restoreRuntimeTimers(); });

const base = { difficulty: 'easy', gradeLevel: '1', rationale: 'Because.', teachingNote: '', successCriteria: [] };
const TF = { ...base, type: 'true_false', id: 'tf1', statement: 'A spider has eight legs', correct: true };
const MC = { ...base, type: 'multiple_choice', id: 'mc1', question: 'Which animal says moo?', correctOptionId: 'A',
  options: [{ id: 'A', text: 'cow', emoji: '🐄' }, { id: 'B', text: 'duck', emoji: '🦆' }, { id: 'C', text: 'frog', emoji: '🐸' }] };
const KATEX = { ...base, type: 'multiple_choice', id: 'mc2', question: 'Which expression equals ten?', optionFormat: 'katex',
  correctOptionId: 'A', options: [{ id: 'A', text: '7+3' }, { id: 'B', text: '5+2' }] };
const PROBLEMS = [TF, MC, KATEX];
const data = (problems: unknown[] = PROBLEMS) => ({ problems, instanceId: 'check' });
const items = knowledgeCheckItems(data() as never).items;
const mount = (problems: unknown[] = PROBLEMS) =>
  mountWorkspace({ primitiveId: 'knowledge-check', evalMode: 'recall', data: data(problems), instanceId: 'check' });

it('binds in a lesson; spoken kinds publish a key and the touched kind does not', () => {
  expect(items.map(i => i.kind)).toEqual(['true_false', 'choice', 'choice_tap']);
  expect(workspaceBinding({ instanceId: 'ws', primitiveId: 'knowledge-check', pin: 'recall', objectiveIds: ['o'], data: data() })).not.toBeNull();
  const h = mount();
  expect(h.state().task!.task).toBe('A spider has eight legs. Is that true, or false?');
  expect(h.state().task!.workspace!.expectedAnswer).toMatch(/^"true" \(also accept "yes", "yeah", "right", "it is"\)\. The statement is true/);
  h.say('yes'); h.feedback('correct', 'advance'); h.confirmVisible();
  expect(h.state().task!.workspace!.expectedAnswer).toMatch(/^"cow"\. It is choice 1 of 3\..*"duck", "frog" are wrong/);
  expect(h.state().task!.demand.choices).toBe('Printed choices, in order: 1. cow; 2. duck; 3. frog.');
  h.say('cow'); h.feedback('correct', 'advance'); h.confirmVisible();
  expect(h.state().task!.demand.response).toBe('gesture');
  expect(h.state().task!.workspace!.expectedAnswer).toBeUndefined();
});

it('a wrong touch commits as a miss and Try again reopens the choices; the right touch credits', () => {
  const h = mount([KATEX]);
  expect(document.querySelector('button[aria-label]')).not.toBeNull();
  expect(Array.from(document.querySelectorAll('button')).some(b => /say that again/i.test(b.textContent ?? ''))).toBe(false);
  fireEvent.click(document.querySelector('[data-pip-object="option-B"]')!);
  expect(h.state().task!.workspace!.lastResponse?.correct).toBe(false);
  h.dispatch('retry'); h.confirmVisible();
  expect(h.state().task!.phase).toBe('working');
  fireEvent.click(document.querySelector('[data-pip-object="option-A"]')!);
  expect(h.state().task!.workspace!.lastResponse?.correct).toBe(true);
});

it('True or False takes a touch too (USER 2026-12-27): a wrong touch is a miss, the right one credits', () => {
  const h = mount([TF]);
  fireEvent.click(document.querySelector('[data-pip-object="option-false"]')!);
  expect(h.state().task!.workspace!.lastResponse).toMatchObject({ correct: false, response: 'Touched "False".' });
  h.dispatch('retry'); h.confirmVisible();
  fireEvent.click(document.querySelector('[data-pip-object="option-true"]')!);
  expect(h.state().task!.workspace!.lastResponse?.correct).toBe(true);
});

it('a missing word takes a touch in its word bank', () => {
  const BLANK = { ...base, type: 'fill_in_blanks', id: 'fb1', textWithBlanks: 'A cow says [blank_1].',
    blanks: [{ id: 'blank_1', correctAnswer: 'moo', caseSensitive: false }], wordBank: ['quack', 'moo', 'oink'] };
  const kinds = knowledgeCheckItems(data([BLANK]) as never).items.map(i => i.kind);
  expect(kinds).toEqual(['blank']);
  const h = mount([BLANK]);
  const bank = (word: string) => Array.from(document.querySelectorAll('button')).find(b => b.textContent === word)!;
  fireEvent.click(bank('quack'));
  expect(h.state().task!.workspace!.lastResponse?.correct).toBe(false);
  h.dispatch('retry'); h.confirmVisible();
  fireEvent.click(bank('moo'));
  expect(h.state().task!.workspace!.lastResponse?.correct).toBe(true);
});

it('the answer shows only after credit', () => {
  const h = mount([TF]);
  const reward = () => Array.from(document.querySelectorAll('span')).find(s => s.textContent === '✓ True');
  expect(reward()).toBeUndefined();
  h.say('false'); h.feedback('incorrect', 'retry'); h.confirmVisible();
  expect(reward()).toBeUndefined();
  h.say('true'); h.feedback('correct');
  expect(reward()).toBeTruthy();
});

it('completion submits once per problem (the ::pN bridges)', async () => {
  seam.evaluationContext = { lesson: 'test' };
  const h = mount();
  h.say('yes'); h.feedback('correct', 'advance'); h.confirmVisible();
  h.say('cow'); h.feedback('correct', 'advance'); h.confirmVisible();
  fireEvent.click(document.querySelector('[data-pip-object="option-A"]')!); h.dispatch('advance'); h.confirmVisible();
  expect(h.state().status).toBe('completed');
  await act(async () => { for (let tick = 0; tick < 20; tick++) await Promise.resolve(); });
  expect(seam.submit).toHaveBeenCalledTimes(3);
  expect(seam.submit.mock.calls.map(c => c[2].problemType)).toEqual(['true_false', 'multiple_choice', 'multiple_choice']);
  expect(seam.submit.mock.calls.every(c => c[0] === true)).toBe(true);
});

it('each problem is scored on its own items, with its difficulty (KC-6)', async () => {
  seam.evaluationContext = { lesson: 'test' };
  const h = mount([TF, MC, { ...KATEX, difficulty: 'hard' }]);
  h.say('yes'); h.feedback('correct', 'advance'); h.confirmVisible();
  h.say('duck'); h.feedback('incorrect'); h.confirmVisible();
  h.say('cow'); h.feedback('correct', 'advance'); h.confirmVisible();
  fireEvent.click(document.querySelector('[data-pip-object="option-A"]')!); h.dispatch('advance'); h.confirmVisible();
  await act(async () => { for (let tick = 0; tick < 20; tick++) await Promise.resolve(); });
  const calls = seam.submit.mock.calls;
  expect(calls.map(c => c[1])).toEqual([100, 67, 100]);
  expect(calls.map(c => [c[2].accuracy, c[2].firstTryCount, c[2].difficulty])).toEqual([[100, 1, 'easy'], [67, 0, 'easy'], [100, 1, 'hard']]);
  // The miss is on the problem it happened in, nowhere else.
  expect(calls.map(c => c[5]?.phases?.length ?? 0)).toEqual([0, 1, 0]);
  expect(calls.map(c => c[5]?.firstResponseScore)).toEqual([100, 0, 100]);
});

it('a problem the spoken kinds cannot ask is worked on screen, so the set still binds; an empty set is rejected', () => {
  const adapter = LIVE_ADAPTERS['knowledge-check'];
  const unaskable = [{ ...base, type: 'true_false', id: 'bad', statement: '', correct: true }];
  expect(knowledgeCheckItems(data(unaskable) as never).items.map(i => i.kind)).toEqual(['on_screen']);
  expect(adapter.validate(data(unaskable))).toBeTruthy();
  expect(() => adapter.validate(data([]))).toThrow();
  const judged = render(<KnowledgeCheck data={data(unaskable) as never} />);
  expect(judged.container.querySelector('[data-workspace-unbound]')).not.toBeNull();
});

const TRACTOR = { ...base, gradeLevel: 'Pre-K', type: 'multiple_choice', id: 'mc3', question: 'Which part helps a tractor roll on the farm?',
  correctOptionId: 'B', options: [{ id: 'A', text: 'Bucket', emoji: '🪣' }, { id: 'B', text: 'Big wheel', emoji: '🛞' },
    { id: 'C', text: 'Steering wheel', emoji: '☸️' }] };

it('a spoken menu is also buttons: a touch answers it with no word said (USER 2026-12-13)', () => {
  const h = mount([TRACTOR]);
  expect(h.state().task!.demand.response).toBe('speech');
  const card = document.querySelector('[data-pip-object="option-B"]') as HTMLButtonElement;
  expect(card.tagName).toBe('BUTTON');
  expect(card.disabled).toBe(false);
  fireEvent.click(card);
  expect(h.state().task!.workspace!.lastResponse).toMatchObject({ correct: true, source: 'gesture' });
});

it('a wrong spoken answer never locks the cards: a touch reopens the item and counts', () => {
  const h = mount([TRACTOR]);
  h.say('steering wheel'); h.feedback('incorrect'); h.confirmVisible();
  expect(h.state().task!.phase).toBe('checked');
  fireEvent.click(document.querySelector('[data-pip-object="option-B"]')!);
  expect(h.state().task!.workspace!.lastResponse).toMatchObject({ correct: true, source: 'gesture' });
});

it('the tutor is told a word shared by two choices picks neither', () => {
  const h = mount([TRACTOR]);
  expect(h.state().task!.demand.constraints).toMatch(/touch it on the screen/);
  expect(h.state().task!.demand.constraints).toMatch(/"wheel" is on more than one choice/);
});

const DIGGER = { ...base, gradeLevel: 'elementary', type: 'multiple_choice', id: 'pic', question: 'Which part of the excavator scoops up the dirt?', correctOptionId: 'B',
  options: [{ id: 'A', text: 'Cab', distance: 'far' }, { id: 'B', text: 'Bucket', distance: 'key' }, { id: 'C', text: 'Tracks', distance: 'near' }],
  visual: { type: 'part-picture', data: { thing: 'excavator', view: 'parts' } } };

it('a picture question shows letters and no names; touching the part itself answers it, and the names come with the credit', () => {
  const h = mount([DIGGER]);
  const picture = () => document.querySelector<HTMLElement>('[data-part-picture]')!;
  expect(picture().querySelectorAll('button')).toHaveLength(3);
  expect(document.body.textContent).not.toMatch(/Bucket|Cab|Tracks/);
  fireEvent.click(document.querySelector('[data-pip-object="option-A"]')!);
  expect(h.state().task!.workspace!.lastResponse).toMatchObject({ correct: false });
  expect(document.body.textContent).not.toContain('Bucket');
  h.dispatch('retry'); h.confirmVisible();
  // The bucket is at 6.8%, 75.7% of the drawing, which sits 13% and 9% inside its frame.
  picture().getBoundingClientRect = () => ({ left: 0, top: 0, width: 1000, height: 800, right: 1000, bottom: 800, x: 0, y: 0, toJSON: () => '' });
  fireEvent.click(picture(), { clientX: 500, clientY: 700 });
  expect(h.state().task!.phase).toBe('working');
  fireEvent.click(picture(), { clientX: 185, clientY: 560 });
  expect(h.state().task!.workspace!.lastResponse).toMatchObject({ correct: true });
  expect(document.querySelector('[data-part-picture]')!.textContent).toContain('Bucket');
});
