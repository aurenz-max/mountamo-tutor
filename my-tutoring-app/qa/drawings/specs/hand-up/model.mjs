/** A hand pointing up, its palm side to the child. One unit is about nine centimetres. */
import { Body } from '../../kit/flesh.mjs';
import { cuff, people } from '../../kit/human.mjs';

export function pointing(P = (p) => p) {
  const b = new Body(), T = (name, st, q) => b.tube(name, st.map(([x, y, z, r, w]) => [...P([x, y, z]), r, w]), { axis: [1, 0, 0], steps: 7, k: 0.06, ...q });
  T('palm', [[0, -0.75, 0, 0.17, 0.235], [0, -0.3, 0, 0.155, 0.225], [0, 0.0, 0, 0.16, 0.25], [0, 0.25, 0, 0.17, 0.37], [0, 0.6, 0, 0.16, 0.43], [0, 0.86, 0, 0.13, 0.42]], { k: 0.1 });
  T('finger0', [[0.32, 0.85, 0.02, 0.115, 0.12], [0.33, 1.2, 0.02, 0.112, 0.115], [0.335, 1.5, 0.02, 0.1, 0.108], [0.34, 1.78, 0.02, 0.094, 0.1], [0.34, 1.93, 0.02, 0.07, 0.078]], { k: 0.05 });
  // Three fingers fold down onto the palm, and the thumb lies across them.
  [[0.105, 0.98], [-0.11, 0.95], [-0.31, 0.87]].forEach(([x, y], i) => { const r = 0.112 - 0.009 * i; T(`fold${i}`, [[x, y - 0.1, 0.02, r, r], [x, y + 0.03, 0.12, r, r], [x, y - 0.02, 0.28, r, r], [x, y - 0.2, 0.36, r * 0.98, r * 0.98], [x, y - 0.42, 0.33, r * 0.92, r * 0.94], [x + 0.01, y - 0.54, 0.25, r * 0.8, r * 0.8]], { k: 0.012 }); });
  T('thumb', [[0.3, 0.12, 0.08, 0.16, 0.16], [0.45, 0.34, 0.2, 0.14, 0.14], [0.36, 0.55, 0.38, 0.115, 0.115], [0.14, 0.62, 0.5, 0.108, 0.108], [-0.03, 0.63, 0.5, 0.08, 0.08]], { k: 0.02 });
  cuff(b, 'cuff', (a, o, y) => P([(0.27 + o) * Math.cos(a), y, (0.2 + o) * Math.sin(a)]), { low: -0.42, high: -0.95, thick: 0.08 });
  return b;
}
export const build = () => pointing();
export const mats = people('light', { cloth: { color: '#1c56a8', gloss: 0.08 } });
export function paint(name, u) {
  if (name === 'cuff') return ['cloth', u > 0.3 && u < 0.36 ? 0.7 : 1];
  if (name === 'finger0') return ['skin', 1 - 0.3 * [0.42, 0.7].reduce((s, q) => s + Math.exp(-(((u - q) / 0.012) ** 2)), 0)];
  return ['skin', /fold/.test(name) ? 0.96 : 1];
}
export const creature = { view: { from: [-1.4, 1.4, 9.6], to: [0.05, 0.5, 0], fov: 17.5, size: 900 }, floating: true, fill: 0.24, build, mats, paint, base: 'skin', cell: 0.014 };
