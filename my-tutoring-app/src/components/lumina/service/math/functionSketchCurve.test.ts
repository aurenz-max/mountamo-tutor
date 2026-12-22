import { describe, expect, it } from 'vitest';
import { axesFor, comparedCurve, curveRule, expressionContradicts, keyedFeatures, sample, trueFeatures } from './functionSketchCurve';

const AXES = { xMin: -10, xMax: 10, yMin: -10, yMax: 10 };
const places = (rule: string, axes = AXES) =>
  trueFeatures(curveRule(rule), axes).map(f => `${f.type} ${f.x.toFixed(2)} ${f.y.toFixed(2)}`.replace(/-0\.00/g, '0.00'));

describe('function-sketch curve from its rule', () => {
  it.each([
    ['2 * x + 1', 'linear'], ['-(x - 2)^2 + 5', 'quadratic'], ['(x - 1) * (x + 3)', 'quadratic'], ['x^3 - 3x', 'cubic'],
    ['x^4 - 2x^2', 'polynomial'], ['100 * 1.26^x', 'exponential'], ['3 * exp(-x)', 'exponential'], ['2 ln(x + 11)', 'logarithmic'],
    ['3 * sin(x) + 1', 'periodic'], ['abs(x - 2)', 'other'], ['1 / x', 'other'], ['x + sin(x) * 2^x', 'other'],
  ])('%s is %s', (rule, family) => expect(curveRule(rule).family).toBe(family));

  it('takes only arithmetic in x', () => {
    for (const bad of ['', '5', 'x + y', 'import("fs")', 'x.constructor', 'f(x) = g(x)', 'x; x', '[x, 1]', 'random() * x']) {
      expect(() => curveRule(bad), bad).toThrow();
    }
  });

  it('finds every turning point, root and y-intercept, and never an end of the range', () => {
    expect(places('-(x - 2)^2 + 4')).toEqual(['maximum 2.00 4.00', 'root 0.00 0.00', 'root 4.00 0.00', 'y-intercept 0.00 0.00']);
    expect(places('x^3 - 3x', { ...AXES, xMin: -3, xMax: 3 })).toEqual(
      ['maximum -1.00 2.00', 'minimum 1.00 -2.00', 'root -1.73 0.00', 'root 0.00 0.00', 'root 1.73 0.00', 'y-intercept 0.00 0.00']);
    expect(places('2^x')).toEqual(['y-intercept 0.00 1.00']);
    expect(places('(x - 3)^2')).toContain('root 3.00 0.00');
  });

  it('moves a named feature onto the curve, adds one the model missed, and drops one the curve does not have', () => {
    const named = [{ type: 'root' as const, x: 1.3, y: 0, label: 'left root', tolerance: 1 }, { type: 'minimum' as const, x: 9, y: 0, label: 'low', tolerance: 1 }];
    const kept = keyedFeatures(named, curveRule('-(x - 3)^2 + 4'), AXES);
    expect(kept.map(f => [f.type, Number(f.x.toFixed(2)), f.label])).toEqual([['root', 1, 'left root'], ['root', 5, 'root']]);
  });

  it('stretches y so the curve is inside, and refuses a rule with no value there', () => {
    const a = axesFor({ ...AXES }, [curveRule('x^2')]);
    expect(a.yMax).toBeGreaterThan(100);
    expect(() => sample(curveRule('ln(x)'), -10, 10)).toThrow(/no value/);
    expect(() => axesFor({ ...AXES }, [curveRule('0.01 * x')])).toThrow(/too flat/);
  });

  it('works out which curve a question is about, or that neither clearly wins', () => {
    const line = curveRule('10 + 9x'), grow = curveRule('10 * 1.26^x');
    const axes = { xMin: 0, xMax: 10, yMin: 0, yMax: 110 };
    expect(comparedCurve('family', line, grow, axes, { family: 'exponential' })).toBe('B');
    expect(comparedCurve('family', grow, grow, axes, { family: 'exponential' })).toBeNull();
    expect(comparedCurve('greater_value_at_x', line, grow, axes, { x: 5 })).toBe('A');
    expect(comparedCurve('greater_value_at_x', line, grow, axes, { x: 0 })).toBeNull();
    expect(comparedCurve('greater_maximum', curveRule('5 - x^2'), curveRule('9 - x^2'), AXES, {})).toBe('B');
    expect(comparedCurve('steeper', line, grow, axes, {})).toBeNull();
  });

  it('refuses a printed formula that is another function, and leaves notation it cannot read alone', () => {
    const r = curveRule('-4.9 * x^2 + 20 * x');
    expect(expressionContradicts('h(t) = -4.9t^2 + 20t', r, { xMin: 0, xMax: 4, yMin: 0, yMax: 22 })).toBe(false);
    expect(expressionContradicts('h(t) = -4.9t^2 + 10t', r, { xMin: 0, xMax: 4, yMin: 0, yMax: 22 })).toBe(true);
    expect(expressionContradicts('y = \\frac{1}{2}(x - 1)^{2}', curveRule('(x - 1)^2 / 2'), AXES)).toBe(false);
    expect(expressionContradicts('y = 3\\sin\\left(2x\\right)', curveRule('3 sin(2x)'), AXES)).toBe(false);
    expect(expressionContradicts('\\begin{cases} x \\end{cases}', r, AXES)).toBe(false);
  });
});
