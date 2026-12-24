/** A ripe tomato. Decimetres times two. */
import { Model } from '../../kit/solids.mjs';
import { mesh, smooth, tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.1, 3.6, 7.8], to: [0, 0.74, 0], fov: 21, size: 850 };

export function build() {
  const m = new Model(), R = 0.98, ribs = (a, y) => 1 + 0.03 * Math.cos(5 * a + 0.6) * Math.min(1, Math.max(0, (y + 0.1) / 1.0)) - 0.02 * Math.cos(10 * a) * Math.max(0, y - 0.6);
  m.part('tomato', () => turned(m, smooth([[0.001, 0.03], [0.3, 0], [0.68, 0.12], [0.94, 0.42], [R, 0.76], [0.88, 1.12], [0.6, 1.36], [0.32, 1.42], [0.14, 1.36], [0.001, 1.28]], 56), { n: 84, k: ribs, mat: { color: '#c4160e', gloss: 0.8 }, tag: 'tomato' }));
  const green = { color: '#3a8420', gloss: 0.25 };
  m.part('top', () => { for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * Math.PI + 0.3, L = 0.56 + 0.08 * Math.sin(i * 2.3), c = Math.cos(a), s = Math.sin(a); mesh(m, Array.from({ length: 15 }, (_, k) => { const u = k / 14, r = 0.03 + L * u, w = 0.1 * Math.sin(Math.PI * (0.18 + 0.82 * u)) + 0.002, y = 1.36 + 0.13 * Math.sin(u * 2.6) - (u > 0.55 ? (u - 0.55) * 0.1 : 0) + 0.07 * (u > 0.8 ? (u - 0.8) * 5 : 0); return [-1, 0, 1].map(v => [r * c - v * w * s, y - 0.02 * Math.abs(v), r * s + v * w * c]); }), { mat: green, ring: false, over: 'tomato', tag: 'leaf' }); } tube(m, smooth([[0, 1.34, 0], [0.01, 1.5, 0], [0.07, 1.66, 0.02]], 10), (u) => 0.055 - 0.012 * u, green, { n: 16, over: ['leaf', 'tomato'] }); });
  return m;
}
export { views } from './views.mjs';
