/** A worker honeybee in the air, facing left. One unit is about 13 mm. Its wings really beat 230 times a second; here one beat takes half a second. */
import { Body, hair } from '../../kit/flesh.mjs';
import { add, dot, unit } from '../../kit/solids.mjs';
import { TAU, clamp, ease, mix } from '../../kit/legs.mjs';

const R = Math.PI / 180;
export function build(t = 0) {
  const b = new Body(), beat = Math.cos(TAU * t), dy = -0.015 * beat, P = (x, y, z, r, w) => [x, y + dy, z, r, w], Q = (x, y, z) => [x, y + dy, z];
  b.floating = true; b.dy = dy;
  b.tube('thorax', [P(-0.1, 0.0, 0, 0.155, 0.155), P(0.02, 0.02, 0, 0.183, 0.183), P(0.13, 0.0, 0, 0.15, 0.155)], { k: 0.04, steps: 6 });
  b.tube('abdomen', [P(0.19, -0.03, 0, 0.08, 0.09), P(0.27, -0.045, 0, 0.165, 0.17), P(0.43, -0.09, 0, 0.185, 0.185), P(0.65, -0.175, 0, 0.165, 0.165), P(0.83, -0.27, 0, 0.1, 0.105), P(0.92, -0.33, 0, 0.03, 0.035)], { k: 0.02, steps: 10 });
  b.tube('head', [P(-0.26, -0.01, 0, 0.11, 0.125), P(-0.32, -0.05, 0, 0.115, 0.12), P(-0.345, -0.12, 0, 0.07, 0.07)], { k: 0.03, steps: 6 });
  b.tube('jaw', [P(-0.36, -0.18, 0, 0.026, 0.035), P(-0.35, -0.25, 0, 0.012, 0.014)], { k: 0.02 });
  for (const s of [1, -1]) {
    b.tube('eye', [P(-0.285, 0.03, s * 0.098, 0.05, 0.042), P(-0.315, -0.035, s * 0.105, 0.058, 0.042), P(-0.33, -0.09, s * 0.09, 0.04, 0.034)], { k: 0.006, steps: 5 });
    const w = 0.02 * Math.sin(TAU * t + s);
    b.lock('leg', [Q(-0.395, -0.015, s * 0.035), Q(-0.46, 0.075 + w, s * 0.075), Q(-0.475, 0.085 + w, s * 0.085)], 0.0125, { flat: 1, root: 1, tip: 0.9, n: 8 });
    b.lock('leg', [Q(-0.47, 0.085 + w, s * 0.083), Q(-0.56, 0.03 + w, s * 0.115), Q(-0.63, -0.05 + w * 1.5, s * 0.13)], 0.0135, { flat: 1, root: 1, tip: 0.8, n: 10 }); // the bent feeler
    // Six legs hang and trail in flight. The back ones carry pollen.
    [[[-0.1, -0.13, 0.08], [-0.17, -0.25, 0.2], [-0.12, -0.37, 0.18], [-0.17, -0.44, 0.17]], [[0.0, -0.15, 0.09], [0.02, -0.28, 0.24], [0.1, -0.42, 0.22], [0.09, -0.52, 0.2]], [[0.09, -0.13, 0.09], [0.2, -0.26, 0.23], [0.34, -0.42, 0.22], [0.42, -0.55, 0.2]]].forEach((l, i) => {
      const sw = 0.012 * Math.sin(TAU * t + i + s), pt = l.map((q, j) => Q(q[0] + sw * j, q[1], s * q[2])), k = i === 2 ? 1.35 : 1;
      b.tube('limb', [[...pt[0], 0.03, 0.03], [...pt[1], 0.027 * k, 0.025 * k]], { k: 0.012 });
      b.tube('limb', [[...pt[1], 0.021 * k, 0.02 * k], [...pt[2], 0.024 * k, 0.02 * k]], { k: 0.01 });
      b.tube('limb', [[...pt[2], 0.014, 0.014], [...pt[3], 0.009, 0.009]], { k: 0.008 });
      if (i === 2) b.tube('pollen', [[...[0, 1, 2].map(c => mix(pt[1][c], pt[2][c], 0.45)), 0.034, 0.034], [...[0, 1, 2].map(c => mix(pt[1][c], pt[2][c], 0.8)), 0.046, 0.042]], { k: 0.01 });
    });
    // A long front wing and a short back wing, hooked together.
    const e = (26 + 40 * beat) * R, twist = -Math.sin(TAU * t) * 0.35;
    for (const [root, a, L, W, low] of [[[0.09, 0.15, 0.11], 40, 0.52, 0.17, -0.02], [[-0.01, 0.17, 0.11], 16, 0.8, 0.24, 0]]) {
      const d = [Math.sin(a * R), Math.cos(a * R) * Math.sin(e + low), s * Math.cos(a * R) * Math.cos(e + low)], c = unit(add([1, twist, 0], d, -dot([1, twist, 0], d))), at = Q(root[0], root[1], s * root[2]);
      const edge = (u) => [-0.16 * W * Math.sin(Math.PI * u) + 0.42 * W * clamp((u - 0.72) / 0.28) ** 2.2, W * (0.2 + 0.95 * u - 0.05 * u * u) * mix(0.42, 1, Math.sqrt(clamp(1 - Math.max(0, (u - 0.62) / 0.38) ** 2.4)))], S = (u, v) => { const [f, r] = edge(u); return add(add(at, d, L * u), c, mix(f, r, v)); };
      b.sheet('wing', Array.from({ length: 22 }, (_, i) => Array.from({ length: 9 }, (_, j) => S(i / 21, j / 8))));
      const vein = (l, r = 0.0036) => b.lock('vein', l.map(([u, v]) => S(u, v)), r, { flat: 1, root: 1, tip: 0.5, n: 14 });
      vein([[0, 0.02], [0.35, 0.0], [0.7, 0.0], [0.93, 0.05]], 0.006); vein([[0.02, 0.4], [0.35, 0.36], [0.62, 0.3], [0.8, 0.12]]); vein([[0.35, 0.36], [0.55, 0.55], [0.75, 0.66]]); vein([[0.03, 0.6], [0.3, 0.68], [0.5, 0.9]]); vein([[0.55, 0.55], [0.58, 0.32]], 0.003);
    }
  }
  return b;
}

