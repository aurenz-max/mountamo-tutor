/** Two cherries on one stalk. Centimetres. */
import { Model, at } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, oval, smooth, tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.0, 2.8, 8.2], to: [0.08, 1.15, 0], fov: 23, size: 850 };
const red = { color: '#a80c1a', gloss: 0.9 }, green = { color: '#4f7a22', gloss: 0.25 };

export function build() {
  const m = new Model(), cherry = (x, z, tilt, tag, over) => m.move(at(x, 0.66, z, tilt), () => m.part('cherries', () => turned(m, smooth([[0.001, -0.62], [0.3, -0.6], [0.6, -0.32], [0.7, 0.06], [0.58, 0.42], [0.3, 0.58], [0.1, 0.52], [0.001, 0.44]], 44), { n: 64, k: (a, y) => 1 - 0.035 * Math.exp(-(((a - 1.9) / 0.22) ** 2)) * Math.max(0, y + 0.4), mat: red, over, tag })));
  cherry(0.72, -0.2, 8, 'right', []); cherry(-0.68, 0.18, -8, 'left', 'right');
  const top = [0.12, 2.5, -0.1], o = { over: ['left', 'right'] };
  m.part('stalks', () => { tube(m, smooth([[0.65, 1.12, -0.2], [0.62, 1.55, -0.16], [0.42, 2.05, -0.12], top], 26), (u) => 0.038 + 0.02 * u ** 5, green, { n: 14, ...o, tag: 'stalk' }); tube(m, smooth([[-0.6, 1.12, 0.18], [-0.5, 1.6, 0.1], [-0.22, 2.1, -0.02], top], 26), (u) => 0.038 + 0.02 * u ** 5, green, { n: 14, ...o, tag: 'stalk' }); oval(m, [0.12, 2.54, -0.1], [0.12, 0.08, 0.1], paint('#6b4a22', 0.15), { n: 18, rows: 10, over: 'stalk', tag: 'knot' }); });
  m.part('leaf', () => { const on = (u, v, e = 0) => { const b = 0.36 * Math.sin(Math.PI * u ** 0.8) ** 0.85 * (1 + 0.04 * Math.sin(u * 64)); return [0.14 + 1.3 * u, 2.52 + 0.24 * Math.sin(u * 2.4) - 0.24 * u - v * b * 0.45 + 0.1 * v * v * b + e, -0.08 + 0.15 * u + v * b * 0.9]; }; mesh(m, Array.from({ length: 27 }, (_, i) => Array.from({ length: 11 }, (_, j) => on(0.003 + (i / 26) * 0.994, j / 5 - 1))), { mat: { color: '#3a8426', gloss: 0.45 }, ring: false, over: ['stalk', 'knot', 'right'], tag: 'leaf' }); tube(m, Array.from({ length: 13 }, (_, i) => on((i / 12) * 0.93, 0, 0.012)), (u) => 0.02 * (1 - u) + 0.004, paint('#9fce66', 0.2), { n: 8, over: 'leaf', noShadow: true }); for (let i = 1; i < 6; i++) for (const s of [-1, 1]) tube(m, Array.from({ length: 6 }, (_, k) => on(i * 0.15 + 0.1 * (k / 5), s * 0.8 * (k / 5), 0.01)), 0.006, paint('#8fc258', 0.2), { n: 6, over: 'leaf', noShadow: true }); });
  return m;
}
export { views } from './views.mjs';
