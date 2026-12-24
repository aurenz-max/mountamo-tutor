/** A housefly standing and rubbing its front feet together, facing left. One unit is about 6 mm. */
import { Body, hair } from '../../kit/flesh.mjs';
import { add } from '../../kit/solids.mjs';
import { TAU, clamp } from '../../kit/legs.mjs';

export function build(t = 0) {
  const b = new Body(), dy = 0.004 * Math.sin(TAU * t), P = (x, y, z, r, w) => [x, y + dy, z, r, w], Q = (x, y, z) => [x, y + dy, z];
  b.tube('thorax', [P(-0.28, 0.4, 0, 0.13, 0.13), P(-0.14, 0.43, 0, 0.2, 0.2), P(0.05, 0.42, 0, 0.195, 0.195), P(0.17, 0.38, 0, 0.11, 0.12)], { k: 0.02, steps: 8 });
  b.tube('rear', [P(0.17, 0.35, 0, 0.12, 0.13), P(0.32, 0.33, 0, 0.18, 0.2), P(0.5, 0.29, 0, 0.165, 0.18), P(0.66, 0.24, 0, 0.09, 0.1), P(0.73, 0.21, 0, 0.03, 0.035)], { k: 0.015, steps: 9 });
  b.tube('head', [P(-0.4, 0.38, 0, 0.13, 0.15), P(-0.46, 0.33, 0, 0.1, 0.09)], { k: 0.02 });
  b.tube('limb', [P(-0.46, 0.25, 0, 0.032, 0.032), P(-0.47, 0.15, 0, 0.024, 0.024), P(-0.485, 0.12, 0, 0.036, 0.045)], { k: 0.015 }); // the mouth is a soft sponge
  for (const s of [1, -1]) {
    b.loft('eye', Array.from({ length: 22 }, (_, i) => { const a = (i / 21) * Math.PI * 0.998 + 0.003; return Array.from({ length: 28 }, (_, j) => { const q = (j / 28) * TAU, x = 0.095 * Math.sin(a) * Math.cos(q), y = 0.128 * Math.cos(a), z = 0.085 * Math.sin(a) * Math.sin(q); return Q(-0.43 + x * 0.95 - y * 0.12, 0.39 + y, s * (0.105 + z * 0.9 - 0.25 * x)); }); }));
    b.lock('limb', [Q(-0.53, 0.37, s * 0.02), Q(-0.57, 0.34, s * 0.03), Q(-0.575, 0.29, s * 0.03)], 0.014, { flat: 1, root: 1, tip: 0.8, n: 7 }); b.lock('bristle', [Q(-0.572, 0.32, s * 0.03), Q(-0.62, 0.34, s * 0.06), Q(-0.66, 0.38, s * 0.075)], 0.0042, { flat: 1, root: 1, tip: 0.3, n: 7 });
    // Front feet rub; the other four hold it up.
    const rub = 0.055 * Math.sin(TAU * t * 2) * s, meet = [-0.76 + rub, 0.2 + dy + rub * 0.4, s * 0.018];
    const L = [[[-0.21, 0.27, 0.1], [-0.42, 0.36, 0.26], [-0.6, 0.23, 0.14], meet.map((v, i) => (i === 2 ? 0.018 : v))], [[-0.07, 0.25, 0.12], [-0.12, 0.42, 0.4], [-0.17, 0.12, 0.56], [-0.21, 0.012, 0.64]], [[0.07, 0.25, 0.12], [0.28, 0.43, 0.38], [0.44, 0.12, 0.52], [0.52, 0.012, 0.6]]];
    for (const [h, k, a, f] of L) {
      const S = (p) => [p[0], p[1], s * p[2]];
      b.tube('limb', [[...S(h), 0.036, 0.036], [...S(k), 0.03, 0.03]], { k: 0.012 }); b.tube('limb', [[...S(k), 0.024, 0.024], [...S(a), 0.0175, 0.0175]], { k: 0.01 }); b.tube('limb', [[...S(a), 0.0145, 0.0145], [...S(f), 0.0125, 0.0125]], { k: 0.008 });
      for (let i = 0; i < 5; i++) { const q = 0.15 + i * 0.18, c = S(k).map((v, j) => v + (S(a)[j] - v) * q); b.lock('bristle', [c, add(c, [0.02 * (i % 2 ? 1 : -1), 0.022, s * 0.03]), add(c, [0.035 * (i % 2 ? 1 : -1), 0.03, s * 0.055])], 0.0042, { flat: 1, root: 1, tip: 0.2, n: 5 }); }
    }
    for (let i = 0; i < 9; i++) { const x = -0.22 + 0.13 * (i % 3) + 0.03 * Math.floor(i / 3), z = s * (0.03 + 0.055 * Math.floor(i / 3)), r = b.outside(Q(x, 0.6, z), [0, 1, s * 0.3], -0.004); b.lock('bristle', [r, add(r, [0.02, 0.05, s * 0.01]), add(r, [0.055, 0.09, s * 0.02])], 0.005, { flat: 1, root: 1, tip: 0.15, n: 6 }); }
    // Clear wings, folded back over the body.
    const shake = 0.012 * Math.sin(TAU * t * 2 + s), root = Q(-0.02, 0.55, s * 0.13), S = (u, v) => { const len = 0.95 * u, w = 0.36 * (0.2 + 0.8 * Math.sin(Math.PI * clamp(0.12 + 0.72 * u)) ** 0.8) * Math.sqrt(1 - clamp((u - 0.72) / 0.283) ** 2), lead = 0.1 * Math.sin(Math.PI * u * 0.8); return [root[0] + len, root[1] - 0.1 * u + 0.03 * Math.sin(u * 3) + shake * u - 0.55 * (0.2 * u + lead * 0.6 - w * (v - 0.35)), root[2] + s * (0.2 * u + lead * 0.6 - w * (v - 0.35))]; };
    b.sheet('wing', Array.from({ length: 26 }, (_, i) => Array.from({ length: 11 }, (_, j) => S(i / 25, j / 10))));
    const vein = (l, r = 0.0045) => b.lock('vein', l.map(([u, v]) => add(S(u, v), [0, 0.004, 0])), r, { flat: 1, root: 1, tip: 0.5, n: 14 });
    vein([[0, 0.02], [0.35, 0.0], [0.7, 0.0], [0.93, 0.05]], 0.007); vein([[0.02, 0.25], [0.4, 0.2], [0.75, 0.22], [0.95, 0.35]]); vein([[0.02, 0.4], [0.4, 0.45], [0.72, 0.55], [0.86, 0.35]]); vein([[0.03, 0.55], [0.3, 0.7], [0.55, 0.97]]); vein([[0.42, 0.21], [0.43, 0.46]], 0.0035); vein([[0.62, 0.5], [0.6, 0.94]], 0.0035);
  }
  return b;
}