export const mats = { fuzz: { color: '#8a6636', gloss: 0.08 }, amber: { color: '#a8681c', gloss: 0.45 }, dark: { color: '#1f1713', gloss: 0.5 }, eye: { color: '#120d0d', gloss: 0.85 }, wing: { color: '#a9b4bd', rgb: [0.3, 0.33, 0.36], gloss: 0.7, thin: 0.7 }, vein: { color: '#4c3b2c', gloss: 0.3 }, pollen: { color: '#cf9a1c', gloss: 0.1 } };
export function paint(name, u, up, side, p) {
  if (name === 'thorax') return ['fuzz', (1 + 0.13 * hair(p[1] * 3.1 + p[0], p[0] * 2.6 + p[2] * 2.3) + 0.1 * Math.sin(p[0] * 210 + 40 * p[2]) * Math.sin(p[1] * 90 + 60 * p[2])) * (1 - 0.45 * ease(clamp((p[1] - 0.12) / 0.1)))];
  if (name === 'head') return ['fuzz', 0.55 * (1 + 0.14 * hair(p[1] * 2.6, p[2] * 2.6 + p[0]))];
  if (name === 'abdomen') { const k = u * 6.2 + 0.1, f = k - Math.floor(k); return u > 0.86 ? 'dark' : f > 0.52 - 0.03 * Math.floor(k) ? ['dark', 1.1] : f < 0.13 && u > 0.12 ? ['fuzz', 1.5] : ['amber', 1 - 0.2 * f]; }
  if (name === 'leg' || name === 'limb' || name === 'jaw') return ['dark', 1.25];
  return name;
}
export const creature = { view: { from: [-4.4, 1.7, 5.6], to: [0.1, 0.05, 0], fov: 17, size: 1000 }, motion: { seconds: 0.5, frames: 14 }, still: 0.06, floating: true, fill: 0.3, build, mats, paint, base: 'fuzz', cell: 0.0072 };
export { views } from './views.mjs';
