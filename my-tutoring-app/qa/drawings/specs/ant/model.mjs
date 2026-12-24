/** A black worker ant walking to the left, three legs at a time. One unit is about 7 mm. */
import { Body } from '../../kit/flesh.mjs';
import { TAU } from '../../kit/legs.mjs';
import { walk } from '../ladybug/model.mjs';

export function build(t = 0) {
  const b = new Body(), dy = 0.008 * Math.cos(2 * TAU * t), P = (x, y, z, r, w) => [x, y + dy, z, r, w], nod = 0.012 * Math.sin(TAU * t);
  b.tube('rear', [P(0.27, 0.31, 0, 0.07, 0.07), P(0.37, 0.335, 0, 0.155, 0.16), P(0.53, 0.335, 0, 0.19, 0.195), P(0.7, 0.29, 0, 0.145, 0.145), P(0.84, 0.235, 0, 0.03, 0.03)], { k: 0.015, steps: 10 });
  b.tube('waist', [P(0.1, 0.27, 0, 0.032, 0.036), P(0.17, 0.29, 0, 0.032, 0.036), P(0.27, 0.3, 0, 0.03, 0.034)], { k: 0.012 });
  b.tube('waist', [P(0.17, 0.33, 0, 0.055, 0.045)], { k: 0.02 }); // the little hump on the waist
  b.tube('chest', [P(-0.32, 0.32, 0, 0.07, 0.07), P(-0.22, 0.34, 0, 0.1, 0.1), P(-0.08, 0.315, 0, 0.082, 0.08), P(0.04, 0.29, 0, 0.076, 0.072), P(0.1, 0.27, 0, 0.045, 0.045)], { k: 0.015, steps: 8 });
  b.tube('head', [P(-0.4, 0.33 + nod, 0, 0.105, 0.12), P(-0.5, 0.315 + nod, 0, 0.125, 0.14), P(-0.62, 0.265 + nod, 0, 0.085, 0.105), P(-0.68, 0.235 + nod, 0, 0.045, 0.07)], { k: 0.015, steps: 8 });
  for (const s of [1, -1]) {
    b.eye('eye', b.outside([-0.5, 0.35 + dy + nod, s * 0.1], [-0.3, 0.3, s * 0.9], -0.02), 0.036);
    const bite = 0.012 * Math.sin(TAU * 2 * t), Q = (x, y, z) => [x, y + dy + nod, z];
    b.lock('jaw', [Q(-0.67, 0.22, s * 0.055), Q(-0.76, 0.19, s * (0.07 + bite)), Q(-0.81, 0.17, s * (0.018 + bite))], 0.021, { flat: 0.7, root: 1, tip: 0.2, n: 9 });
    const w = 0.035 * Math.sin(TAU * t + s * 0.9), el = Q(-0.76, 0.47 + w * 0.6, s * (0.2 + w * 0.4));
    b.tube('limb', [[...Q(-0.61, 0.31, s * 0.06), 0.0155, 0.0155], [...el, 0.0165, 0.0165]], { k: 0.008 });
    b.tube('limb', [[...el, 0.0135, 0.0135], [...Q(-0.9, 0.42 + w, s * (0.24 + w * 0.6)), 0.0145, 0.0145], [...Q(-1.03, 0.3 + w * 1.6, s * (0.26 + w)), 0.018, 0.018]], { k: 0.006 });
  }
  walk(b, t, dy, [[-0.24, -0.56], [-0.1, 0.0], [0.03, 0.46]], { reach: 0.78, thick: 0.72, knees: 0.4, hips: [0.27, 0.055] });
  return b;
}

export const mats = { black: { color: '#33201a', gloss: 0.72 }, eye: { color: '#0c0a0a', gloss: 0.95 } };
export function paint(name, u, up, side, p) {
  if (name === 'eye') return 'eye';
  if (name === 'rear') return ['black', (u * 4.6 + 0.15) % 1 < 0.1 && u > 0.2 ? 0.55 : 1 + 0.05 * Math.sin(p[0] * 160)];
  return ['black', name === 'limb' || name === 'jaw' ? 1.7 : 1.15];
}
export const creature = { view: { from: [-4.4, 2.3, 6.0], to: [-0.08, 0.24, 0], fov: 15, size: 1000 }, motion: { seconds: 0.6, frames: 18 }, still: 0.15, step: 0.05, fill: 0.3, build, mats, paint, base: 'black', cell: 0.0068 };
export { views } from './views.mjs';
