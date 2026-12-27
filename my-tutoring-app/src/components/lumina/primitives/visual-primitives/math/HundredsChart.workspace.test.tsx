// @vitest-environment jsdom
/**
 * Hundreds chart on the teaching workspace: what is its own. The generic W1 contract
 * (runtime/workspaceContract.test.tsx) covers ownership, the packet and self-advance.
 */
vi.mock('@/contexts/LuminaAIContext', async () => (await import('@/components/lumina/components/live-activity/runtime/testing/liveRuntimeSeams')).luminaAIContextSeam());
vi.mock('@/components/lumina/hooks/useLiveVoiceTurns', async original => (await import('@/components/lumina/components/live-activity/runtime/testing/liveRuntimeSeams')).voiceTurnsSeam(original as any));
vi.mock('@/components/lumina/evaluation', async () => (await import('@/components/lumina/components/live-activity/runtime/testing/liveRuntimeSeams')).evaluationSeam());
vi.mock('@/components/lumina/utils/SoundManager', async () => (await import('@/components/lumina/components/live-activity/runtime/testing/liveRuntimeSeams')).soundSeam());

import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup } from '@testing-library/react';
import { installRuntimeTimers, restoreRuntimeTimers, seam } from '../../../components/live-activity/runtime/testing/liveRuntimeSeams';
import { mountWorkspace } from '../../../components/live-activity/runtime/testing/workspaceHarness';
import { LIVE_ADAPTERS } from '../../../components/live-activity/activityContract';
import { workspaceBinding } from '../../../components/live-activity/lessonWorkspacePlan';
import { getComponentById } from '../../../service/manifest/catalog';
import type { HundredsChartChallenge } from './HundredsChart';
import { buildPipTry, hundredsChartHarnessInputs, pipTry, type PipSlip } from './hundredsChartWorkspace';
import { practiceItem } from './hundredsChartLevers';
import { stampPipTries } from '../../../service/math/generate-hundreds-chart';

beforeEach(() => { installRuntimeTimers(); });
afterEach(() => { cleanup(); restoreRuntimeTimers(); });

const flushScoring = () => act(async () => { for (let tick = 0; tick < 20; tick++) await Promise.resolve(); });
const base = { skipValue: 2, startNumber: 2, correctAnswer: '', options: [] as string[], hint: 'Look again.' };
const CHALLENGES: Record<HundredsChartChallenge['type'], HundredsChartChallenge> = {
  highlight_sequence: { ...base, id: 'h1', type: 'highlight_sequence', instruction: 'Tap every number in the skip-counting-by-2s pattern.',
    givenCells: [], correctCells: [2, 4, 6, 8, 10] },
  complete_sequence: { ...base, id: 'c1', type: 'complete_sequence', instruction: 'The first 2 numbers are highlighted. Tap the rest.',
    givenCells: [2, 4], correctCells: [6, 8, 10] },
  identify_pattern: { ...base, id: 'i1', type: 'identify_pattern', instruction: 'Which description matches the pattern?',
    givenCells: [2, 4, 6, 8, 10], correctCells: [2, 4, 6, 8, 10], correctAnswer: 'Every other cell in each row',
    options: ['A checkerboard pattern', 'Every other cell in each row', 'A single diagonal line'] },
  find_skip_value: { ...base, id: 'f1', type: 'find_skip_value', instruction: 'What is the skip value?',
    givenCells: [2, 4, 6], correctCells: [2, 4, 6], options: ['1', '2', '5'] },
};
const chart = (challenges: HundredsChartChallenge[]) => ({ title: 'Skip counting', gridMax: 10, gradeBand: '1', challenges });
/** The right work for a challenge, and one wrong version of it, through the chart's own controls. */
const work = (c: HundredsChartChallenge, wrong: boolean) => c.type === 'highlight_sequence' || c.type === 'complete_sequence'
  ? c.correctCells.filter(n => !c.givenCells.includes(n)).slice(0, wrong ? -1 : undefined).map(n => `cell-${n}`)
  : [`option-${wrong ? c.options.find(o => o !== (c.type === 'identify_pattern' ? c.correctAnswer : String(c.skipValue))) : (c.type === 'identify_pattern' ? c.correctAnswer : String(c.skipValue))}`];
const selected = (h: ReturnType<typeof mountWorkspace>) => Array.from(h.view.container.querySelectorAll('[data-cell]'))
  .filter(el => /bg-blue-500/.test(el.className)).length;

it('every catalog mode binds', () => {
  const modes = (getComponentById('hundreds-chart')?.evalModes ?? []).map(m => m.evalMode);
  expect(modes.sort()).toEqual(Object.keys(CHALLENGES).sort());
  for (const mode of modes) {
    expect(workspaceBinding({ instanceId: 'ws', primitiveId: 'hundreds-chart', pin: mode, objectiveIds: ['o'],
      data: chart([CHALLENGES[mode as HundredsChartChallenge['type']]]) }), mode).not.toBeNull();
  }
});

