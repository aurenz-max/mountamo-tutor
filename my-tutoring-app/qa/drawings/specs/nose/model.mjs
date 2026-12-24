/** A nose, turned a little so its side and both nostrils show. One unit is about two and a half centimetres. */
import { Body } from '../../kit/flesh.mjs';
import { people } from '../../kit/human.mjs';

export function build() {
  const b = new Body(), T = (name, st, q) => b.tube(name, st, { axis: [1, 0, 0], steps: 9, k: 0.12, ...q });
  T('nose', [[0, 1.2, -0.2, 0.17, 0.17], [0, 0.85, -0.06, 0.2, 0.17], [0, 0.4, 0.12, 0.23, 0.2], [0, 0.0, 0.32, 0.25, 0.22]]);
  T('nose', [[0, -0.18, 0.48, 0.29, 0.31]], { k: 0.16 }); // the round tip
  T('nose', [[0, 1.05, -0.34, 0.15, 0.2], [0, 0.4, -0.22, 0.26, 0.34], [0, 0.0, -0.1, 0.24, 0.4], [0, -0.12, -0.06, 0.2, 0.4]], { k: 0.25 }); // where it widens into the face
  T('nose', [[0, -0.26, 0.5, 0.12, 0.1], [0, -0.3, 0.3, 0.1, 0.085], [0, -0.27, 0.06, 0.1, 0.12]], { k: 0.12 }); // between the nostrils
  for (const s of [-1, 1]) {
    T('nose', [[s * 0.38, -0.14, -0.02, 0.17, 0.15], [s * 0.42, -0.25, 0.12, 0.2, 0.15], [s * 0.38, -0.29, 0.3, 0.15, 0.12], [s * 0.26, -0.25, 0.44, 0.12, 0.12]], { k: 0.1 });
    T('nostril', [[s * 0.17, -0.48, 0.42, 0.09, 0.07], [s * 0.24, -0.46, 0.24, 0.12, 0.1], [s * 0.24, -0.22, 0.2, 0.09, 0.08]], { k: 0.04, cut: true });
  }
  return b;
}
export const mats = people('tan');
export const paint = (name, u, up, side, p) => { const d = Math.min(...[-1, 1].map((s) => Math.hypot((p[0] - s * 0.225) / 0.125, (p[2] - 0.29) / 0.21))), low = Math.max(0, Math.min(1, (-0.3 - p[1]) / 0.14)); return ['skin', (1 + 1.4 * low) * (p[1] < -0.12 ? 0.07 + 0.93 * Math.min(1, d) ** 6 : 1)]; };
export const creature = { view: { from: [-2.6, -2.6, 8.4], to: [0, 0.32, 0], fov: 17, size: 800 }, floating: true, fill: 0.42, build, mats, paint, base: 'skin', cell: 0.014 };
export { views } from './views.mjs';
