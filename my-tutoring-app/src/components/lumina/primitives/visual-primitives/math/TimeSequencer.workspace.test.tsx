// @vitest-environment jsdom
/**
 * Time sequencer on the teaching workspace (its boss, `timeSequencer.boss.ts`): what is its own, through the tap
 * path. The generic W1 contract (runtime/workspaceContract.test.tsx) covers ownership, the packet and self-advance;
 * the journey sweep plays the boss's own harness (spoken answers on the one-choice modes).
 */
vi.mock('@/contexts/LuminaAIContext', async () => (await import('@/components/lumina/components/live-activity/runtime/testing/liveRuntimeSeams')).luminaAIContextSeam());
vi.mock('@/components/lumina/hooks/useLiveVoiceTurns', async original => (await import('@/components/lumina/components/live-activity/runtime/testing/liveRuntimeSeams')).voiceTurnsSeam(original as any));
vi.mock('@/components/lumina/evaluation', async () => (await import('@/components/lumina/components/live-activity/runtime/testing/liveRuntimeSeams')).evaluationSeam());
vi.mock('@/components/lumina/utils/SoundManager', async () => (await import('@/components/lumina/components/live-activity/runtime/testing/liveRuntimeSeams')).soundSeam());

import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup } from '@testing-library/react';
import { installRuntimeTimers, resetSeams, restoreRuntimeTimers, seam } from '../../../components/live-activity/runtime/testing/liveRuntimeSeams';
import { mountWorkspace } from '../../../components/live-activity/runtime/testing/workspaceHarness';
import { LIVE_ADAPTERS } from '../../../components/live-activity/activityContract';
import { getComponentById } from '../../../service/manifest/catalog';
import type { TimeSequencerChallenge, TimeSequencerData } from './TimeSequencer';
import { EMPTY_TIME_VIEW, timeSequencerMiss } from './timeSequencerWorkspace';

beforeEach(() => { resetSeams(); vi.clearAllMocks(); installRuntimeTimers(); });
afterEach(() => { cleanup(); restoreRuntimeTimers(); });

const flushScoring = () => act(async () => { for (let tick = 0; tick < 20; tick++) await Promise.resolve(); });

const ev = (id: string, label: string, extra: Record<string, unknown> = {}) => ({ id, label, emoji: '🙂', ...extra });
const DAY = [ev('w', 'Wake up', { clockHour: 7 }), ev('b', 'Eat breakfast', { clockHour: 8 }), ev('s', 'Go to school', { clockHour: 9 }),
  ev('l', 'Eat lunch', { clockHour: 12 }), ev('h', 'Go home', { clockHour: 3 })];

/** One hand-built challenge per catalog mode. */
const CHALLENGES: Record<string, TimeSequencerChallenge> = {
  'sequence-3': { id: 'q3', type: 'sequence-events', instruction: 'Put the morning in order.', events: DAY.slice(0, 3), correctOrder: ['w', 'b', 's'] },
  'time-of-day': { id: 't', type: 'match-time-of-day', instruction: 'When do you eat breakfast?', event: DAY[1], correctPeriod: 'morning' },
  'sequence-5': { id: 'q5', type: 'sequence-events', instruction: 'Put the day in order.', events: DAY, correctOrder: ['w', 'b', 's', 'l', 'h'] },
  'before-after': { id: 'ba', type: 'before-after', instruction: 'What happens before school?', referenceEvent: DAY[2], relation: 'before',
    options: [ev('o1', 'Eat breakfast'), ev('o2', 'Eat dinner'), ev('o3', 'Go to bed')], correctEvent: 'o1' },
  'duration-compare': { id: 'd', type: 'duration-compare', instruction: 'Which takes longer?', eventA: ev('a', 'Brush teeth'),
    eventB: ev('b', 'A school day'), correctAnswer: 'B' },
  'clock-sequence': { id: 'c', type: 'clock-sequence', instruction: 'Look at the clocks and put the morning in order.',
    events: DAY.slice(0, 3), correctOrder: ['w', 'b', 's'], showClockFace: true },
  'missing-middle': { id: 'm', type: 'missing-middle', instruction: 'Something is missing in the middle. Which one goes there?',
    firstEvent: ev('f', 'Brush teeth'), lastEvent: ev('l', 'Put on shoes'),
    options: [ev('o1', 'Wake up'), ev('o2', 'Eat breakfast'), ev('o3', 'Ride the bus')], correctEvent: 'o2',
    optionPlaces: { o1: 'before', o3: 'after' } },
  'duration-order': { id: 'do', type: 'duration-order', instruction: 'Put these in order, from the quickest to the longest.',
    events: [ev('p', 'Play at the park', { minutes: 60 }), ev('h', 'Wash your hands', { minutes: 1 }), ev('n', 'Eat a snack', { minutes: 10 })],
    correctOrder: ['h', 'n', 'p'] },
  'read-schedule': { id: 'r', type: 'read-schedule', instruction: 'What happens at 10:00?', targetTime: '10:00',
    schedule: [{ time: '8:00', activity: 'Reading', emoji: '📖' }, { time: '10:00', activity: 'Math', emoji: '➕' },
      { time: '12:00', activity: 'Lunch', emoji: '🥪' }], activityOptions: ['Reading', 'Math', 'Lunch', 'Recess'], correctActivity: 'Math' },
};
const MODES = (getComponentById('time-sequencer')?.evalModes ?? []).map(m => m.evalMode);
const data = (challenges: TimeSequencerChallenge[], gradeBand: TimeSequencerData['gradeBand'] = '1') =>
  ({ title: 'Time', gradeBand, challenges }) as unknown as Record<string, unknown>;