export const mats = { grey: { color: '#3c3f43', gloss: 0.4 }, rear: { color: '#5d5236', gloss: 0.45 }, dark: { color: '#1d1c1e', gloss: 0.5 }, eye: { color: '#7c1d12', gloss: 0.75 }, wing: { color: '#a9b4bd', rgb: [0.3, 0.33, 0.36], gloss: 0.8, thin: 0.72 }, vein: { color: '#3e3830', gloss: 0.3 } };
export function paint(name, u, up, side, p) {
  if (name === 'eye') { const a = u * 60, c = Math.atan2(side, up) * 15; return ['eye', 1 + 0.16 * Math.sin(a) * Math.sin(c + (Math.floor(a / Math.PI) % 2) * 1.57)]; } // thousands of tiny lenses
  if (name === 'wing' || name === 'vein') return name;
  if (name === 'limb' || name === 'bristle') return ['dark', name === 'limb' ? 1.4 : 1];
  const z = Math.abs(p[2]), h = 1 + 0.08 * hair(p[0] * 1.6, p[2] * 1.6 + p[1]);
  if (name === 'thorax') return p[1] > 0.43 && Math.sin(z * 82 + 0.5) > 0.35 && z < 0.17 ? ['dark', 1.3] : ['grey', h * 1.25]; // four dark lines along its back
  if (name === 'rear') return z < 0.02 || (u * 4.4) % 1 < 0.13 ? ['dark', 1.3] : ['rear', h * (1 + 0.3 * Math.sin(p[0] * 21 + z * 26))];
  return ['grey', z < 0.03 && p[1] > 0.4 ? 0.5 : 1.3 * h];
}
export const creature = { view: { from: [-4.4, 2.7, 5.6], to: [0.02, 0.27, 0], fov: 14.5, size: 1000 }, motion: { seconds: 0.9, frames: 16 }, still: 0.1, step: 0.05, fill: 0.3, build, mats, paint, base: 'grey', cell: 0.0068 };
export { views } from './views.mjs';
