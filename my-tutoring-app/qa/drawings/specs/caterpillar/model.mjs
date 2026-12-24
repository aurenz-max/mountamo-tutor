/** A swallowtail caterpillar crawling to the left: green rings, a black band with yellow dots on each. One unit is about 2 cm. */
import { Body } from '../../kit/flesh.mjs';
import { TAU, clamp, ease } from '../../kit/legs.mjs';

const RINGS = 11, X0 = -0.72, LONG = 1.5;
/** The hump that travels from tail to head as it crawls. */
const rise = (u, t) => 0.05 * Math.max(0, Math.sin(TAU * (u * 1.0 + t))) ** 2 * Math.sin(Math.PI * clamp(u)) + 0.2 * ease(clamp((0.2 - u) / 0.24));
const size = (u) => 0.185 * Math.sqrt(1 - clamp((0.12 - u) / 0.2) ** 2 * 0.75) * (1 - 0.42 * ease(clamp((u - 0.72) / 0.28)));
const mid = (u, t) => [X0 + LONG * u, 0.1 + size(u) + rise(u, t), 0];

export function build(t = 0) {
  const b = new Body(); b.t = t;
  // One long skin that swells in the middle of each ring and tucks in between two.
  const pts = Array.from({ length: RINGS * 8 + 1 }, (_, i) => { const u = i / (RINGS * 8), f = (u * RINGS) % 1, tuck = 0.86 + 0.14 * Math.sin(Math.PI * f) ** 0.6, end = Math.sqrt(1 - clamp((u - 0.94) / 0.062) ** 2), r = size(u) * tuck * Math.max(0.15, end); return [...mid(u, t), r, r]; });
  b.tube('body', pts, { k: 0.012, steps: 1 });
  const [hx, hy] = mid(0, t), nod = 0.012 * Math.sin(TAU * t);
  b.tube('head', [[hx - 0.03, hy + 0.0, 0, 0.13, 0.135], [hx - 0.12, hy - 0.015 + nod, 0, 0.135, 0.145], [hx - 0.185, hy - 0.04 + nod, 0, 0.09, 0.1]], { k: 0.02 });
  for (const s of [1, -1]) {
    b.eye('eye', b.outside([hx - 0.17, hy + 0.025 + nod, s * 0.09], [-0.6, 0.15, s * 0.75], -0.016), 0.035);
    b.lock('feeler', [[hx - 0.17, hy + 0.08 + nod, s * 0.05], [hx - 0.195, hy + 0.115 + nod, s * 0.06], [hx - 0.22, hy + 0.13 + nod, s * 0.068]], 0.014, { flat: 1, root: 0.9, tip: 0.8, n: 9 });
    // Three pairs of small jointed legs in front, four pairs of soft stumps, and a last pair at the tail.
    [0.06, 0.14, 0.22].forEach((u, i) => { const [x, y] = mid(u, t), r = size(u), step = 0.02 * Math.sin(TAU * (t + i * 0.2)), low = Math.max(0.02, y - r - 0.085); b.tube('leg', [[x, y - r * 0.75, s * r * 0.5, 0.036, 0.036], [x - 0.015 + step, (y - r * 0.8 + low) / 2, s * r * 0.75, 0.024, 0.024], [x - 0.045 + step, low, s * r * 0.7, 0.012, 0.012]], { k: 0.012 }); });
    [0.41, 0.5, 0.59, 0.68, 0.93].forEach((u) => { const [x, y] = mid(u, t), r = size(u), lift = rise(u, t); b.tube('foot', [[x, y - r * 0.6, s * r * 0.5, 0.062, 0.05], [x, 0.06 + lift, s * r * 0.62, 0.05, 0.043], [x, 0.03 + lift, s * r * 0.66, 0.056, 0.05]], { k: 0.02 }); });
  }
  return b;
}

export const mats = { green: { color: '#6f9e22', gloss: 0.42 }, black: { color: '#17170f', gloss: 0.5 }, yellow: { color: '#d8a413', gloss: 0.42 }, eye: { color: '#090807', gloss: 0.96 }, leg: { color: '#39401a', gloss: 0.45 } };
export function paint(name, u, up, side, p, body) {
  if (name === 'eye') return 'eye';
  if (name === 'feeler' || name === 'leg') return 'leg';
  if (name === 'foot') return ['green', 0.95];
  if (name === 'head') return ['green', 1.12];
  const ring = clamp((p[0] - X0) / LONG) * RINGS, f = ring - Math.floor(ring), around = Math.atan2(Math.abs(p[2]), (p[1] - mid(clamp((p[0] - X0) / LONG), body.t)[1]));
  if (f > 0.36 && f < 0.64) { const g = (around * 1.75) % 1, dot = Math.hypot((f - 0.5) / 0.13, (g - 0.5) / 0.26) < 1; return dot ? 'yellow' : around < 2.45 ? 'black' : ['green', 1]; }
  return ['green', 1.05 - 0.2 * Math.exp(-((Math.min(f, 1 - f) / 0.08) ** 2))];
}
export const creature = { view: { from: [-3.4, 2.4, 5.8], to: [-0.02, 0.26, 0], fov: 16, size: 1000 }, motion: { seconds: 1.8, frames: 20 }, still: 0.3, step: 0.05, fill: 0.26, build, mats, paint, base: 'green', cell: 0.0066 };
export { views } from './views.mjs';
