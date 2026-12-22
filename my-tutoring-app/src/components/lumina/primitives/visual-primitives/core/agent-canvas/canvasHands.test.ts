import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { PlayStep } from '../../../../service/agent-kit/canvas/stage';
import { movesNeeded, pickWords, tellsWrongPicks, watchHands } from './canvasHands';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

const click = (target: string): PlayStep => ({ do: 'click', target });
const drag = (target: string, to: string): PlayStep => ({ do: 'drag', target, to });
const wait: PlayStep = { do: 'wait', ms: 500 };
/** Bedtime Bear: tap the thing Bear needs. */
const BEAR = { proof: [click('#thing-bath'), wait], miss: [click('#thing-ball'), wait] };

const watch = (plays: { proof: PlayStep[]; miss: PlayStep[] }) => {
  const wrong: string[] = [];
  const w = watchHands(plays, what => wrong.push(what));
  w.goal(false);
  return { w, wrong };
};

it('a tap on another thing of the same kind is a wrong pick, in the words of what it changed; the right one is not', () => {
  const { w, wrong } = watch(BEAR);
  w.scene({ bearHolds: 'nothing' });
  w.act({ type: 'tap', id: 'thing-ball' });
  w.scene({ bearHolds: 'the ball' });
  vi.advanceTimersByTime(2000);
  expect(wrong).toEqual(['bear holds: the ball']);
  w.act({ type: 'tap', id: 'thing-bath' });
  vi.advanceTimersByTime(2000);
  expect(wrong).toHaveLength(1);
});

it('a quick second tap does not lose the first wrong pick', () => {
  const { w, wrong } = watch(BEAR);
  w.act({ type: 'tap', id: 'thing-ball' });
  w.act({ type: 'tap', id: 'thing-boots' });
  w.act({ type: 'tap', id: 'thing-bath' });
  w.goal(true);
  vi.advanceTimersByTime(2000);
  expect(wrong).toEqual(['ball', 'boots']);
});

it('another answer that also meets the goal is not wrong', () => {
  const { w, wrong } = watch(BEAR);
  w.act({ type: 'tap', id: 'thing-ball' });
  w.goal(true);
  vi.advanceTimersByTime(2000);
  expect(wrong).toEqual([]);
});

it('one drag: dropped in the wrong place is a wrong pick; dropped nowhere is not', () => {
  const { w, wrong } = watch({ proof: [drag('#bear-0', '#bed-big'), wait], miss: [drag('#bear-0', '#bed-middle'), wait] });
  w.scene({ bears: 'on the rug' });
  w.act({ type: 'drop', id: 'bear-0', to: null });
  vi.advanceTimersByTime(2000);
  expect(wrong).toEqual([]);
  w.act({ type: 'drop', id: 'bear-0', to: 'bed-middle' });
  w.scene({ bears: 'the big bear is in the middle bed' });
  vi.advanceTimersByTime(2000);
  expect(wrong).toEqual(['bears: the big bear is in the middle bed']);
});

it('a miss the canvas reports itself counts once, not again for the same tap; so does a Check on a canvas that is not right', () => {
  const { w, wrong } = watch(BEAR);
  w.act({ type: 'tap', id: 'thing-ball' });
  w.said('the ball');
  vi.advanceTimersByTime(2000);
  w.missed();
  expect(wrong).toEqual(['the ball']);
  w.act({ type: 'tap', id: 'thing-bath' });
  w.missed();
  expect(wrong).toEqual(['the ball', 'pressed Check too soon']);
});

it('says when a wrong pick cannot be told, and never guesses there', () => {
  // Several taps in any order, and a free choice whose wrong play goes wrong another way.
  const beads = { proof: [click('#bead-0'), click('#bead-1')], miss: [click('#bead-0')] };
  const monster = { proof: [click('#nose-1'), click('#mouth-2')], miss: [click('#nose-1')] };
  for (const plays of [beads, monster]) {
    expect(tellsWrongPicks(plays)).toBe(false);
    const { w, wrong } = watch(plays);
    w.act({ type: 'tap', id: 'nose-3' });
    w.act({ type: 'tap', id: 'bead-2' });
    vi.advanceTimersByTime(2000);
    expect(wrong).toEqual([]);
  }
  expect(tellsWrongPicks(BEAR)).toBe(true);
});

it('nothing is recorded after the problem is gone', () => {
  const { w, wrong } = watch(BEAR);
  w.act({ type: 'tap', id: 'thing-ball' });
  w.stop();
  vi.advanceTimersByTime(2000);
  expect(wrong).toEqual([]);
});

it('counts the moves of the right play, and none for a drawn or spoken one', () => {
  expect(movesNeeded(BEAR.proof)).toBe(1);
  expect(movesNeeded([{ do: 'draw', target: '#page' }, wait])).toBe(0);
});

it('names a pick by the first fact that changed, only the new part of a list, or by the thing itself', () => {
  expect(pickWords({ onPlate: ['egg'] }, { onPlate: ['egg', 'boot'] }, 'x-1')).toBe('on plate: boot');
  expect(pickWords({ turning: 'yes', taps: 1 }, { turning: 'no', taps: 2 }, 'thing-ball')).toBe('ball');
  expect(pickWords(null, null, 'thing-2')).toBe('another one');
});
