/** A monarch butterfly in the air, facing left. One unit is about 5 cm, the length of one front wing. */
import { Body, hair } from '../../kit/flesh.mjs';
import { add } from '../../kit/solids.mjs';
import { TAU, clamp, ease } from '../../kit/legs.mjs';

const R = Math.PI / 180;
/** A smooth line through [angle, length] pairs. */
const line = (keys) => (a) => { let i = 0; while (i < keys.length - 2 && a > keys[i + 1][0]) i++; const [p, q, r, s] = [keys[i - 1] ?? keys[i], keys[i], keys[i + 1], keys[i + 2] ?? keys[i + 1]], h = r[0] - q[0], k = clamp((a - q[0]) / h), m0 = p === q ? 0 : ((r[1] - p[1]) / (r[0] - p[0])) * h, m1 = r === s ? 0 : ((s[1] - q[1]) / (s[0] - q[0])) * h; return q[1] * (2 * k ** 3 - 3 * k * k + 1) + m0 * (k ** 3 - 2 * k * k + k) + r[1] * (3 * k * k - 2 * k ** 3) + m1 * (k ** 3 - k * k); };
// How far each wing reaches, by angle: 0 is straight out to the side, 90 is straight ahead.
export const FRONT = { from: -36, to: 44, reach: line([[-36, 0.5], [-28, 0.63], [-10, 0.68], [8, 0.74], [24, 0.89], [35, 1.02], [40, 1.03], [44, 0.93]]) }, BACK = { from: -98, to: 12, reach: line([[-98, 0.4], [-90, 0.56], [-72, 0.71], [-50, 0.76], [-28, 0.72], [-8, 0.66], [12, 0.5]]) };

export function build(t = 0) {
  const b = new Body(), beat = Math.sin(TAU * t), dy = -0.07 * Math.sin(TAU * t + 0.5), Q = (x, y, z, ...r) => [x, y + dy, z, ...r];
  b.floating = true;
  b.tube('thorax', [Q(-0.13, 0.0, 0, 0.055, 0.055), Q(-0.05, 0.01, 0, 0.082, 0.078), Q(0.06, 0.0, 0, 0.062, 0.06)], { k: 0.02, steps: 6 });
  b.tube('abdomen', [Q(0.06, -0.005, 0, 0.045, 0.045), Q(0.2, -0.03, 0, 0.055, 0.053), Q(0.4, -0.085, 0, 0.046, 0.045), Q(0.53, -0.13, 0, 0.018, 0.018)], { k: 0.015, steps: 8 });
  b.tube('head', [Q(-0.185, -0.005, 0, 0.048, 0.053)], { k: 0.015 });
  for (const s of [1, -1]) {
    b.eye('eye', Q(-0.2, 0.004, s * 0.039), 0.028);
    b.lock('feeler', [Q(-0.21, 0.035, s * 0.015), Q(-0.36, 0.14, s * 0.1), Q(-0.5, 0.2, s * 0.19)], 0.0062, { flat: 1, root: 1, tip: 0.8, n: 14 }); b.lock('feeler', [Q(-0.485, 0.195, s * 0.18), Q(-0.525, 0.208, s * 0.205), Q(-0.545, 0.212, s * 0.217)], 0.0125, { flat: 1, root: 0.5, tip: 0.6, n: 7 });
    for (const [x, d] of [[-0.09, -0.06], [-0.02, 0.05], [0.05, 0.13]]) b.lock('leg', [Q(x, -0.05, s * 0.035), Q(x + d * 0.6, -0.13, s * 0.085), Q(x + d * 1.7, -0.17, s * 0.06)], 0.0075, { flat: 1, root: 1, tip: 0.6, n: 9 });
    for (const [name, W, x0, y0, lag] of [['back', BACK, 0.04, 0.03, 0.35], ['front', FRONT, -0.05, 0.05, 0]]) {
      const lift = (22 + 38 * Math.sin(TAU * t - lag)) * R, soft = 0.2 * Math.cos(TAU * t - lag); // the tips bend behind the beat
      const S = (r, a) => { const L = W.reach(a) * r, out = L * Math.cos(a * R), f = L * Math.sin(a * R), e = lift - soft * out; return Q(x0 - f, y0 + 0.02 + out * Math.sin(e), s * (0.05 + out * Math.cos(e))); };
      b.sheet(name, Array.from({ length: 40 }, (_, i) => Array.from({ length: 56 }, (_, j) => S(i / 39, W.from + (W.to - W.from) * (j / 55)))));
    }
  }
  return b;
}

const VEINS = { front: [-31, -17, -5, 5, 14, 22, 29, 36, 41], back: [-88, -72, -57, -43, -30, -17, -4] };
export const mats = { orange: { color: '#c2560e', gloss: 0.3 }, black: { color: '#15110f', gloss: 0.15 }, white: { color: '#d8d2c6', gloss: 0.2 }, eye: { color: '#0d0a09', gloss: 0.9 } };
export function paint(name, u, up, side, p) {
  if (name !== 'front' && name !== 'back') {
    if (name === 'head' || name === 'thorax') { const z = Math.abs(p[2]); return Math.sin(p[0] * 110) * Math.sin(z * 120 + 1) > 0.72 ? 'white' : ['black', 1.4 + 0.5 * hair(p[0], p[2])]; }
    return name === 'eye' ? 'eye' : ['black', name === 'abdomen' ? 1.5 - 0.5 * (Math.sin(u * 44) > 0.7) : 1.4];
  }
  const W = name === 'front' ? FRONT : BACK, a = W.from + ((up + 1) / 2) * (W.to - W.from), L = W.reach(a) * u, out = (1 - u) * W.reach(a), lead = name === 'front' ? (W.to - a) * R * L : 9, trail = (a - W.from) * R * L;
  // White dots in two rows along the dark edge.
  const row = (at, n, r) => { const k = (a / n), f = (k - Math.round(k)) * n * R * L; return Math.hypot(f, out - at) < r; };
  if (row(0.03, 5.4, 0.0115) || row(0.068, 7.2, 0.0135)) return 'white';
  if (name === 'front' && a > 20 && L > 0.6) { // the dark tip, with a few larger pale spots
    if ([[0.7, 31, 0.03], [0.72, 25, 0.024], [0.8, 35.5, 0.022], [0.645, 36, 0.022]].some(([l, q, r]) => Math.hypot(L - l, (a - q) * R * L) < r)) return ['white', 0.85];
    if (L > 0.6 + (a < 28 ? (28 - a) * 0.022 : 0)) return 'black';
  }
  if (out < 0.095 || lead < 0.022 || (name === 'front' && trail < 0.014)) return 'black';
  const near = Math.min(...VEINS[name].map((v) => Math.abs(a - v) * R * L)), cell = Math.abs(L - (name === 'front' ? 0.42 : 0.33) - 0.03 * Math.sin(a * 0.21)) < 0.007;
  return (L > (name === 'front' ? 0.42 : 0.33) ? near : Math.min(...VEINS[name].filter((_, i) => i % 3 === 0).map((v) => Math.abs(a - v) * R * L))) < 0.0085 || cell ? 'black' : ['orange', 1.12 - 0.25 * ease(clamp((0.35 - L) / 0.35))];
}
export const creature = { view: { from: [-3.0, 5.8, 4.6], to: [-0.02, 0.1, 0], fov: 15, size: 1000 }, motion: { seconds: 0.8, frames: 18 }, still: 0.98, floating: true, fill: 0.34, build, mats, paint, base: 'orange', cell: 0.0062 };
export { views } from './views.mjs';
