/** The young of the seven-spot ladybug, walking to the left: long, dark and bumpy, with orange spots and six legs, and no wings. One unit is about 5 mm. */
import { Body } from '../../kit/flesh.mjs';
import { TAU, clamp } from '../../kit/legs.mjs';
import { walk } from '../ladybug/model.mjs';

const RINGS = 11, X0 = -0.5, LONG = 1.32;
const wide = (u) => 0.13 + 0.125 * Math.sin(Math.PI * clamp(0.16 + u * 0.72)) - 0.1 * clamp((u - 0.7) / 0.3) ** 1.5;
const mid = (u, t) => [X0 + LONG * u, 0.225 - 0.09 * clamp((u - 0.55) / 0.45) + 0.01 * Math.sin(TAU * (u - t)), 0.02 * Math.sin(TAU * (u * 0.8 - t))];
export function build(t = 0) {
  const b = new Body(); b.t = t;
  b.tube('body', Array.from({ length: RINGS * 8 + 1 }, (_, i) => { const u = i / (RINGS * 8), f = (u * RINGS) % 1, r = wide(u) * (0.86 + 0.14 * Math.sin(Math.PI * f) ** 0.6); return [...mid(u, t), r * 0.72, r]; }), { k: 0.012, steps: 1 });
  b.tube('head', [[-0.52, 0.22, 0, 0.085, 0.11], [-0.6, 0.2, 0, 0.085, 0.11], [-0.67, 0.18, 0, 0.055, 0.075]], { k: 0.012 });
  for (const s of [1, -1]) {
    b.eye('eye', b.outside([-0.62, 0.235, s * 0.08], [-0.4, 0.3, s * 0.85], -0.01), 0.025);
    b.lock('limb', [[-0.67, 0.2, s * 0.05], [-0.72, 0.21, s * 0.07], [-0.75, 0.2, s * 0.085]], 0.012, { flat: 1, root: 1, tip: 0.6, n: 7 });
  }
  // Rows of soft bumps along the back, two or three on each side of every ring.
  for (let r = 1; r < RINGS; r++) for (const s of [1, -1]) for (const a of [22, 58, 92]) {
    const u = (r + 0.5) / RINGS, m = mid(u, t), w = wide(u), q = (a * Math.PI) / 180, p = [m[0], m[1] + 0.72 * w * Math.cos(q), m[2] + s * w * Math.sin(q)], n = [0.12, Math.cos(q), s * Math.sin(q)], k = 0.034 * (0.6 + 0.5 * Math.sin(Math.PI * u));
    b.tube(spotted(r, a) ? 'spot' : 'bump', [[...p, k * 1.25, k * 1.25], [p[0] + n[0] * 0.03, p[1] + n[1] * 0.034, p[2] + n[2] * 0.034, k * 0.8, k * 0.8]], { k: 0.014 });
  }
  walk(b, t, 0, [[-0.42, -0.56], [-0.32, -0.34], [-0.22, -0.1]], { reach: 0.82, thick: 1.1, knees: 0.25, hips: [0.17, 0.13] });
  return b;
}
const spotted = (r, a) => (r === 3 && a > 30) || (r === 6 && a > 30);
export const mats = { slate: { color: '#39445c', gloss: 0.32 }, black: { color: '#17181f', gloss: 0.5 }, orange: { color: '#e07a12', gloss: 0.4 }, eye: { color: '#08080a', gloss: 0.95 } };
export function paint(name, u, up, side, p) {
  if (name === 'spot') return 'orange';
  if (name === 'bump') return ['slate', 0.62];
  if (name === 'body') { const ring = clamp((p[0] - X0) / LONG) * RINGS, r = Math.floor(ring), f = ring - r; if ((r === 3 || r === 6) && Math.abs(p[2]) > 0.08 && f > 0.15 && f < 0.85 && p[1] > 0.17) return 'orange'; return ['slate', 1.05 - 0.4 * Math.exp(-((Math.min(f, 1 - f) / 0.12) ** 2))]; }
  return name === 'eye' ? 'eye' : 'black';
}
export const creature = { view: { from: [-3.4, 3.0, 5.4], to: [0.06, 0.17, 0], fov: 14.6, size: 1000 }, motion: { seconds: 1.1, frames: 20 }, still: 0.15, step: 0.05, fill: 0.24, build, mats, paint, base: 'slate', cell: 0.0066 };
