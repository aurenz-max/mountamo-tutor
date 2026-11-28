import { describe, expect, it, vi } from 'vitest';

vi.mock('../../geminiClient', () => ({ ai: { models: { generateContent: vi.fn() } } }));

import { fillPlan, planProblems } from './studioPlan';
import { STUDIO_PLANS } from './plans';

describe('studio plans (the gate every plan passes)', () => {
  for (const plan of STUDIO_PLANS) {
    it(`${plan.id}: every problem fills with no problem found`, () => {
      expect(planProblems(plan)).toEqual([]);
    });

    it(`${plan.id}: every step ships its help and simplify levers on every problem`, () => {
      plan.problems.forEach((_, n) => {
        for (const item of fillPlan(plan, n, 1).data.challenges) expect((item.levers ?? []).map(l => l.kind).sort()).toEqual(['help', 'simplify']);
      });
    });
  }

  it('lever-lift: the predict key is worked out from the model, and differs across problems', () => {
    const plan = STUDIO_PLANS.find(p => p.id === 'lever-lift')!;
    const keys = plan.problems.map((_, n) => {
      const predict = fillPlan(plan, n, 1).data.challenges[1];
      return predict.options.find(o => o.id === predict.key)?.label;
    });
    expect(keys).toEqual(['4 blocks out', '6 blocks out', '3 blocks out', '5 blocks out']);
  });

  it('stream-settle and truck-trips: the predict keys differ across problems', () => {
    const keysOf = (id: string) => {
      const plan = STUDIO_PLANS.find(p => p.id === id)!;
      return plan.problems.map((_, n) => {
        const predict = fillPlan(plan, n, 1).data.challenges[1];
        return predict.options.find(o => o.id === predict.key)?.label;
      });
    };
    expect(keysOf('stream-settle')).toEqual(['Speed 5', 'Speed 7', 'Speed 4', 'Speed 6']);
    expect(keysOf('truck-trips')).toEqual(['3 trips', '4 trips', '5 trips', '6 trips']);
    // 11-23 plans: keys worked out by code (keyFrom on the model; `asks` on the rain graph), different on every problem.
    expect(keysOf('save-for-it')).toEqual(['5 weeks', '3 weeks', '6 weeks', '4 weeks']);
    expect(keysOf('pattern-steps')).toEqual(['Step 6', 'Step 7', 'Step 5', 'Step 3']);
    expect(keysOf('rain-graph')).toEqual(['7 inches', '9 inches', '4 inches', '8 inches']);
    // bus-stop: the change, never the count or the sum, which sit among the options.
    expect(keysOf('bus-stop')).toEqual(['4 riders', '7 riders', '2 riders', '5 riders']);
    expect(keysOf('snack-jar')).toEqual(['7 crackers', '2 crackers', '9 crackers', '6 crackers']);
    expect(keysOf('sticker-compare')).toEqual(['8 stickers', '13 stickers', '11 stickers', '9 stickers']);
    // ten-more-blocks: a hand-written key (no keyFrom on base ten), held here so a problem edit cannot move it.
    expect(keysOf('ten-more-blocks')).toEqual(['68', '81', '49', '90']);
    // trade-ten-ones: the rods after the trade; problem 3 has no trade, so 6 (not 7) is the key.
    expect(keysOf('trade-ten-ones')).toEqual(['7 rods', '8 rods', '6 rods', '9 rods']);
    // open-a-ten: loose ones before the take-away; problem 3 opens no rod, so 9 (not 19) is the key.
    expect(keysOf('open-a-ten')).toEqual(['13 ones', '10 ones', '9 ones', '14 ones']);
    // hundred-hops: every landing crosses a hundred, so the hundreds-kept option is always wrong.
    expect(keysOf('hundred-hops')).toEqual(['412', '610', '786', '391']);
    // five-minute-hand: hand-written keys (no keyFrom on a clock); 11:55 sits beside 12:55, the next-hour misread.
    expect(keysOf('five-minute-hand')).toEqual(['7:40', '6:05', '11:55', '9:20']);
    // end-time: every predict crosses the hour; 11:50 + 25 ends at 12:15, never 13:15.
    expect(keysOf('end-time')).toEqual(['10:10', '12:15', '4:15', '6:15']);
    // pay-the-price: the cents still needed; the four-coins-are-four-cents option sits among them.
    expect(keysOf('pay-the-price')).toEqual(['13 cents', '25 cents', '30 cents', '29 cents']);
    // picture-key: how many more by the key; the picture difference (4, 3.5, 2, 3) is always among the options.
    expect(keysOf('picture-key')).toEqual(['8 books', '7 books', '10 books', '30 books']);
    // split-the-tray: the whole tray from two parts; one part alone (the top) sits among the options.
    expect(keysOf('split-the-tray')).toEqual(['32 muffins', '56 muffins', '27 muffins', '42 muffins']);
    // tens-times: the product counted in tens; problem 4 (9 x 10) is the fact itself.
    expect(keysOf('tens-times')).toEqual(['18 tens', '8 tens', '30 tens', '9 tens']);
    // partial-rows: both partial products; the tens-and-unmultiplied-ones option (60 + 4 for 14 x 6) sits among them.
    expect(keysOf('partial-rows')).toEqual(['80 and 12', '210 and 7', '50 and 45', '60 and 24']);
    // every-rectangle: factor pairs counted once; the turned-twice count (6, 8, 12, 9) sits among the options.
    expect(keysOf('every-rectangle')).toEqual(['3 rectangles', '4 rectangles', '6 rectangles', '5 rectangles']);
  });
});
