/**
 * The curve of a function-sketch item, computed from the function's rule.
 *
 * The model used to write the curve as 20 y-values and the answer beside it, and the two disagreed (a "quadratic" with
 * uneven second differences, a maximum off the curve). It now writes one rule in x ("-(x - 2)^2 + 5") and code derives
 * the drawn points, the function family, every root and turning point, and which of two curves a question is about.
 *
 * The rule is model output, so it is never run as code: it is parsed, and only numbers, x, pi, e, + - * / ^ and the
 * functions in FUNCTIONS are accepted.
 */
import { parse, type MathNode } from 'mathjs';
import type { CurvePoint, FeatureMarker } from '../../primitives/visual-primitives/math/FunctionSketch';
import type { Family } from '../../primitives/visual-primitives/math/functionSketchWorkspace';

const FUNCTIONS = new Set(['sin', 'cos', 'tan', 'exp', 'log', 'ln', 'sqrt', 'abs']);
const OPERATORS = new Set(['+', '-', '*', '/', '^']);
const POINTS = 41;
const SCAN = 2000;

export interface CurveRule { at: (x: number) => number; family: Family }

const hasX = (node: MathNode): boolean => node.filter(n => n.type === 'SymbolNode' && (n as any).name === 'x').length > 0;

/** The family the rule belongs to, from its structure and, for polynomials, from its constant differences. */
function familyOfRule(node: MathNode, at: (x: number) => number): Family {
  const kinds = new Set<Family>();
  let polynomial = true;
  node.traverse((n: any) => {
    if (n.type === 'FunctionNode' && n.args.some(hasX)) {
      polynomial = false;
      if (/^(sin|cos|tan)$/.test(n.fn.name)) kinds.add('periodic');
      else if (/^(log|ln)$/.test(n.fn.name)) kinds.add('logarithmic');
      else if (n.fn.name === 'exp') kinds.add('exponential');
      else kinds.add('other');
    }
    if (n.type === 'OperatorNode' && n.op === '^' && hasX(n.args[1])) { polynomial = false; kinds.add(hasX(n.args[0]) ? 'other' : 'exponential'); }
    if (n.type === 'OperatorNode' && n.op === '^' && hasX(n.args[0]) && !hasX(n.args[1])) {
      const power = n.args[1].compile().evaluate({ pi: Math.PI, e: Math.E });
      if (!Number.isInteger(power) || power < 0) { polynomial = false; kinds.add('other'); }
    }
    if (n.type === 'OperatorNode' && n.op === '/' && hasX(n.args[1])) { polynomial = false; kinds.add('other'); }
  });
  if (!polynomial) return kinds.size === 1 ? Array.from(kinds)[0] : 'other';
  let values = Array.from({ length: 8 }, (_, i) => at(i - 3));
  const size = Math.max(1, ...values.map(Math.abs));
  let degree = 0;
  while (values.length > 1 && values.some(v => Math.abs(v - values[0]) > 1e-7 * size)) {
    values = values.slice(1).map((v, i) => v - values[i]);
    degree += 1;
  }
  return degree === 1 ? 'linear' : degree === 2 ? 'quadratic' : degree === 3 ? 'cubic' : degree > 3 ? 'polynomial' : 'other';
}

/** The rule as a function of x, or an error that says what in it cannot be used. */
export function curveRule(rule: unknown): CurveRule {
  const text = String(rule ?? '').trim().replace(/^(?:y|f\s*\(\s*x\s*\))\s*=\s*/i, '');
  if (!text || text.length > 160) throw new Error(`[FunctionSketch] no usable rule "${text}"`);
  const node = parse(text);
  node.traverse((n: any, path: string) => {
    const ok = n.type === 'ConstantNode' ? typeof n.value === 'number'
      : n.type === 'ParenthesisNode' ? true
      : n.type === 'OperatorNode' ? OPERATORS.has(n.op)
      : n.type === 'FunctionNode' ? n.fn?.type === 'SymbolNode' && FUNCTIONS.has(n.fn.name) && n.args.length === 1
      : n.type === 'SymbolNode' ? ['x', 'pi', 'e'].includes(n.name) || (path === 'fn' && FUNCTIONS.has(n.name))
      : false;
    if (!ok) throw new Error(`[FunctionSketch] rule "${text}" uses ${n.type} "${n.name ?? n.op ?? n}"`);
  });
  if (!hasX(node)) throw new Error(`[FunctionSketch] rule "${text}" has no x`);
  const code = node.compile();
  const at = (x: number): number => {
    const y = code.evaluate({ x, pi: Math.PI, e: Math.E, ln: Math.log, log: Math.log });
    return typeof y === 'number' && Number.isFinite(y) ? y : NaN;
  };
  return { at, family: familyOfRule(node, at) };
}

