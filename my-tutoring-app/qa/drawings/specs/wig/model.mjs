/** A long pink wig, lifted a little off a white head-shaped stand. Decimetres. */
import { Body } from '../../kit/flesh.mjs';
import { smooth } from '../../kit/shapes.mjs';

const TAU = 2 * Math.PI, tilt = (-11 * Math.PI) / 180;
/** Puts a point of the wig in its place above the stand. */
const on = ([x, y, z]) => [0.14 + x * Math.cos(tilt) - y * Math.sin(tilt), 2.75 + x * Math.sin(tilt) + y * Math.cos(tilt), z];
// The stand has a nose, lips and closed eyes pressed into it, all in the same white.
const bump = (x, y, cx, cy, w, h) => Math.exp(-(((x - cx) / w) ** 2) - ((y - cy) / h) ** 2);
const face = (x, y) => 0.2 * bump(x, y, 0, -0.42, 0.1, 0.11) + 0.12 * bump(x, y, 0, -0.22, 0.06, 0.2) - 0.09 * (bump(x, y, 0.27, -0.2, 0.15, 0.09) + bump(x, y, -0.27, -0.2, 0.15, 0.09)) + 0.05 * (bump(x, y, 0.27, -0.23, 0.11, 0.05) + bump(x, y, -0.27, -0.23, 0.11, 0.05)) + 0.09 * bump(x, y, 0, -0.67, 0.15, 0.035) + 0.09 * bump(x, y, 0, -0.76, 0.12, 0.04) - 0.03 * bump(x, y, 0, -0.71, 0.17, 0.02);

export function build() {
  const b = new Body(), ring = (n, f) => Array.from({ length: n }, (_, j) => f((j / n) * TAU));
  b.loft('stand', smooth([[0.02, 0], [0.62, 0], [0.66, 0.08], [0.4, 0.2], [0.27, 0.4], [0.26, 0.8], [0.34, 1.1]], 26).map(([r, y]) => ring(48, (a) => [r * Math.cos(a), y, r * Math.sin(a)])));
  b.loft('stand', Array.from({ length: 70 }, (_, i) => { const q = -Math.PI / 2 + 0.02 + (i / 69) * (Math.PI - 0.04), y = -0.2 + 0.98 * Math.sin(q); return ring(110, (a) => { const x = 0.72 * Math.cos(q) * Math.cos(a) * (1 + 0.14 * (y + 0.2)), z = 0.05 + 0.74 * Math.cos(q) * Math.sin(a); return [x, y + 2.0, z > 0.05 ? z + face(x, y) : z]; }); }));
  // Flat locks lie side by side and melt into one head of hair. They leave the front open under the fringe.
  const lock = (name, a, end, r) => { const c = Math.cos(a), s = Math.sin(a), line = smooth([[0.02, 0.92], [0.42, 0.86], [0.76, 0.56], [0.9, 0.08], [0.95, -0.42], [0.99, -0.92], [0.92, -1.4]].map(([q, y], i) => [c * q, y, 0.05 + s * q * 0.98]), 24).slice(0, Math.round(24 * end)); b.tube(name, line.filter((_, i) => i % 2 === 0 || i === line.length - 1).map((p, i, all) => { const u = i / (all.length - 1), w = r * Math.min(1, 0.6 + 2 * u) * (u > 0.9 ? 0.75 : 1); return [...on(p), w * 0.62, w]; }), { k: 0.05, axis: [-s, 0, c], steps: 2 }); };
  for (let k = 0; k < 15; k++) lock('hair', Math.PI - 0.3 + (k / 14) * (Math.PI + 0.6), 0.96 + 0.03 * Math.sin(k * 2.3), 0.21);
  for (let k = 0; k < 9; k++) lock('fringe', 0.36 + (k / 8) * (Math.PI - 0.72), 0.5, 0.2);
  return b;
}
export const mats = { hair: { color: '#b93280', gloss: 0.5 }, stand: { color: '#aeb5bf', gloss: 0.3 } };
export function paint(name, u, up, side, p) {
  if (name === 'stand') return name;
  const a = Math.atan2(p[2] - 0.05, p[0] - 0.14), v = p[1]; // strands run down from the crown
  return ['hair', 1 + 0.13 * Math.sin(a * 58 + 1.6 * Math.sin(v * 3.1 + a * 5)) + 0.1 * Math.sin(a * 107 + 2 * Math.sin(v * 2.3))];
}
export const creature = { view: { from: [-2.6, 3.4, 11], to: [0.08, 1.95, 0], fov: 19.5, size: 850 }, fill: 0.22, build, mats, paint, base: 'hair', cell: 0.02 };