/** The buttons a learner taps for a right or a wrong answer (each mode's signature error), then Check. */
function taps(c: TimeSequencerChallenge, wrong: boolean): string[] {
  const labelOf = (cards: { id: string; label: string }[], id: string) => cards.find(e => e.id === id)!.label;
  if (c.type === 'sequence-events' || c.type === 'clock-sequence' || c.type === 'duration-order') {
    const order = c.correctOrder!;
    // The start-here card is already placed (and placed again after Try again): tapping it would take it out.
    const rest = c.prelabelFirstSlot && order.length > 1 ? order.slice(1) : order;
    return (wrong ? [...rest].reverse() : rest).map(id => labelOf(c.events!, id));
  }
  if (c.type === 'match-time-of-day') {
    const periods = ['morning', 'afternoon', 'evening', 'night'];
    const p = wrong ? periods[(periods.indexOf(c.correctPeriod!) + 1) % 4] : c.correctPeriod!;
    return [p.charAt(0).toUpperCase() + p.slice(1)];
  }
  if (c.type === 'before-after' || c.type === 'missing-middle') return [labelOf(c.options!, wrong ? c.options!.find(e => e.id !== c.correctEvent)!.id : c.correctEvent!)];
  if (c.type === 'duration-compare') {
    const pick = !wrong ? c.correctAnswer : c.correctAnswer === 'A' ? 'B' : 'A';
    return [pick === 'same' ? 'About the Same' : (pick === 'A' ? c.eventA! : c.eventB!).label];
  }
  const options = c.activityOptions ?? c.schedule!.map(r => r.activity);
  return [wrong ? options.find(o => o !== c.correctActivity)! : c.correctActivity!];
}
function perform(h: ReturnType<typeof mountWorkspace>, d: Record<string, unknown>, intent: 'wrong' | 'correct') {
  const c = (d.challenges as TimeSequencerChallenge[]).find(x => x.id === h.state().task!.itemId)!;
  for (const label of taps(c, intent === 'wrong')) h.press(label);
  (h.settle(0), h.pressIfShown(/check/i));
}

it('every catalog mode has a hand-built challenge', () => {
  expect(MODES.sort()).toEqual(Object.keys(CHALLENGES).sort());
});

it.each(Object.keys(CHALLENGES))('%s: a checked tap that publishes no key; a wrong one names its miss, Try again clears it, the right one completes once',
  async mode => {
    const c = CHALLENGES[mode];
    const d = data([c]);
    seam.evaluationContext = { lesson: 'test' };
    const h = mountWorkspace({ primitiveId: 'time-sequencer', evalMode: mode, data: d });
    const task = h.state().task!;
    // An order is tap-only with no key; a one-choice challenge is also spoken (TimeSequencer.spoken.workspace.test.tsx).
    if (c.events) {
      expect(task.task).toBe(c.instruction);
      expect(task.workspace!.expectedAnswer).toBeUndefined();
    } else {
      expect(task.task.startsWith(c.instruction)).toBe(true);
      expect(task.demand.response).toBe('speech');
    }
    const published = JSON.stringify(task);
    expect(published).not.toMatch(/correctOrder|correctPeriod|correctEvent|correctAnswer|correctActivity|clockHour|minutes|optionPlaces/);
    // Cards are listed alphabetically, not in the day's order.
    if (c.events) expect(task.demand).toMatchObject({ cards: c.events.map(e => e.label).sort().join(', ') });
    expect(seam.legacyAI).not.toHaveBeenCalled();
    expect(h.view.container.textContent).not.toMatch(/next challenge/i);

    perform(h, d, 'wrong');
    expect(h.state().task!.evidence.correctness).toBe('incorrect');
    const miss = h.state().task!.workspace!.attempts.at(-1)?.miss;
    expect(getComponentById('time-sequencer')!.teachingWorkspace!.misses![mode]).toContain(miss);
    // Closed until Try again.
    // (A tapped choice has no Check button at all; an order's Check is closed.)
    const check = Array.from(h.view.container.querySelectorAll('button')).find(b => /check/i.test(b.textContent ?? ''));
    if (check) expect(check.disabled).toBe(true);
    h.dispatch('retry');
    expect(String(h.state().task!.demand.learnerWork)).toMatch(/^No /);

    perform(h, d, 'correct');
    expect(h.state().task!.evidence.correctness).toBe('correct');
    h.dispatch('advance'); h.confirmVisible();
    expect(h.state().status).toBe('completed');
    await flushScoring();
    expect(seam.submit).toHaveBeenCalledOnce();
  });

