/** NL-3: jump instructions and hints must not name a position the hops pass or land on. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GenerationContext } from '../generation/generationContext';

vi.mock('server-only', () => ({}));
vi.mock('../aiClient', () => ({ ai: { models: { generateContent: vi.fn() } } }));
import { ai } from '../aiClient';
import { generateNumberLine, jumpTextNamesEveryHop, jumpTextNamesPosition, stampPipTries } from './generate-number-line';
import { jumpMiss, plotMiss } from '../../primitives/visual-primitives/math/numberLineLevers';
import { numberLineHarnessInputs } from '../../primitives/visual-primitives/math/numberLineWorkspace';
import { validateNumberLineData } from '../../primitives/visual-primitives/math/numberLine.boss';
import type { NumberLineChallenge, NumberLineData, NumberLineOperation } from '../../primitives/visual-primitives/math/NumberLine';

const add = (startValue: number, changeValue: number) => ({ type: 'add' as const, startValue, changeValue, showJumpArc: false });
const sub = (startValue: number, changeValue: number) => ({ type: 'subtract' as const, startValue, changeValue, showJumpArc: false });

describe('jumpTextNamesEveryHop', () => {
  it('requires every hop size, since the line shows only the start (seen in real two-step draws)', () => {
    expect(jumpTextNamesEveryHop('Start at 18. Hop back 5, then from where you land take another hop to your final spot!', [sub(18, 5), add(13, 4)])).toBe(false);
    expect(jumpTextNamesEveryHop('Start at 18. Hop back 5, then hop forward four.', [sub(18, 5), add(13, 4)])).toBe(true);
    expect(jumpTextNamesEveryHop('Put your finger on 19. Take one big hop to the right!', [add(19, 1)])).toBe(true);
  });
});

describe('jumpTextNamesPosition', () => {
  it('flags counted sequences and landings seen in real draws, in digits or words', () => {
    expect(jumpTextNamesPosition('Start at 16 and count backward one hop at a time: 15, then 14.', [sub(16, 2)])).toBe(true);
    expect(jumpTextNamesPosition('Try counting backward one hop at a time: 17, 16... keep going until you have made all 4 hops!', [sub(18, 4)])).toBe(true);
    expect(jumpTextNamesPosition('Try counting backward one hop at a time from 15: fourteen, thirteen...', [sub(15, 4)])).toBe(true);
    expect(jumpTextNamesPosition('Land on 8, then hop back 2.', [add(5, 3), sub(8, 2)])).toBe(true);
  });
  it('allows the start, the hop sizes, and "one by one" phrasing', () => {
    expect(jumpTextNamesPosition('Put your finger on 6, then count backward 3 hops to the left one step at a time.', [sub(6, 3)])).toBe(false);
    expect(jumpTextNamesPosition('Let us start right at zero and make a big jump forward by counting two steps!', [add(0, 2)])).toBe(false);
    expect(jumpTextNamesPosition('Count each hop one by one as you move forward.', [add(4, 2)])).toBe(false);
    expect(jumpTextNamesPosition('Start at 5. Make the first jump, then jump again.', [add(5, 3), sub(8, 2)])).toBe(false);
  });
});

it('replaces a leaking LLM hint with the code template in the generated challenge', async () => {
  vi.mocked(ai.models.generateContent).mockImplementation(async (args: { contents: unknown }) => {
    const prompt = String(args.contents);
    const start = Number(/Start position: (\d+)/.exec(prompt)![1]);
    const [, op, size] = /Operation: (add|subtract) (\d+)/.exec(prompt)!;
    const next = op === 'add' ? start + 1 : start - 1;
    return { text: JSON.stringify({ title: 'Hops', description: 'Jumps.', instruction: `Start at ${start} and hop ${op === 'add' ? 'forward' : 'back'} ${size}.`,
      hint: `Count out loud: ${next}, then keep going.` }) } as never;
  });
  const ctx = { componentId: 'number-line', instanceId: 'nl3', topic: 'Add within 20', gradeLevel: 'elementary', gradeContext: 'elementary',
    grade: '1', objective: {}, scope: {} as GenerationContext['scope'], targetEvalMode: 'jump', supportTier: 'medium',
    raw: { targetEvalMode: 'jump', difficulty: 'medium', numberRange: { min: 0, max: 20 } } } as GenerationContext;
  const data = await generateNumberLine(ctx);
  expect(data.challenges).toHaveLength(4);
  // Only the third jump can be Pip's try (from the third on, every other one).
  expect([0, 1, 3].map(i => data.challenges![i].pipStart)).toEqual([undefined, undefined, undefined]);
  for (const c of data.challenges!) {
    const op = c.operations![0];
    const next = op.type === 'add' ? op.startValue + 1 : op.startValue - 1;
    // The first hop's position is named; it is allowed only when it equals the hop size (ambiguous, e.g. 5 - 4: "4").
    expect(c.hint).toBe(next === op.changeValue
      ? `Count out loud: ${next}, then keep going.`
      : `Count the hops one jump at a time, starting from ${op.startValue}.`);
    // The third jump is Pip's try (`stampPipTries`): its ask names Pip's try, from code.
    expect(c.instruction).toBe(c.pipStart === undefined
      ? `Start at ${op.startValue} and hop ${op.type === 'add' ? 'forward' : 'back'} ${op.changeValue}.`
      : `Pip tried this jump: start at ${op.startValue} and jump ${op.type === 'add' ? 'forward' : 'back'} ${op.changeValue}. Check where Pip landed and fix it.`);
    expect(jumpTextNamesPosition(c.hint, c.operations!)).toBe(false);
  }
});

// Block body: a function returned from beforeEach runs as teardown.
beforeEach(() => { vi.mocked(ai.models.generateContent).mockReset(); });

// USER 2026-12-27 (elevate the old number tools): Pip's tries, stamped in code after every gate.
describe('stampPipTries', () => {
  const plotItem = (i: number, t: number): NumberLineChallenge => ({ id: `p${i}`, type: 'plot_point', instruction: `Find ${t}.`, hint: '', targetValues: [t] });
  const jumpItem = (i: number, op: NumberLineOperation): NumberLineChallenge => ({ id: `j${i}`, type: 'show_jump',
    instruction: 'x', hint: '', startValue: op.startValue, operations: [op],
    targetValues: [op.type === 'add' ? op.startValue + op.changeValue : op.startValue - op.changeValue] });
  const lesson = (challenges: NumberLineChallenge[]): NumberLineData =>
    ({ title: 'Line', range: { min: 0, max: 20 }, numberType: 'integer', gradeBand: 'K-2', challenges });

  it("plot: from the third item, every other one is Pip's point one space short, then one past; the first two are the child's own", () => {
    const data = lesson([3, 9, 12, 5, 7, 14].map((t, i) => plotItem(i, t)));
    stampPipTries(data);
    expect(data.challenges!.map(c => c.pipStart)).toEqual([undefined, undefined, 11, undefined, 8, undefined]);
    expect(data.challenges![2].instruction).toBe("Pip tried to put a point at 12. Check Pip's point and fix it so it is at 12.");
    expect(plotMiss(data.challenges![2], [11], 1)).toBe('one_short');
    expect(() => validateNumberLineData(data)).not.toThrow();
  });

  it('jump: back is the wrong way, forward counts the start as hop 1; the ask names no landing', () => {
    const data = lesson([jumpItem(0, sub(9, 2)), jumpItem(1, add(4, 3)), jumpItem(2, sub(12, 4)), jumpItem(3, sub(7, 1)), jumpItem(4, add(6, 5))]);
    stampPipTries(data);
    const [, , back, , fwd] = data.challenges!;
    expect([back.pipStart, fwd.pipStart]).toEqual([16, 10]);
    expect(jumpMiss(back, [16])).toBe('wrong_direction');
    expect(jumpMiss(fwd, [10])).toBe('one_short');
    expect(back.instruction).toBe('Pip tried this jump: start at 12 and jump back 4. Check where Pip landed and fix it.');
    for (const c of [back, fwd]) {
      expect(jumpTextNamesPosition(c.instruction, c.operations!)).toBe(false);
      expect(jumpTextNamesEveryHop(c.instruction, c.operations!)).toBe(true);
    }
  });

  it("the harness plays a right fix and a fix one past the answer on Pip's items, and the line's own misses judge them", () => {
    const data = lesson([plotItem(0, 2), plotItem(1, 4), plotItem(2, 20), plotItem(3, 6), plotItem(4, 19),
      jumpItem(5, sub(9, 2)), jumpItem(6, add(1, 1)), jumpItem(7, sub(3, 2))]);
    stampPipTries(data);
    const [, , edge, , plot, , , back] = data.challenges!;
    // At the end of the line a fix past the answer would be off it, so that item stays the child's own.
    expect(edge.pipStart).toBeUndefined();
    expect([plot.pipStart, back.pipStart]).toEqual([18, 5]);
    expect(numberLineHarnessInputs(plot, true)).toEqual([{ type: 'place', value: 19 }, { type: 'check' }]);
    expect(numberLineHarnessInputs(plot, false)).toEqual([{ type: 'place', value: 20 }, { type: 'check' }]);
    expect(plotMiss(plot, [20], 1)).toBe('one_past');
    expect(numberLineHarnessInputs(back, true)).toEqual([{ type: 'place', value: 1 }, { type: 'check' }]);
    expect(numberLineHarnessInputs(back, false)).toEqual([{ type: 'place', value: 0 }, { type: 'check' }]);
    expect(jumpMiss(back, [0])).toBe('one_past');
  });

  it("skips Pip on a two-jump item and on a fraction or decimal line", () => {
    const two: NumberLineChallenge = { ...jumpItem(2, sub(9, 2)), operations: [sub(9, 2), add(7, 3)], targetValues: [7, 10] };
    const data = lesson([jumpItem(0, sub(9, 2)), jumpItem(1, sub(8, 2)), two]);
    stampPipTries(data);
    expect(two.pipStart).toBeUndefined();
    const dec = { ...lesson([0, 1, 2].map(i => plotItem(i, i + 3))), numberType: 'decimal' as const };
    stampPipTries(dec);
    expect(dec.challenges!.every(c => c.pipStart === undefined)).toBe(true);
  });
});