export interface Axes { xMin: number; xMax: number; yMin: number; yMax: number }

/** The drawn axes: the model's, with y stretched so the whole curve is inside. Refused when they hold no curve. */
export function axesFor(data: Record<string, unknown>, rules: readonly CurveRule[]): Axes {
  const [xMin, xMax] = [Number(data.xMin), Number(data.xMax)];
  let [yMin, yMax] = [Number(data.yMin), Number(data.yMax)];
  if (![xMin, xMax, yMin, yMax].every(Number.isFinite) || xMin >= xMax || yMin >= yMax) throw new Error('[FunctionSketch] bad axes');
  for (const rule of rules) {
    const ys = sample(rule, xMin, xMax).map(p => p.y);
    // A little room past the curve's own limit, so an end point does not sit on the frame.
    const pad = 0.05 * (Math.max(...ys) - Math.min(...ys));
    if (Math.min(...ys) < yMin) yMin = Math.floor(Math.min(...ys) - pad);
    if (Math.max(...ys) > yMax) yMax = Math.ceil(Math.max(...ys) + pad);
    if (Math.max(...ys) - Math.min(...ys) < 0.15 * (yMax - yMin)) throw new Error('[FunctionSketch] the curve is too flat on these axes to read');
  }
  return { xMin, xMax, yMin, yMax };
}

/** The points drawn for the rule. A rule with no value over more than a tenth of the range (ln x below 0) is refused. */
export function sample(rule: CurveRule, xMin: number, xMax: number): CurvePoint[] {
  const points = Array.from({ length: POINTS }, (_, i) => {
    const x = xMin + (i / (POINTS - 1)) * (xMax - xMin);
    return { x, y: rule.at(x) };
  }).filter(p => Number.isFinite(p.y));
  if (points.length < 0.9 * POINTS) throw new Error('[FunctionSketch] the rule has no value over part of the x range');
  return points;
}

export interface TrueFeature { type: 'root' | 'maximum' | 'minimum' | 'y-intercept'; x: number; y: number }

const place = (n: number) => Math.round(n * 1e4) / 1e4 + 0;

/** Every turning point, root and y-intercept of the rule between xMin and xMax. An end of the range is never a turning point. */
export function trueFeatures(rule: CurveRule, axes: Axes): TrueFeature[] {
  const { xMin, xMax } = axes;
  const h = (xMax - xMin) / SCAN;
  const zero = 1e-6 * (axes.yMax - axes.yMin);
  const ys = Array.from({ length: SCAN + 1 }, (_, i) => rule.at(xMin + i * h));
  const out: TrueFeature[] = [];
  const near = (x: number) => (f: TrueFeature) => Math.abs(f.x - x) < 3 * h;
  for (let i = 1; i < SCAN; i++) {
    const [a, b, c] = [ys[i - 1], ys[i], ys[i + 1]];
    const type = b > a && b >= c ? 'maximum' : b < a && b <= c ? 'minimum' : null;
    if (!type) continue;
    // The turn sits between samples: narrow it by thirds.
    let [lo, hi] = [xMin + (i - 1) * h, xMin + (i + 1) * h];
    for (let k = 0; k < 40; k++) {
      const [m1, m2] = [lo + (hi - lo) / 3, hi - (hi - lo) / 3];
      if (type === 'maximum' ? rule.at(m1) < rule.at(m2) : rule.at(m1) > rule.at(m2)) lo = m1; else hi = m2;
    }
    const x = (lo + hi) / 2;
    if (!out.some(near(x))) out.push({ type, x, y: rule.at(x) });
  }
  // Four places: 2 rather than 1.99999998, in the key and in anything that prints it.
  for (const f of out) { f.x = place(f.x); f.y = place(rule.at(f.x)); }
  const turns = [...out];
  const addRoot = (at: number) => { const x = place(at); if (!out.some(f => f.type === 'root' && near(x)(f))) out.push({ type: 'root', x, y: 0 }); };
  for (let i = 0; i <= SCAN; i++) {
    if (Math.abs(ys[i]) <= zero) { addRoot(xMin + i * h); continue; }
    if (i === 0 || Math.abs(ys[i - 1]) <= zero || !(ys[i - 1] * ys[i] < 0)) continue;
    let [lo, hi] = [xMin + (i - 1) * h, xMin + i * h];
    for (let k = 0; k < 50; k++) {
      const mid = (lo + hi) / 2;
      if (rule.at(lo) * rule.at(mid) <= 0) hi = mid; else lo = mid;
    }
    // A jump across zero (tan x) is not a root.
    if (Math.abs(rule.at((lo + hi) / 2)) < 0.01 * (axes.yMax - axes.yMin)) addRoot((lo + hi) / 2);
  }
  for (const t of turns) if (Math.abs(t.y) <= zero) addRoot(t.x);
  if (xMin <= 0 && xMax >= 0 && Number.isFinite(rule.at(0))) out.push({ type: 'y-intercept', x: 0, y: place(rule.at(0)) });
  return out;
}

