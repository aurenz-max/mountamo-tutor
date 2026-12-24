/** A pink jellyfish swimming. Its bell squeezes to push water out, then opens slowly. One unit is about 25 cm. */
import { Body } from '../../kit/flesh.mjs';
import { TAU, clamp, ease, loop, mix } from '../../kit/legs.mjs';

const squeeze = loop([[0, 0], [0.18, 0.75], [0.3, 1], [0.5, 0.65], [0.75, 0.15], [0.9, 0]]);
export function build(t = 0) {
  const b = new Body(), k = clamp(squeeze(t), 0, 1), rise = 0.06 * Math.sin(TAU * (t - 0.28)), lean = 0.16;
  b.floating = true;
  /** The whole animal leans a little as it swims. */
  const R = (x, y, z) => [x * Math.cos(lean) - y * Math.sin(lean), rise + 0.42 + x * Math.sin(lean) + y * Math.cos(lean), z];
  const wide = mix(0.53, 0.415, k), tall = mix(0.36, 0.46, k), rim = (a) => 1 + 0.028 * Math.cos(a * 16);
  // The bell: outside from the top down to the frilled edge, then up the inside.
  const out = Array.from({ length: 26 }, (_, i) => { const q = i / 25, a = q * 1.72; return [Math.sin(Math.min(a, 1.57)) ** 0.92 * wide * (a > 1.5 ? 1 - (a - 1.5) * mix(0.1, 0.55, k) : 1) + 0.001, tall * Math.cos(a) * (a > 1.57 ? 1.25 : 1), q]; });
  b.loft('bell', out.map(([r, y, q]) => Array.from({ length: 96 }, (_, j) => { const a = (j / 96) * TAU, e = ease(clamp((q - 0.72) / 0.28)), f = 1 + (rim(a) - 1) * e; return R(r * f * Math.cos(a), y - 0.02 * e * Math.cos(a * 16), r * f * Math.sin(a)); })));
  b.loft('inside', Array.from({ length: 12 }, (_, i) => { const q = i / 11, r = out[25][0] * (1 - q) * 0.985 + 0.002, y = out[25][1] + 0.16 * Math.sin((q * Math.PI) / 2); return Array.from({ length: 64 }, (_, j) => { const a = (j / 64) * TAU; return R(r * Math.cos(a), y, r * Math.sin(a)); }); }));
  // Thin tentacles hang from the edge and trail behind.
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * TAU + 0.1, L = 0.75 + 0.35 * Math.sin(i * 5.3) ** 2, r0 = out[25][0], pts = Array.from({ length: 8 }, (_, j) => { const q = j / 7, r = r0 * (1 - 0.35 * q * (0.5 + k * 0.5)) + 0.03 * Math.sin(i * 2.1 + q * 3), w = 0.055 * q * Math.sin(TAU * (t - q * 0.8) + i * 0.7); return R(r * Math.cos(a) + w, out[25][1] - L * q * mix(1, 0.93, k), r * Math.sin(a) + w * 0.7); });
    b.lock('thread', pts, 0.0085, { flat: 1, n: 26, root: 1, tip: 0.4 });
  }
  // Four frilly arms hang from the middle, round its mouth.
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.6, X = Math.cos(a), Z = Math.sin(a), L = 0.95 - 0.08 * (i % 2);
    b.sheet('arm', Array.from({ length: 90 }, (_, j) => { const q = j / 89, c = 0.05 + 0.1 * Math.sin(q * 2.4), sway = 0.09 * q * Math.sin(TAU * (t - q * 0.7) + i), w = 0.085 * Math.sin(Math.PI * clamp(0.16 + 0.84 * q)) ** 0.7 + 0.004; return Array.from({ length: 13 }, (_, m) => { const v = m / 6 - 1, f = 0.04 * v * v * Math.sin(q * 38 + i * 2 + v * 1.2 + 3 * Math.sin(TAU * t)); return R(X * (c + f) - Z * v * w + sway, out[25][1] + 0.14 - L * q, Z * (c + f) + X * v * w + sway * 0.5); }); }));
  }
  return b;
}

export const mats = { bell: { color: '#a65f86', gloss: 0.85 }, inside: { color: '#6b3050', gloss: 0.3 }, arm: { color: '#cf94a4', gloss: 0.4 }, thread: { color: '#c78fa8', gloss: 0.4 } };
export function paint(name, u, up, side) {
  if (name === 'bell') { // paler toward the edge, with dark lines from the middle, and four rings showing through the top
    const a = Math.atan2(side, up), line = Math.max(0, Math.cos(a * 16)) ** 14 * ease(clamp((u - 0.42) / 0.25)), g = ((a / TAU) * 4 + 4) % 1, d = Math.hypot((g - 0.5) * 2.2, (u - 0.3) / 0.13), ring = Math.exp(-(((d - 0.72) / 0.2) ** 2));
    return ['bell', (0.92 + 0.55 * u * u) * (1 - 0.45 * line) * (1 + 0.6 * ring) * (u > 0.965 ? 1.3 : 1)];
  }
  if (name === 'arm') return ['arm', 1.1 + 0.55 * Math.abs(up) + 0.1 * Math.sin(u * 60)];
  if (name === 'inside') return ['inside', 1 - 0.4 * u];
  return ['thread', 1 - 0.3 * u];
}
export const creature = { view: { from: [-3.6, 0.7, 7.6], to: [0.0, 0.18, 0], fov: 13.5, size: 1000 }, motion: { seconds: 2.4, frames: 20 }, still: 0.02, step: 0.055, floating: true, fill: 0.34, build, mats, paint, base: 'bell', cell: 0.01 };
export { views } from './views.mjs';
