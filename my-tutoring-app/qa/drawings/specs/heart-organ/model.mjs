/** A real heart, seen from the front, so its left side is on the child's right. Centimetres: it is about as big as a fist. */
import { Body } from '../../kit/flesh.mjs';

export function build() {
  const b = new Body(), T = (name, st, k = 0.5) => b.tube(name, st, { k, steps: 8 });
  // The two pumping rooms lean to the child's right and meet in a blunt point. The right one lies in front.
  T('left room', [[1.3, 1.9, -0.7, 2.0, 2.1], [2.0, 0.0, -0.4, 2.3, 2.3], [2.5, -2.2, 0, 1.7, 1.7], [2.7, -3.9, 0.2, 0.7, 0.8]], 0.7);
  T('right room', [[-1.2, 1.7, 0.3, 1.8, 1.7], [-0.6, -0.3, 0.7, 2.2, 1.7], [0.7, -2.0, 0.8, 1.6, 1.3], [1.9, -3.4, 0.6, 0.6, 0.7]], 0.6);
  // The two filling rooms sit on top.
  T('right top', [[-2.5, 2.9, -0.4, 1.3, 1.5], [-2.9, 1.5, -0.3, 1.5, 1.6], [-2.6, 0.2, -0.2, 0.9, 1.1]], 0.35);
  T('left top', [[2.4, 3.0, -0.7, 0.9, 1.1], [3.4, 2.4, -0.4, 0.8, 0.8]], 0.3);
  // The big tube arches over; three smaller ones leave its top.
  T('aorta', [[-0.4, 2.4, -0.3, 1.05, 1.05], [-0.9, 4.4, -0.4, 1.05, 1.05], [-0.2, 6.0, -0.9, 1.02, 1.02], [1.3, 6.4, -1.5, 0.98, 0.98], [2.4, 5.5, -2.1, 0.92, 0.92], [2.6, 3.6, -2.4, 0.86, 0.86]], 0.2);
  for (const [x, y, z, dx] of [[-0.5, 6.2, -0.9, -0.5], [0.6, 6.7, -1.2, 0], [1.6, 6.6, -1.6, 0.45]]) T('aorta', [[x, y, z, 0.42, 0.42], [x + dx * 0.5, y + 1.1, z, 0.36, 0.36], [x + dx, y + 2.0, z, 0.35, 0.35]], 0.2);
  // The tube to the lungs leaves the right side, crosses in front and splits in two.
  T('lung tube', [[0.2, 1.6, 0.9, 1.0, 0.9], [0.7, 3.2, 0.7, 0.98, 0.9], [1.4, 4.4, 0.0, 0.9, 0.85], [2.6, 5.0, -0.7, 0.75, 0.75], [4.2, 5.2, -1.1, 0.6, 0.6]], 0.2);
  T('lung tube', [[-2.2, 4.6, -1.7, 0.55, 0.55], [-3.7, 4.8, -1.8, 0.5, 0.5]], 0.2);
  // Two tubes bring used blood back.
  T('return tube', [[-2.7, 3.2, -0.6, 0.85, 0.85], [-2.6, 5.4, -0.8, 0.78, 0.78], [-2.5, 7.6, -1.0, 0.75, 0.75]], 0.2);
  T('return tube', [[-2.6, 0.2, -0.7, 0.85, 0.85], [-2.5, -1.4, -1.0, 0.8, 0.8], [-2.4, -2.9, -1.1, 0.78, 0.78]], 0.2);
  return b;
}
export const mats = { muscle: { color: '#c0554a', gloss: 0.6 }, soft: { color: '#cf7466', gloss: 0.6 }, red: { color: '#d8453c', gloss: 0.55 }, blue: { color: '#4b78c8', gloss: 0.55 }, line: { color: '#e0a06a', gloss: 0.5 } };
export const paint = (name, u, up, side, p) => {
  if (name === 'aorta') return 'red';
  if (/tube/.test(name)) return 'blue';
  if (/top/.test(name)) return 'soft';
  // The small vessels that feed the heart itself run down the join of its two sides.
  const x = p[0] - (0.75 + 0.33 * (1.5 - p[1]) + 0.12 * Math.sin(p[1] * 3)), twig = Math.min(...[[0.6, 1], [-0.7, -1], [-1.8, 1]].map(([y, s]) => (x * s > 0 && x * s < 1.7 ? Math.abs(p[1] - y + Math.abs(x) * 0.7 + 0.1 * Math.sin(x * 5)) : 9)));
  return p[2] > 0 && p[1] < 1.6 && p[1] > -3.4 && Math.min(Math.abs(x), twig * 1.5) < 0.11 ? 'line' : 'muscle';
};
export const creature = { view: { from: [-3, 4, 40], to: [0.4, 2.1, 0], fov: 21, size: 800 }, floating: true, fill: 0.42, build, mats, paint, base: 'muscle', cell: 0.07 };
export { views } from './views.mjs';
