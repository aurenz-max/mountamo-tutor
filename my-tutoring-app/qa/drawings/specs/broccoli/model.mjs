/** A piece of broccoli. Centimetres divided by two. */
import { Model, add, dot, sub } from '../../kit/solids.mjs';
import { oval, smooth, tube, turned } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';

export const view = { from: [-1.1, 2.6, 8.2], to: [0, 1.12, 0], fov: 22, size: 780 };
const stem = { color: '#8fae52', gloss: 0.25 }, heads = ['#2c7a26', '#34862c', '#256c22', '#3c9032'];

export function build() {
  const m = new Model(), rnd = dice(23), tufts = [];
  m.part('stalk', () => { turned(m, smooth([[0.001, 0], [0.32, 0], [0.36, 0.05], [0.31, 0.4], [0.33, 0.8], [0.5, 1.15]], 24), { n: 60, k: (a) => 1 + 0.05 * Math.sin(5 * a), mat: stem, tag: 'stalk' }); for (const [x, y, z] of [[-0.8, 1.35, 0.1], [0.82, 1.32, 0.12], [-0.38, 1.3, 0.45], [0.42, 1.28, 0.45]]) tube(m, smooth([[x * 0.2, 0.55, z * 0.3], [x * 0.55, 0.86, z * 0.75], [x, y, z]], 12), (u) => 0.16 + 0.03 * u, stem, { n: 20, over: 'stalk', tag: 'stalk' }); });
  // Small round tufts cover seven domes.
  const domes = [[0, 1.62, -0.35, 0.72], [-0.72, 1.5, -0.1, 0.52], [0.74, 1.48, -0.08, 0.52], [0, 1.78, 0.02, 0.68], [-0.98, 1.3, 0.2, 0.4], [1.0, 1.28, 0.22, 0.4], [-0.45, 1.46, 0.42, 0.5], [0.45, 1.44, 0.45, 0.5]];
  domes.forEach(([cx, cy, cz, R], d) => { const n = Math.round(54 * R * R + 10); for (let i = 0; i < n; i++) { const y = 1 - (i / n) * 1.25, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996 + d, v = [r * Math.cos(a), y, r * Math.sin(a)], p = add([cx, cy, cz], v, R * 0.86); if (dot(v, sub(view.from, p)) < -0.8) continue; tufts.push([p, 0.135 + 0.05 * rnd(), d]); } });
  tufts.sort((a, b) => Math.hypot(...sub(view.from, b[0])) - Math.hypot(...sub(view.from, a[0])));
  m.part('head', () => tufts.forEach(([p, r, d], i) => oval(m, p, [r, r * 0.95, r], { color: heads[(i + d) % 4], gloss: 0.04 }, { n: 11, rows: 7, over: 'stalk', tag: 'tuft' })));
  return m;
}
export { views } from './views.mjs';
