/**
 * Ten Frame's "how did you know?" (`bossExplain.ts`, USER 2026-12-27). Asked only where children really differ in
 * how they get the answer: a build or a quick look past four (count each, or see five and more), making ten, a teen
 * number, adding and taking away. Never on building three, where every child does the same thing. The frame's taps
 * do not show the way (any order fills the same boxes), so Ten Frame reads no `wayShown`: the child is asked.
 */
import type { BossExplain } from '../../../components/live-activity/bossExplain';
import { countWays, type CountWay } from '../../../service/math/howDidYouKnow';
import { thingsWord } from '../../../service/math/mathScenes';
import { numberWordFor } from './countingBoardDomain';
import { countersWord, teenTotalFor, type TenFrameItem } from './tenFrameDomain';

const WAYS: Partial<Record<TenFrameItem['kind'], CountWay[]>> = {
  build: ['five_and_more', 'counted_each'],
  subitize: ['saw_it', 'five_and_more', 'counted_each'],
  make_ten: ['empty_spaces', 'five_and_more', 'counted_on', 'counted_each'],
  build_teen: ['ten_and_more', 'counted_on', 'counted_each'],
  add: ['ten_and_more', 'five_and_more', 'counted_on', 'counted_each'],
  subtract: ['counted_back', 'saw_it', 'counted_each'],
};

/** Up to four, a child sees or counts and there is nothing else to say about it. */
const oneWay = (item: TenFrameItem) => (item.kind === 'build' || item.kind === 'subitize') && item.answer <= 4;

export const tenFrameExplain: BossExplain<TenFrameItem> = {
  ways: item => (oneWay(item) ? [] : countWays(WAYS[item.kind] ?? [], item.scene?.many ?? 'counters')),
  what: item => {
    const many = item.scene?.many ?? 'counters';
    switch (item.kind) {
      case 'make_ten': return `how many more make ${numberWordFor(item.capacity)}`;
      case 'add': return `how many ${many} there were altogether`;
      case 'subtract': return `how many ${many} were left`;
      case 'build_teen': return `how to make ${numberWordFor(teenTotalFor(item))}`;
      default: return `there were ${numberWordFor(item.answer)} ${item.scene ? thingsWord(item.scene, item.answer) : countersWord(item.answer)}`;
    }
  },
  // Counting every one is the first rung; the next is counting on from a group already known. So after "I counted",
  // the next build starts with five in the box, and the next add starts with its first number on the frame. A child
  // who already used five or counted on is left as they are.
  nextAfter: (way, _solved, next) => {
    if (way !== 'counted_each' || next.shown !== 0) return null;
    if (next.kind === 'build' && next.answer > 5 && next.pipStart == null && next.capacity >= 10) return { ...next, shown: 5, givenFive: true };
    if (next.kind === 'add' && next.addend1) return { ...next, shown: next.addend1 };
    return null;
  },
};
