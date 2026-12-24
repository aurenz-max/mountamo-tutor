/** A bare leg in red shorts, bent a little at the knee. One unit is about ten centimetres. */
import { Body } from '../../kit/flesh.mjs';
import { cuff, foot, footPaint, people } from '../../kit/human.mjs';

export function build() {
  const b = new Body(), T = (st, k = 0.15) => b.tube('leg', st, { k, steps: 9 });
  foot(b);
  T([[0.52, 1.05, 0, 0.26, 0.24], [0.5, 1.6, 0, 0.29, 0.28], [0.44, 2.5, 0, 0.42, 0.4], [0.3, 3.3, 0, 0.46, 0.43], [0.12, 4.05, 0, 0.42, 0.42], [0.08, 4.5, 0, 0.47, 0.46], [0.2, 5.3, 0, 0.6, 0.55], [0.32, 6.1, 0, 0.7, 0.62]]);
  T([[0.72, 1.9, 0, 0.12, 0.16], [0.78, 2.6, 0, 0.26, 0.3], [0.66, 3.2, 0, 0.27, 0.32], [0.42, 3.8, 0, 0.18, 0.24]], 0.2); // the calf
  T([[-0.24, 3.98, 0.02, 0.13, 0.22], [-0.27, 4.2, 0.02, 0.17, 0.24], [-0.24, 4.42, 0.02, 0.13, 0.22]], 0.16); // the kneecap
  cuff(b, 'cuff', (a, o, y) => { const k = (y - 5.7) / 1.7; return [0.32 + 0.1 * k + (0.86 - 0.02 * k + o * (y > 7.2 ? 2.5 : 1)) * Math.cos(a), y + 0.05 * Math.sin(a * 2), (0.78 + o * (y > 7.2 ? 2.5 : 1)) * Math.sin(a)]; }, { low: 5.6, high: 7.4, thick: 0.08 });
  return b;
}
export const mats = people('tan', { cloth: { color: '#a81e2a', gloss: 0.1 }, white: { color: '#c9ced6', gloss: 0.1 } });
export const paint = (name, u, up, side, p, body) => (name === 'cuff' ? [p[1] > 5.72 && p[1] < 5.84 ? 'white' : 'cloth', 1 + 0.05 * Math.sin(p[2] * 5 + p[1])] : footPaint(name, p, body) ?? 'skin');
export const creature = { view: { from: [-15, 7.5, 17], to: [-0.1, 3.6, 0], fov: 19.5, size: 900 }, fill: 0.2, build, mats, paint, base: 'skin', cell: 0.024 };
export { views } from './views.mjs';
