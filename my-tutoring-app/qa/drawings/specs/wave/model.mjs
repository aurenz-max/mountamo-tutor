/** A big sea wave curling over, with white foam. One unit is about a metre. */
import { Body } from '../../kit/flesh.mjs';

const TAU = 2 * Math.PI, clamp = (t) => Math.max(0, Math.min(1, t)), ease = (t) => t * t * (3 - 2 * t);
const DEPTH = 1.5;
/** The wave seen from its side: up the back, over the top and round to the tip of the curl. */
const LINE = [[2.5, 0.12], [1.9, 0.3], [1.3, 0.85], [0.7, 1.5], [0.05, 1.92], [-0.55, 1.98], [-1.02, 1.72], [-1.22, 1.3], [-1.12, 1.0]];
/** The face of the wave, from the flat water in front up under the curl. */
const FACE = [[-2.5, 0.1], [-1.7, 0.12], [-0.9, 0.22], [-0.3, 0.52], [0.02, 0.98], [-0.05, 1.4], [-0.35, 1.68], [-0.75, 1.68], [-1.0, 1.42], [-1.12, 1.0]];

function run(pts, n) {
  const out = [];
  for (let i = 0; i < n; i++) { const q = (i / (n - 1)) * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(q)), t = q - k, [a, b, c, d] = [pts[k - 1] ?? pts[k], pts[k], pts[k + 1], pts[k + 2] ?? pts[k + 1]]; out.push(b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); }
  return out;
}

export function build(t = 0) {
  const b = new Body(), N = 26, z = (j) => -DEPTH + (2 * DEPTH * j) / N;
  // The curl is a little higher and further on in the middle, and it breathes as the wave rolls.
  const bend = ([x, y], w) => { const k = ease(clamp(y / 1.9)), q = 0.05 * Math.sin(TAU * t + w * 1.6); return [x - 0.16 * k * Math.cos(w * 1.1) + q * k, y * (0.95 + 0.07 * Math.cos(w * 1.2)) + 0.03 * Math.sin(TAU * t + x * 2) * (1 - k)]; };
  const sheet = (name, pts) => b.sheet(name, pts.map((p) => Array.from({ length: N + 1 }, (_, j) => { const w = z(j); return [...bend(p, w), w]; })));
  const back = run(LINE, 46), face = run(FACE, 54);
  sheet('back', back); sheet('face', face);
  // The cut side nearest the child shows clear deep water.
  const near = [...face, ...back.slice().reverse()].map((p) => bend(p, DEPTH)), low = (x) => Math.max(0, 0.0 * x), rows = 14;
  const outer = back.map((p) => bend(p, DEPTH)).reverse(), inner = run(FACE, 46).map((p) => bend(p, DEPTH)).reverse();
  b.sheet('side', Array.from({ length: rows }, (_, i) => outer.map((p, j) => { const q = inner[j], k = i / (rows - 1); return [p[0] + (q[0] - p[0]) * k, low(p[0]) + p[1] + (q[1] - p[1]) * k, DEPTH]; })));
  // Foam: soft balls along the tip of the curl and where it lands.
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 54; i++) { const w = -DEPTH + (2 * DEPTH * (i + 0.5)) / 54, tip = bend(LINE.at(-1), w), r = 0.09 + 0.08 * rnd(), s = 0.05 * Math.sin(TAU * (t + rnd())); b.tube('foam', [[tip[0] - 0.02 + (rnd() - 0.5) * 0.22 + s, tip[1] + (rnd() - 0.3) * 0.3 - s, w, r, r]], { k: 0.05 }); }
  for (let i = 0; i < 70; i++) { const w = (rnd() * 2 - 1) * DEPTH * 0.98, r = 0.07 + 0.11 * rnd(), s = 0.05 * Math.sin(TAU * (t + rnd())); b.tube('foam', [[-1.45 - rnd() * 0.75, 0.13 + 0.1 * rnd() + s, w, r, r * 1.2]], { k: 0.06 }); }
  for (let i = 0; i < 12; i++) { const w = (rnd() * 2 - 1) * DEPTH, u = (t + rnd()) % 1, r = 0.05 * Math.sin(Math.PI * u) * (0.6 + 0.6 * rnd()) + 0.004; b.tube('drop', [[-1.25 - 0.9 * u - 0.2 * rnd(), 1.35 + 0.7 * rnd() + 1.0 * u - 1.9 * u * u, w, r, r]], { k: 0.01 }); }
  return b;
}
export const mats = { deep: { color: '#0c5590', gloss: 0.8 }, water: { color: '#15809c', gloss: 0.9 }, foam: { color: '#d3e0e8', gloss: 0.15 } };
export function paint(name, u, up, side, p) {
  if (name === 'foam' || name === 'drop') return 'foam';
  const streak = Math.sin(p[2] * 9 + 2 * Math.sin(u * 7 + p[2] * 2)) * Math.sin(p[2] * 23 + 3 * Math.sin(u * 5));
  if (name === 'face') return u > 0.4 && streak > 0.42 + 0.3 * Math.sin(u * 9) ? 'foam' : ['water', 0.8 + 0.7 * u];
  if (name === 'side') return ['water', 0.6 + 0.35 * p[1]];
  return u > 0.62 && streak > 1.3 - 1.05 * u ? 'foam' : ['deep', 0.9 + 0.4 * u];
}
export const creature = { view: { from: [-6.6, 3.1, 8.6], to: [-0.05, 0.92, 0], fov: 21, size: 900 }, motion: { seconds: 2.4, frames: 20 }, fill: 0.3, build, mats, paint, base: 'deep', cell: 0.022 };
