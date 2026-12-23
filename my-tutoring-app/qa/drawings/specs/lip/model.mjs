/** A pair of lips, closed and smiling a little. One unit is about two and a half centimetres. */
import { Body } from '../../kit/flesh.mjs';

export function build() {
  const b = new Body(), T = (name, st, q) => b.tube(name, st, { axis: [0, 0, 1], steps: 9, k: 0.02, ...q }), bow = (x) => -0.34 * x * x;
  // The upper lip dips in the middle, and the lower lip is fuller.
  T('upper', [[-1.12, 0.17, 0, 0.02, 0.03], [-0.85, 0.15, 0, 0.09, 0.1], [-0.5, 0.17, 0, 0.16, 0.17], [-0.17, 0.2, 0, 0.19, 0.2], [0, 0.15, 0, 0.15, 0.2], [0.17, 0.2, 0, 0.19, 0.2], [0.5, 0.17, 0, 0.16, 0.17], [0.85, 0.15, 0, 0.09, 0.1], [1.12, 0.17, 0, 0.02, 0.03]].map(([x, y, , r, w]) => [x, y, bow(x), r, w]));
  T('lower', [[-1.08, 0.14, 0, 0.02, 0.03], [-0.8, 0.02, 0, 0.09, 0.11], [-0.45, -0.13, 0, 0.18, 0.21], [-0.16, -0.2, 0, 0.215, 0.25], [0.16, -0.2, 0, 0.215, 0.25], [0.45, -0.13, 0, 0.18, 0.21], [0.8, 0.02, 0, 0.09, 0.11], [1.08, 0.14, 0, 0.02, 0.03]].map(([x, y, , r, w]) => [x, y, bow(x) + 0.02, r, w]));
  return b;
}
export const mats = { lip: { color: '#a8323e', gloss: 0.62 } };
export const paint = (name, u, up, side, p) => ['lip', (name === 'upper' ? 0.86 : 1) * (1 + 0.05 * Math.sin(p[0] * 34 + 3 * Math.sin(p[0] * 5)) * Math.abs(up))]; // fine lines run down the lips
export const creature = { view: { from: [-1.6, 0.9, 8.6], to: [0, 0.03, -0.1], fov: 17, size: 850 }, floating: true, fill: 0.2, build, mats, paint, base: 'lip', cell: 0.0115 };
