/** A green shield bug (a stink bug) walking to the left. One unit is about 12 mm. It walks as the ladybug does. */
import { Body } from '../../kit/flesh.mjs';
import { TAU, clamp } from '../../kit/legs.mjs';
import { walk } from '../ladybug/model.mjs';

export function build(t = 0) {
  const b = new Body(), dy = 0.006 * Math.cos(2 * TAU * t), P = (x, y, z, r, w) => [x, y + dy, z, r, w];
  b.tube('back', [P(-0.47, 0.2, 0, 0.075, 0.15), P(-0.36, 0.215, 0, 0.12, 0.3), P(-0.22, 0.225, 0, 0.15, 0.435), P(-0.08, 0.225, 0, 0.155, 0.4), P(0.12, 0.215, 0, 0.145, 0.39), P(0.34, 0.195, 0, 0.115, 0.315), P(0.52, 0.175, 0, 0.07, 0.19), P(0.61, 0.165, 0, 0.03, 0.09)], { k: 0.02, steps: 12 });
  b.tube('under', [P(-0.32, 0.13, 0, 0.06, 0.2), P(0.05, 0.11, 0, 0.085, 0.3), P(0.4, 0.13, 0, 0.05, 0.17)], { k: 0.02 });
  b.tube('head', [P(-0.49, 0.185, 0, 0.065, 0.115), P(-0.58, 0.17, 0, 0.05, 0.085), P(-0.64, 0.16, 0, 0.028, 0.045)], { k: 0.02, steps: 6 });
  for (const s of [1, -1]) {
    b.eye('eye', b.outside([-0.525, 0.195 + dy, s * 0.09], [-0.2, 0.2, s * 0.95], -0.008), 0.031);
    const w = 0.03 * Math.sin(TAU * t + s), F = [[-0.61, 0.17, 0.06], [-0.68, 0.225, 0.13 + w], [-0.79, 0.25, 0.2 + w], [-0.9, 0.225, 0.27 + w * 1.6], [-0.99, 0.17, 0.33 + w * 2]].map(([x, y, z]) => [x, y + dy, s * z]);
    for (let i = 0; i < 4; i++) b.lock('feeler', [F[i], [0, 1, 2].map(c => (F[i][c] + F[i + 1][c]) / 2), F[i + 1]], 0.0125, { flat: 1, root: 0.7, tip: 0.85, n: 7 });
  }
  walk(b, t, dy, [[-0.28, -0.44], [-0.04, 0.0], [0.16, 0.42]], { reach: 1.02, thick: 0.8, knees: 0.13 });
  return b;
}

export const mats = { green: { color: '#45702a', gloss: 0.42 }, tip: { color: '#5b4632', gloss: 0.5 }, leg: { color: '#5d6a2c', gloss: 0.42 }, feeler: { color: '#4a4226', gloss: 0.4 }, eye: { color: '#35130d', gloss: 0.9 } };
export function paint(name, u, up, side, p) {
  if (name === 'eye' || name === 'feeler') return name;
  if (name === 'limb') return 'leg';
  if (name === 'under') return ['green', 1.2];
  const z = Math.abs(p[2]), x = p[0], pits = 1 - 0.13 * Math.max(0, Math.sin(x * 105 + 2 * Math.sin(p[2] * 30)) * Math.sin(p[2] * 105 + 2 * Math.sin(x * 33))) ** 1.5;
  if (name === 'head') return ['green', 0.9 * pits];
  const collar = -0.13 - 0.12 * z * z * 4, plate = 0.23 * (1 - ((x - collar) / 0.46) ** 1.15), seam = (d, w = 0.009) => clamp(1 - Math.abs(d) / w);
  if (x > 0.37 + 0.5 * z * z && z < 0.2) return ['tip', 1 + 0.12 * Math.sin(p[2] * 90)]; // the thin ends of the wings
  const line = Math.max(seam(x - collar), x > collar && x < collar + 0.46 ? seam(z - plate) : 0, x > collar + 0.45 ? seam(z, 0.007) : 0);
  const inside = x > collar && x < collar + 0.46 && z < plate;
  return ['green', pits * (1 - 0.62 * line) * (inside ? 1.14 : x < collar ? 1.02 : 0.88) * (1 + 0.5 * clamp((z - 0.36) / 0.05))];
}
export const creature = { view: { from: [-3.4, 5.6, 4.0], to: [-0.12, 0.16, 0], fov: 13.5, size: 1000 }, motion: { seconds: 0.7, frames: 20 }, still: 0.15, step: 0.05, fill: 0.24, build, mats, paint, base: 'green', cell: 0.0068 };
export { views } from './views.mjs';
