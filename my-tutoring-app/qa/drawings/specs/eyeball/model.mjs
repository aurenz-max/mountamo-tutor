/** A whole eye, taken out so its back shows. It looks to the left. Centimetres: 2.4 across. */
import { Body } from '../../kit/flesh.mjs';

const R = 1.2;
export function build() {
  const b = new Body(), T = (name, st, k = 0.06, axis) => b.tube(name, st, { k, steps: 10, ...(axis ? { axis } : {}) });
  T('ball', [[-0.02, 0, 0, R, R], [0.02, 0, 0, R, R]]);
  T('window', [[-0.72, 0, 0, 0.62, 0.62], [-0.7, 0, 0, 0.62, 0.62]], 0.05); // the clear bulge at the front
  T('nerve', [[1.05, -0.08, 0, 0.26, 0.26], [1.6, -0.14, 0, 0.22, 0.22], [2.2, -0.26, 0, 0.21, 0.21], [2.7, -0.42, 0, 0.21, 0.21]], 0.1);
  // Flat muscles hold on near the front and run to the back.
  for (const [y, z] of [[1, 0], [-1, 0], [0, 1]]) {
    const on = (x, q) => [x, y * q - 0.05, z * q], st = [[-0.42, 1.14], [0.05, 1.23], [0.55, 1.12], [1.1, 0.82], [1.7, 0.5], [2.3, 0.34]];
    T('muscle', st.map(([x, q], i) => [...on(x, q), 0.075 + 0.05 * Math.sin(Math.min(1, i / 4) * Math.PI), [0.3, 0.34, 0.32, 0.26, 0.17, 0.1][i]]), 0.03, y ? [0, 0, 1] : [0, 1, 0]);
  }
  return b;
}
export const ring = (p) => Math.hypot(p[1], p[2]);
export const mats = { white: { color: '#dfe3e8', gloss: 0.85 }, iris: { color: '#3f86c9', gloss: 0.8 }, rim: { color: '#1f3f6b', gloss: 0.8 }, pupil: { color: '#0b0f16', gloss: 0.95 }, nerve: { color: '#e0b45c', gloss: 0.4 }, muscle: { color: '#c4574d', gloss: 0.45 } };
export const paint = (name, u, up, side, p) => {
  if (name === 'nerve') return 'nerve';
  if (name === 'muscle') return ['muscle', 0.9 + 0.16 * Math.sin((Math.abs(p[1]) > Math.abs(p[2]) ? p[2] : p[1]) * 70)];
  const r = ring(p);
  if (p[0] < -0.6 && r < 0.62) return r < 0.24 ? 'pupil' : r > 0.55 ? 'rim' : ['iris', 0.92 + 0.22 * Math.sin(Math.atan2(p[1], p[2]) * 34)];
  return 'white';
};
export const creature = { view: { from: [-6.2, 2.4, 9], to: [0.55, -0.08, 0], fov: 19, size: 800 }, floating: true, fill: 0.42, build, mats, paint, base: 'white', cell: 0.02 };
export { views } from './views.mjs';