/** The most features one graph asks for: past this (a long wave) the item is refused. */
const MAX_FEATURES = 6;

/**
 * The features an identify item asks for: every one the curve really has of each type the model named, at its computed
 * place. The model's wording is kept as the label when it was about that point. Two features on one spot (a vertex on
 * the y-axis) count once, because one tap cannot mean both.
 */
export function keyedFeatures(named: readonly FeatureMarker[], rule: CurveRule, axes: Axes): FeatureMarker[] {
  const xRange = axes.xMax - axes.xMin, yRange = axes.yMax - axes.yMin;
  const types = new Set(named.map(f => f.type));
  const out: FeatureMarker[] = [];
  for (const t of trueFeatures(rule, axes)) {
    if (!types.has(t.type)) continue;
    if (out.some(f => Math.hypot((f.x - t.x) / xRange, (f.y - t.y) / yRange) < 0.05)) continue;
    const said = named.find(f => f.type === t.type && Math.abs(f.x - t.x) <= 0.05 * xRange);
    out.push({ type: t.type, x: t.x, y: t.y, label: said?.label ?? t.type, tolerance: xRange * 0.06 });
  }
  if (out.length > MAX_FEATURES) throw new Error(`[FunctionSketch] the graph has ${out.length} features to find`);
  return out;
}

/** What a compare-functions question asks about, so code can work out which curve is right. */
export const COMPARE_PROPERTIES = ['family', 'greater_value_at_x', 'greater_maximum', 'lower_minimum', 'more_roots'] as const;
export type CompareProperty = typeof COMPARE_PROPERTIES[number];

/** The curve the property picks, or null when neither clearly wins. */
export function comparedCurve(property: unknown, a: CurveRule, b: CurveRule, axes: Axes,
  ask: { x?: unknown; family?: Family }): 'A' | 'B' | null {
  const clear = 0.05 * (axes.yMax - axes.yMin);
  const pick = (va: number, vb: number, gap: number) => (va - vb >= gap ? 'A' : vb - va >= gap ? 'B' : null);
  const extreme = (r: CurveRule, type: TrueFeature['type']) => trueFeatures(r, axes).filter(f => f.type === type).map(f => f.y);
  switch (property as CompareProperty) {
    case 'family':
      if (!ask.family || ask.family === 'other' || (a.family === ask.family) === (b.family === ask.family)) return null;
      return a.family === ask.family ? 'A' : 'B';
    case 'greater_value_at_x': {
      const x = Number(ask.x);
      return x >= axes.xMin && x <= axes.xMax ? pick(a.at(x), b.at(x), clear) : null;
    }
    case 'greater_maximum': {
      const [ma, mb] = [extreme(a, 'maximum'), extreme(b, 'maximum')];
      return ma.length && mb.length ? pick(Math.max(...ma), Math.max(...mb), clear) : null;
    }
    case 'lower_minimum': {
      const [ma, mb] = [extreme(a, 'minimum'), extreme(b, 'minimum')];
      return ma.length && mb.length ? pick(-Math.min(...ma), -Math.min(...mb), clear) : null;
    }
    case 'more_roots': return pick(extreme(a, 'root').length, extreme(b, 'root').length, 1);
    default: return null;
  }
}

/** Whether the printed LaTeX is the same function as the rule. Notation this cannot read is left alone. */
export function expressionContradicts(latex: unknown, rule: CurveRule, axes: Axes): boolean {
  let s = String(latex ?? '').replace(/\$/g, '').replace(/^[^=]*=/, '').replace(/\\left|\\right|\\[,;! ]/g, '')
    .replace(/\\cdot|\\times/g, '*').replace(/\\pi/g, ' pi ').replace(/\\(sin|cos|tan|ln|log|exp)/g, ' $1 ');
  for (let k = 0; k < 4; k++) s = s.replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, '(($1)/($2))').replace(/\\sqrt\{([^{}]*)\}/g, ' sqrt($1)');
  s = s.replace(/\|([^|]*)\|/g, ' abs($1)').replace(/\{/g, '(').replace(/\}/g, ')')
    .replace(/(?<![a-z])[a-df-z](?![a-z])/gi, ' x ');
  let said: CurveRule;
  try { said = curveRule(s); } catch { return false; }
  return sample(rule, axes.xMin, axes.xMax).some(p => {
    const y = said.at(p.x);
    return Number.isFinite(y) && Math.abs(y - p.y) > 0.03 * (axes.yMax - axes.yMin);
  });
}
