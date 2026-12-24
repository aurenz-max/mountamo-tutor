/** A lemon with a leaf. Decimetres times two and a half. */
import { Model, at, turnX } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, smooth, tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.1, 3.0, 8], to: [0.02, 0.62, 0], fov: 21, size: 900 };

export function build() {
  const m = new Model(), line = smooth([[0.001, -1.28], [0.09, -1.26], [0.17, -1.12], [0.42, -0.92], [0.68, -0.5], [0.74, 0], [0.68, 0.48], [0.4, 0.9], [0.17, 1.06], [0.13, 1.16], [0.06, 1.2], [0.001, 1.19]], 56);
  m.move(at(0, 0.74, 0, 76).multiply(turnX(14)), () => {
    m.part('lemon', () => turned(m, line, { n: 80, k: (a, y) => 1 + 0.009 * Math.sin(a * 23 + Math.sin(y * 19) * 3) * Math.sin(y * 25) + 0.012 * Math.sin(3 * a + y * 2), mat: { color: '#d9b40a', gloss: 0.42 }, tag: 'lemon' }));
    m.part('stalk', () => tube(m, [[0, 1.12, 0], [0, 1.22, 0], [0.02, 1.34, 0]], 0.05, paint('#5d7a22', 0.2), { n: 12, over: 'lemon', tag: 'stalk' }));
  });
  m.part('leaf', () => { const on = (u, v, o = 0) => { const b = 0.3 * Math.sin(Math.PI * u ** 0.75) ** 0.9; return [-1.28 + 0.98 * u, 1.05 + 0.52 * Math.sin(u * 1.9) + 0.4 * v * b + 0.1 * v * v * b + o, 0.12 + 0.12 * u - v * b * 0.9]; }; mesh(m, Array.from({ length: 27 }, (_, i) => Array.from({ length: 13 }, (_, j) => on(0.003 + (i / 26) * 0.994, j / 6 - 1))), { mat: { color: '#3f8a1f', gloss: 0.45 }, ring: false, over: ['lemon', 'stalk'], tag: 'leaf' }); tube(m, Array.from({ length: 13 }, (_, i) => on((i / 12) * 0.93, 0, 0.012)), (u) => 0.02 * (1 - u) + 0.004, paint('#9fce66', 0.2), { n: 8, over: 'leaf', noShadow: true }); for (let i = 1; i < 6; i++) for (const s of [-1, 1]) tube(m, Array.from({ length: 6 }, (_, k) => on(i * 0.15 + 0.1 * (k / 5), s * 0.8 * (k / 5), 0.01)), 0.006, paint('#8fc258', 0.2), { n: 6, over: 'leaf', noShadow: true }); });
  return m;
}
export { views } from './views.mjs';
