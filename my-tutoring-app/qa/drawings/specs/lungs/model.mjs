/** Two lungs and the windpipe from the front, so the right lung is on the child's left. Centimetres. */
import { Body } from '../../kit/flesh.mjs';

export function build() {
  const b = new Body(), T = (name, st, k = 0.8) => b.tube(name, st, { k, steps: 8 });
  // The right lung has three parts. The left has two, and a dip where the heart lies.
  T('right lung', [[-4.0, 9.6, 0, 1.5, 1.9], [-4.9, 7.0, 0, 2.7, 3.2], [-5.6, 3.6, 0, 3.4, 4.0], [-6.0, 0.0, 0, 3.8, 4.3], [-6.3, -3.0, -0.2, 3.7, 4.0]]);
  T('right lung', [[-3.7, -4.2, -0.3, 1.2, 2.2], [-6.6, -5.0, -0.4, 1.6, 3.2], [-9.0, -6.6, -0.6, 0.9, 2.0]], 1.6);
  T('left lung', [[4.0, 9.6, 0, 1.5, 1.9], [4.9, 7.0, 0, 2.7, 3.2], [5.7, 3.6, 0, 3.2, 4.0], [6.5, 0.0, 0, 3.0, 4.2], [6.9, -3.0, -0.2, 3.1, 3.9]]);
  T('left lung', [[4.6, -4.4, -0.3, 1.1, 2.0], [7.0, -5.1, -0.4, 1.6, 3.2], [9.2, -6.6, -0.6, 0.9, 2.0]], 1.6);
  b.tube('dip', [[2.3, 0.6, 3.4, 1.9, 2.6], [2.9, -2.0, 3.4, 2.3, 2.6]], { cut: true, k: 0.9, steps: 6 });
  T('pipe', [[0, 14.6, 0.4, 1.0, 1.0], [0, 11.0, 0.3, 0.95, 0.95], [0, 7.4, 0.2, 0.95, 0.95]], 0.2);
  for (const s of [-1, 1]) T('pipe', [[0, 7.5, 0.2, 0.85, 0.85], [s * 1.6, 6.0, 0.2, 0.75, 0.75], [s * 3.4, 4.9, 0, 0.6, 0.6]], 0.3);
  for (let i = 0; i < 9; i++) T('ring', [[-0.95, 14.2 - i * 0.74, 0.65, 0.17, 0.3], [0, 14.2 - i * 0.74, 1.35, 0.17, 0.12], [0.95, 14.2 - i * 0.74, 0.65, 0.17, 0.3]], 0.12);
  // The muscle you breathe with is a thin dome under them.
  T('dome', [[-10.4, -8.6, -0.6, 0.35, 2.4], [-6.2, -6.9, -0.6, 0.4, 4.2], [0, -7.4, -0.6, 0.4, 4.4], [6.4, -7.0, -0.6, 0.4, 4.2], [10.6, -8.6, -0.6, 0.35, 2.4]], 0.2);
  return b;
}
/** The lines between the parts of each lung. */
const seam = (p) => Math.min(Math.abs(p[1] - (0.6 - 0.55 * (Math.abs(p[0]) - 5))), p[0] < 0 ? (p[0] > -8.2 ? Math.abs(p[1] - 2.7 - 0.05 * p[0]) : 9) : 9);
export const mats = { lung: { color: '#dd8f8d', gloss: 0.5 }, line: { color: '#a9565b', gloss: 0.4 }, pipe: { color: '#d9c9ab', gloss: 0.5 }, ring: { color: '#ece4d2', gloss: 0.6 }, dome: { color: '#b9514b', gloss: 0.45 } };
export const paint = (name, u, up, side, p) => (/lung|dip/.test(name) ? (p[2] > 0 && seam(p) < 0.13 ? 'line' : 'lung') : name);
export const creature = { view: { from: [-5, 8, 90], to: [0, 2.7, 0], fov: 17.5, size: 800 }, floating: true, fill: 0.42, build, mats, paint, base: 'lung', cell: 0.15 };
export { views } from './views.mjs';