it('a pre-placed first card returns after Try again, and the tutor is told it is placed', () => {
  const c = { ...CHALLENGES['sequence-5'], prelabelFirstSlot: true };
  const d = data([c]);
  const h = mountWorkspace({ primitiveId: 'time-sequencer', evalMode: 'sequence-5', data: d });
  expect(h.state().task!.demand).toMatchObject({ startHere: expect.any(String), learnerWork: 'Placed in order: Wake up; 4 cards not placed yet' });
  perform(h, d, 'wrong');
  expect(h.state().task!.workspace!.attempts.at(-1)?.miss).toBe('out_of_order');
  h.dispatch('retry');
  expect(h.state().task!.demand).toMatchObject({ learnerWork: 'Placed in order: Wake up; 4 cards not placed yet' });
  perform(h, d, 'correct');
  expect(h.state().task!.evidence.correctness).toBe('correct');
});

it('clock-sequence never names the hours to the tutor', () => {
  const h = mountWorkspace({ primitiveId: 'time-sequencer', evalMode: 'clock-sequence', data: data([CHALLENGES['clock-sequence']], 'K') });
  const facts = JSON.stringify(h.state().task!.demand);
  expect(facts).toContain('analog clock face');
  expect(facts).not.toMatch(/\b[789]\b|o'clock/);
});

it('the primitive never advances on its own clock after a right answer', () => {
  const d = data([CHALLENGES['time-of-day'], { ...CHALLENGES['time-of-day'], id: 't2' }]);
  const h = mountWorkspace({ primitiveId: 'time-sequencer', evalMode: 'time-of-day', data: d });
  perform(h, d, 'correct');
  h.close(); // the lesson's transport moves a solved item on by itself; the primitive has no clock of its own
  h.settle(30000);
  expect(h.state().task!.itemId).toBe('t');
});

it('timeSequencerMiss names each type\'s signature error', () => {
  const v = EMPTY_TIME_VIEW;
  const q5 = CHALLENGES['sequence-5'];
  expect(timeSequencerMiss(q5, { ...v, order: ['h', 'l', 's', 'b', 'w'] })).toBe('reversed');
  expect(timeSequencerMiss(q5, { ...v, order: ['w', 's', 'b', 'l', 'h'] })).toBe('swapped_pair');
  expect(timeSequencerMiss(q5, { ...v, order: ['b', 's', 'w', 'l', 'h'] })).toBe('wrong_first');
  expect(timeSequencerMiss(q5, { ...v, order: ['w', 's', 'l', 'b', 'h'] })).toBe('out_of_order');
  expect(timeSequencerMiss(q5, { ...v, order: ['w', 'b', 's', 'l', 'h'] })).toBeUndefined();
  const tod = CHALLENGES['time-of-day'];
  expect(timeSequencerMiss(tod, { ...v, period: 'afternoon' })).toBe('next_period');
  expect(timeSequencerMiss(tod, { ...v, period: 'night' })).toBe('next_period');
  expect(timeSequencerMiss(tod, { ...v, period: 'evening' })).toBe('far_period');
  const dur = CHALLENGES['duration-compare'];
  expect(timeSequencerMiss(dur, { ...v, duration: 'same' })).toBe('said_same');
  expect(timeSequencerMiss(dur, { ...v, duration: 'A' })).toBe('shorter_one');
  expect(timeSequencerMiss({ ...dur, correctAnswer: 'same' }, { ...v, duration: 'A' })).toBe('missed_same');
  const rs = CHALLENGES['read-schedule'];
  expect(timeSequencerMiss(rs, { ...v, activity: 'Lunch' })).toBe('next_row');
  expect(timeSequencerMiss(rs, { ...v, activity: 'Recess' })).toBe('not_on_schedule');
  expect(timeSequencerMiss({ ...rs, targetTime: '8:00', correctActivity: 'Reading' }, { ...v, activity: 'Lunch' })).toBe('other_row');
});

it('the boss refuses a challenge its check cannot answer', () => {
  const validate = LIVE_ADAPTERS['time-sequencer'].validate;
  expect(() => validate(data([CHALLENGES['sequence-3']]))).not.toThrow();
  expect(() => validate(data([{ ...CHALLENGES['sequence-3'], correctOrder: ['w', 'b'] }]))).toThrow();
  expect(() => validate(data([{ ...CHALLENGES['before-after'], correctEvent: 'nope' }]))).toThrow();
  expect(() => validate(data([{ ...CHALLENGES['read-schedule'], correctActivity: 'Art' }]))).toThrow();
  expect(() => validate(data([{ ...CHALLENGES['clock-sequence'], events: DAY.slice(0, 3).map(e => ({ ...e, clockHour: undefined })) }]))).toThrow();
});