it.each(Object.values(CHALLENGES))('$type: a Check the scene never answers; a wrong Check reopens clean on Try again, the right one completes once',
  async (c) => {
    seam.evaluationContext = { lesson: 'test' };
    const h = mountWorkspace({ primitiveId: 'hundreds-chart', evalMode: c.type, data: chart([c]) });
    const task = h.state().task!;
    // A choice may also be said aloud (VB-1; HundredsChart.spoken.workspace.test.tsx); the cell modes stay gesture with no key.
    const spoken = c.type === 'identify_pattern' || c.type === 'find_skip_value';
    expect(task.demand.response).toBe(spoken ? 'speech' : 'gesture');
    expect(!!task.workspace!.expectedAnswer).toBe(spoken);
    const published = JSON.stringify(task);
    if (c.type === 'identify_pattern') expect(published).not.toMatch(/correctAnswer/);
    if (c.type === 'highlight_sequence') expect(published).not.toMatch(/2, 4, 6/);

    for (const target of work(c, true)) h.touch(target);
    h.press('Check Answer');
    expect(h.state().task!.evidence.correctness).toBe('incorrect');
    // Input is closed until Try again; Try again clears the rejected work.
    expect((h.view.container.querySelector(c.options.length ? 'button[data-pip-object^="option-"]' : 'button[data-cell="1"]') as HTMLButtonElement).disabled).toBe(true);
    h.dispatch('retry');
    expect(selected(h)).toBe(0);
    const check = Array.from(h.view.container.querySelectorAll('button')).find(b => b.textContent === 'Check Answer')!;
    expect(check.disabled).toBe(true);

    for (const target of work(c, false)) h.touch(target);
    h.press('Check Answer');
    expect(h.state().task!.evidence.correctness).toBe('correct');
    h.dispatch('advance'); h.confirmVisible();
    expect(h.state().status).toBe('completed');
    await flushScoring();
    expect(seam.submit).toHaveBeenCalledOnce();
  });

it('a cell tap toggles once; given cells are not tappable', () => {
  const h = mountWorkspace({ primitiveId: 'hundreds-chart', evalMode: 'complete_sequence', data: chart([CHALLENGES.complete_sequence]) });
  h.touch('cell-6'); h.touch('cell-8');
  expect(selected(h)).toBe(2);
  h.touch('cell-8');
  expect(selected(h)).toBe(1);
  h.touch('cell-2');
  expect(selected(h)).toBe(1);
});

it('the tutor is told what is drawn: the board, the highlighted numbers and the printed choices', () => {
  const h = mountWorkspace({ primitiveId: 'hundreds-chart', evalMode: 'find_skip_value', data: chart([CHALLENGES.find_skip_value]) });
  expect(h.state().task!.demand).toMatchObject({ board: expect.stringContaining('1 to 10'), highlighted: '2, 4, 6', choices: '1 | 2 | 5' });
});

it('the adapter refuses a choice challenge whose choices lack the answer', () => {
  expect(() => LIVE_ADAPTERS['hundreds-chart'].validate(chart([{ ...CHALLENGES.find_skip_value, options: ['1', '5'] }]))).toThrow();
  expect(() => LIVE_ADAPTERS['hundreds-chart'].validate(chart([{ ...CHALLENGES.complete_sequence, correctCells: [2, 4] }]))).toThrow();
});

// USER 2026-12-27 (elevate the old number tools): Pip's try opens on the chart, a known slip, and the child fixes it.
const pipItem = (c: HundredsChartChallenge, slip: PipSlip): HundredsChartChallenge =>
  ({ ...c, pipCells: buildPipTry(c, slip)!, pipSlip: slip, instruction: `${c.instruction} Pip tried it first.` });
