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
  });
});
