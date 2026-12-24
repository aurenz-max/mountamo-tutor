/** The back of a hand with painted nails and a cuff. */
import { Body } from '../../kit/flesh.mjs';
import { hand, cuff, people } from '../../kit/human.mjs';


const P = ([x, y, z]) => [-x, y, -z];
export function build() {
  const b = new Body(); hand(b, P);
  [[-0.33, 0.9, 0.66, 0.088, -0.17], [-0.115, 0.97, 0.86, 0.1, -0.045], [0.115, 0.98, 0.93, 0.103, 0.035], [0.335, 0.93, 0.83, 0.1, 0.13]].forEach(([x, y, l, r, lean], i) => { const at = (t, d) => { const c = 0.12 * t * t * l; return P([x + lean * t * l * 1.4, y + l * t - c * 0.2, 0.02 + c - r * d]); }, L = 0.17 / l; b.tube(`nail${i}`, [[...at(1.02 - L, 0.78), 0.022, r * 0.7], [...at(1.02, 0.72), 0.026, r * 0.78], [...at(1.02 + L * 0.8, 0.45), 0.02, r * 0.6]], { axis: [1, 0, 0], k: 0.004, steps: 6 }); });
  b.tube('nail4', [[...P([0.795, 0.93, 0.055]), 0.022, 0.075], [...P([0.86, 1.04, 0.05]), 0.026, 0.082], [...P([0.93, 1.17, 0.07]), 0.02, 0.06]], { axis: [1, 0, 0], k: 0.004, steps: 6 });
  for (const [x, y] of [[-0.33, 0.86], [-0.115, 0.95], [0.115, 0.96], [0.335, 0.89]]) b.tube('knuckle', [[...P([x, y, -0.065]), 0.07, 0.085]], { k: 0.09 });
  // The bottle the colour came from.
  const turn = (name, line) => b.loft(name, line.map(([r, y]) => Array.from({ length: 28 }, (_, j) => { const a = (j / 28) * 2 * Math.PI; return [1.12 + r * Math.cos(a), y, r * Math.sin(a)]; })), { cap: true });
  turn('polish', [[0.2, -0.93], [0.25, -0.9], [0.26, -0.6], [0.25, -0.42], [0.17, -0.33], [0.1, -0.3]]); turn('lid', [[0.12, -0.32], [0.125, -0.28], [0.09, 0.3], [0.05, 0.33]]);
  cuff(b, 'cuff', (a, o, y) => P([(0.27 + o) * Math.cos(a), y, (0.2 + o) * Math.sin(a)]), { low: -0.42, high: -0.95, thick: 0.08 });
  return b;
}
export const mats = people('tan', { cloth: { color: '#6a3fb0', gloss: 0.08 }, polish: { color: '#e01f78', gloss: 0.95 }, lid: { color: '#1b2030', gloss: 0.8 } });
export function paint(name, u, up, side, p) {
  if (name === 'cuff') return ['cloth', u > 0.3 && u < 0.36 ? 0.7 : 1];
  if (/nail/.test(name) || name === 'polish') return ['polish', 1];
  if (name === 'lid') return name;
  if (name === 'knuckle') return ['skin', 1 - 0.16 * Math.max(0, Math.sin(p[1] * 90))];
  if (/finger/.test(name)) return ['skin', 1 - 0.25 * [0.42, 0.72].reduce((s, q) => s + Math.exp(-(((u - q) / 0.014) ** 2)), 0)];
  return 'skin';
}
export const creature = { view: { from: [-1.4, 1.6, 9.6], to: [0.15, 0.5, 0], fov: 17.5, size: 900 }, floating: true, fill: 0.24, build, mats, paint, base: 'skin', cell: 0.012 };