const by = (sv: number, from: number, to: number) => Array.from({ length: Math.floor((to - from) / sv) + 1 }, (_, i) => from + i * sv);
/** The slip, the item, what the right fix takes off and taps on, and a fix the wrong way. */
const PIP_CASES: [PipSlip, HundredsChartChallenge, number[], number[], number[]][] = [
  // by 2s: Pip counts the jump onto row two as a hop (10, 11); the fix takes 11 off and taps 12.
  ['row_end', { ...base, id: 'p1', type: 'highlight_sequence', instruction: 'Tap the count by 2s.', givenCells: [], correctCells: by(2, 2, 30) }, [11], [12],
    // Wrong way: takes 11 off but leaves the gap.
    [11]],
  // by 10s from 3: Pip moves one right for ten more (13, 14); the fix takes 14 off and taps 23.
  ['one_right', { ...base, id: 'p2', type: 'complete_sequence', skipValue: 10, startNumber: 3, instruction: 'Tap the rest.', givenCells: [3, 13], correctCells: [23] }, [14], [23],
    // Wrong way: keeps Pip's 14 and counts on from it to 24.
    [24]],
  // by 5s: Pip leaves out 10, where the tens change; the fix taps 10.
  ['skipped', { ...base, id: 'p3', type: 'highlight_sequence', skipValue: 5, startNumber: 5, instruction: 'Tap the count by 5s.', givenCells: [], correctCells: by(5, 5, 30) }, [], [10],
    // Wrong way: taps 11, one past the missing number.
    [11]],
];
const pipChart = (c: HundredsChartChallenge) => ({ title: 'Skip counting', gridMax: 30, gradeBand: '1', challenges: [c] });
const pipShown = (h: ReturnType<typeof mountWorkspace>) => Array.from(h.view.container.querySelectorAll('[data-pip-try]'))
  .map(el => Number(el.getAttribute('data-cell'))).sort((a, b) => a - b);

it.each(PIP_CASES)("Pip's try (%s): the chart opens with Pip's numbers; a wrong fix is checked wrong, the right fix right",
  (slip, plain, takeOff, tapOn, wrongFix) => {
    const c = pipItem(plain, slip);
    expect(pipTry(c, 30)).toEqual(c.pipCells);
    const h = mountWorkspace({ primitiveId: 'hundreds-chart', evalMode: c.type, data: pipChart(c) });
    // The opening state is Pip's try, and the tutor is told Pip did it, as a kind of slip and never the number.
    expect(pipShown(h)).toEqual([...c.pipCells!].sort((a, b) => a - b));
    expect(h.state().task!.demand).toMatchObject({ pipTapped: c.pipCells!.join(', '), pipMistake: expect.any(String) });
    expect(String((h.state().task!.demand as Record<string, unknown>).constraints)).toMatch(/Pip tapped the numbers/);
    // Checking Pip's try as it is, and then a fix the wrong way, are both wrong.
    h.press('Check Answer');
    expect(h.state().task!.evidence.correctness).toBe('incorrect');
    h.dispatch('retry');
    expect(pipShown(h)).toEqual([...c.pipCells!].sort((a, b) => a - b));
    for (const n of wrongFix) h.touch(`cell-${n}`);
    h.press('Check Answer');
    expect(h.state().task!.evidence.correctness).toBe('incorrect');
    // Try again puts Pip's try back; the right fix is checked right by the chart's own check.
    h.dispatch('retry');
    for (const n of [...takeOff, ...tapOn]) h.touch(`cell-${n}`);
    h.press('Check Answer');
    expect(h.state().task!.evidence.correctness).toBe('correct');
  });

it.each(PIP_CASES)("Pip's try (%s): the harness plays a wrong fix and a right fix through the chart's controls", (slip, plain) => {
  const c = pipItem(plain, slip);
  for (const wrong of [true, false]) {
    const h = mountWorkspace({ primitiveId: 'hundreds-chart', evalMode: c.type, data: pipChart(c) });
    for (const input of hundredsChartHarnessInputs(c, wrong, 30)) {
      if (input.type === 'choose') h.press(input.label); else h.touch(input.target);
    }
    expect(h.state().task!.evidence.correctness).toBe(wrong ? 'incorrect' : 'correct');
    cleanup();
  }
});

it("stampPipTries: from the second cell item, every other one gets a real wrong try; choice items and practice charts never do", () => {
  const items = [
    { ...PIP_CASES[0][1], id: 'a' }, { ...CHALLENGES.find_skip_value, id: 'b' }, { ...PIP_CASES[2][1], id: 'c' },
    { ...PIP_CASES[0][1], id: 'd', skipValue: 3, startNumber: 3, correctCells: by(3, 3, 30) }, { ...PIP_CASES[1][1], id: 'e' },
    { ...PIP_CASES[2][1], id: 'f' },
  ];
  stampPipTries(items);
  expect(items.map(c => c.pipSlip ?? null)).toEqual([null, null, 'row_end', null, 'one_right', null]);
  for (const c of items) if (c.pipCells) {
    expect(pipTry(c, 30)).not.toBeNull();
    expect(c.instruction).toMatch(/Pip tried it first/);
    expect(practiceItem(c, { challenges: items, gridMax: 30 })?.pipCells).toBeUndefined();
  }
  // The adapter refuses a try that is not wrong.
  const right = { ...PIP_CASES[2][1], pipCells: by(5, 5, 30) };
  expect(() => LIVE_ADAPTERS['hundreds-chart'].validate(pipChart(right))).toThrow();
});
