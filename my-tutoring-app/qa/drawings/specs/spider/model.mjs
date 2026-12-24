/** A brown garden spider walking to the left, four legs at a time. One unit is about 12 mm. */
import { Body, hair } from '../../kit/flesh.mjs';
import { add } from '../../kit/solids.mjs';
import { TAU, clamp, ease, mix } from '../../kit/legs.mjs';

export function build(t = 0) {
  const b = new Body(), dy = 0.01 * Math.cos(2 * TAU * t), P = (x, y, z, r, w) => [x, y + dy, z, r, w], Q = (x, y, z) => [x, y + dy, z];
  b.tube('front', [P(-0.4, 0.29, 0, 0.075, 0.085), P(-0.3, 0.3, 0, 0.115, 0.125), P(-0.14, 0.29, 0, 0.125, 0.165), P(0.0, 0.27, 0, 0.09, 0.12), P(0.07, 0.27, 0, 0.04, 0.05)], { k: 0.02, steps: 8 });
  b.tube('rear', [P(0.08, 0.31, 0, 0.09, 0.1), P(0.2, 0.36, 0, 0.21, 0.225), P(0.38, 0.37, 0, 0.255, 0.27), P(0.58, 0.33, 0, 0.19, 0.2), P(0.73, 0.27, 0, 0.075, 0.085)], { k: 0.015, steps: 10 });
  for (const s of [1, -1]) {
    b.tube('leg', [P(0.72, 0.24, s * 0.03, 0.028, 0.02), P(0.79, 0.215, s * 0.035, 0.014, 0.012)], { k: 0.01 }); // it spins silk from here
    // Eight eyes in two rows, and two fangs.
    for (const [x, y, z, r] of [[-0.43, 0.35, 0.03, 0.026], [-0.41, 0.365, 0.075, 0.0185], [-0.375, 0.395, 0.035, 0.0185], [-0.36, 0.385, 0.082, 0.0175]]) b.eye('eye', b.outside(Q(x, y, s * z), [-0.7, 0.6, s * 0.4], -0.006), r);
    b.tube('jaw', [P(-0.42, 0.25, s * 0.038, 0.05, 0.036), P(-0.45, 0.155, s * 0.04, 0.034, 0.028)], { k: 0.015 }); b.lock('fang', [Q(-0.45, 0.14, s * 0.04), Q(-0.455, 0.1, s * 0.035), Q(-0.44, 0.07, s * 0.022)], 0.012, { flat: 1, n: 7, root: 1, tip: 0.15 });
    const w = 0.03 * Math.sin(TAU * t + s);
    b.tube('leg', [P(-0.37, 0.25, s * 0.09, 0.028, 0.028), P(-0.5, 0.3 + w, s * 0.15, 0.024, 0.024), P(-0.59, 0.16 + w, s * 0.12, 0.027, 0.027)], { k: 0.012, steps: 5 });
    for (let i = 0; i < 4; i++) {
      const q = (((t + ((i + (s > 0 ? 0 : 1)) % 2) * 0.5) % 1) + 1) % 1, air = q > 0.55, k = air ? (q - 0.55) / 0.45 : q / 0.55, sw = air ? mix(0.09, -0.09, ease(k)) : mix(-0.09, 0.09, k), up = air ? 0.1 * Math.sin(Math.PI * k) : 0;
      const hx = [-0.26, -0.17, -0.09, -0.02][i], fx = [-0.98, -0.42, 0.3, 0.86][i] + sw, fz = [0.52, 0.84, 0.86, 0.62][i], S = (d, y) => [mix(hx, fx, d), y, s * mix(0.12, fz, d)];
      const J = [[...S(0, 0.26 + dy)], [...S(0.3, 0.56 + up * 0.5 + dy)], [...S(0.43, 0.57 + up * 0.6)], [...S(0.78, 0.2 + up * 0.9)], [...S(1, 0.013 + up)]], R = [0.042, 0.036, 0.031, 0.023, 0.0125];
      J.slice(0, -1).forEach((p, j) => b.tube(j % 2 ? 'joint' : 'leg', [[...p, R[j], R[j]], [...p.map((v, c) => mix(v, J[j + 1][c], 0.5)), mix(R[j], R[j + 1], 0.35) * 1.04, mix(R[j], R[j + 1], 0.35) * 1.04], [...J[j + 1], R[j + 1], R[j + 1]]], { k: 0.012, steps: 3 }));
      for (let j = 1; j < 4; j++) for (let m = 0; m < 5; m++) { const c = J[j].map((v, a) => mix(v, J[j + 1][a], 0.12 + 0.18 * m)), o = m % 2 ? 1 : -1; b.lock('bristle', [c, add(c, [0.022 * o, 0.022, s * 0.022]), add(c, [0.045 * o, 0.03, s * 0.04])], 0.0038, { flat: 1, root: 1, tip: 0.2, n: 4 }); }
    }
  }
  return b;
}

export const mats = { brown: { color: '#7a5230', gloss: 0.32 }, pale: { color: '#b79a6c', gloss: 0.3 }, dark: { color: '#2e1f17', gloss: 0.4 }, eye: { color: '#0a0909', gloss: 0.98 } };
export function paint(name, u, up, side, p) {
  if (name === 'eye' || name === 'fang') return name === 'eye' ? 'eye' : 'dark';
  if (name === 'bristle') return ['dark', 1.1];
  const z = Math.abs(p[2]), h = 1 + 0.12 * hair(p[0] * 1.6, p[2] * 1.6 + p[1]);
  if (name === 'leg' || name === 'joint' || name === 'jaw') return ['brown', h * (name === 'jaw' ? 0.6 : 1.15 - 0.5 * ease(clamp((Math.abs(u - 0.5) - 0.28) / 0.16)))]; // dark rings at the joints
  if (name === 'front') return ['brown', h * (z < 0.025 ? 0.5 : z > 0.1 ? 0.6 : 1.1)];
  // A leaf shape down the back, with pale marks along the middle.
  const x = p[0], top = p[1] > 0.33, leaf = 0.13 * Math.sqrt(clamp((x - 0.1) / 0.14)) * clamp((0.78 - x) / 0.3) ** 0.6 * (1 + 0.16 * Math.sin(x * 52)), spot = top && [[0.17, 0, 0.026], [0.25, 0, 0.03], [0.34, 0, 0.022], [0.25, 0.045, 0.02], [0.25, 0.085, 0.016], [0.42, 0.03, 0.017], [0.5, 0.026, 0.014], [0.57, 0.02, 0.011]].some(([a, c, r]) => Math.hypot(x - a, z - c) < r);
  return spot ? ['pale', 1.35] : top && z < leaf ? ['dark', 1.5 * h] : top && z < leaf + 0.018 ? ['pale', 1.1] : ['brown', h * (0.95 + 0.2 * Math.sin(x * 40 + z * 20))];
}
export const creature = { view: { from: [-4.2, 3.1, 5.8], to: [-0.05, 0.24, 0], fov: 16.5, size: 1000 }, motion: { seconds: 0.9, frames: 18 }, still: 0.15, step: 0.055, fill: 0.3, build, mats, paint, base: 'brown', cell: 0.0074 };
export { views } from './views.mjs';
