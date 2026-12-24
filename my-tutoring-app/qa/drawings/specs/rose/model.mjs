/** A red rose. Centimetres divided by three. */
import { Model, at, rad } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mesh, mix, oval, smooth, tube } from '../../kit/shapes.mjs';

export const view = { from: [-1.2, 3.2, 8.4], to: [0, 0.25, 0], fov: 25, size: 850 }, ground = false;
const green = { color: '#2f7424', gloss: 0.3 }, leafy = { color: '#37822a', gloss: 0.35 };

export function build() {
  const m = new Model(), Y = 1.15;
  m.part('stalk', () => { const p = smooth([[0.15, -1.75, 0], [0.05, -0.9, 0], [-0.03, 0, 0], [0, 1.0, 0]], 30); tube(m, p, 0.06, green, { n: 16, tag: 'stalk' }); for (const [i, s] of [[6, 1], [11, -1], [17, 1], [21, -1]]) { const [x, y, z] = p[i]; m.move(at(x + s * 0.04, y, z, s * -78), () => m.lathe({ line: [[0.05, 0], [0.02, 0.09], [0.001, 0.17]], n: 12, mat: paint('#6b3a1e', 0.3), over: 'stalk', tag: 'thorn' })); } });
  const leaf = (x0, y0, s, L, lift) => { const on = (u, v, o = 0) => { const b = 0.3 * L * Math.sin(Math.PI * u ** 0.8) ** 0.85 * (1 + 0.05 * Math.sin(u * 60)); return [x0 + s * L * u, y0 + lift * Math.sin(u * 2.1) - 0.3 * Math.abs(v) * b * -0.6 + o + v * b * -0.35, 0.05 + 0.1 * u + v * b * 0.9]; }; mesh(m, Array.from({ length: 27 }, (_, i) => Array.from({ length: 11 }, (_, j) => on(0.003 + (i / 26) * 0.994, j / 5 - 1))), { mat: leafy, ring: false, over: ['stalk', 'thorn'], tag: 'leaf' }); tube(m, Array.from({ length: 12 }, (_, i) => on((i / 11) * 0.93, 0, 0.012)), (u) => 0.02 * (1 - u) + 0.004, paint('#8fc258', 0.2), { n: 8, over: 'leaf', noShadow: true }); };
  m.part('leaves', () => { leaf(0.02, -0.55, -1, 1.15, 0.45); leaf(0.0, -0.15, 1, 1.05, 0.42); });
  // Petals stand in rings. Those behind the middle are painted from the outside in, those in front from the inside out.
  const rings = [{ n: 5, r: 0.86, h: 0.86, w: 0.78, lean: 0.34, y: -0.3 }, { n: 5, r: 0.66, h: 1.0, w: 0.76, lean: 0.2, y: -0.22 }, { n: 4, r: 0.47, h: 1.02, w: 0.9, lean: 0.1, y: -0.12 }, { n: 3, r: 0.3, h: 1.0, w: 1.12, lean: 0.03, y: -0.02 }, { n: 2, r: 0.16, h: 0.98, w: 1.5, lean: 0, y: 0.03 }];
  const all = []; rings.forEach((g, k) => { for (let i = 0; i < g.n; i++) { const a = (i / g.n) * 2 * Math.PI + k * 0.75 + 0.35; all.push({ ...g, k, a, front: Math.sin(a) > -0.05, z: Math.sin(a) * g.r }); } });
  all.sort((p, q) => (p.front !== q.front ? p.front - q.front : p.front ? q.k - p.k || p.z - q.z : p.k - q.k || p.z - q.z));
  m.part('flower', () => { const prev = ['stalk', 'thorn', 'leaf']; all.forEach((q, i) => { const tag = `p${i}`, shade = ['#c4121f', '#b81020', '#ad0e1e', '#a00c1b', '#920a18'][q.k];
    mesh(m, Array.from({ length: 13 }, (_, vi) => { const v = vi / 12; return Array.from({ length: 19 }, (_, ui) => { const u = ui / 9 - 1, fall = v * (1 - 0.2 * u * u * v), A = q.a + u * q.w * Math.min(1, 0.55 + v * 1.1), R = q.r * Math.sin(Math.min(1, 0.12 + v * 1.25) * Math.PI / 2) ** 0.8 + q.lean * v ** 5 * 1.1 - 0.02 * Math.abs(u) + 0.015 * i * 0.1; return [R * Math.cos(A), Y + q.y + q.h * (fall - 0.12 * (q.lean * 3) * v ** 7) - 0.12, R * Math.sin(A)]; }); }), { mat: { color: shade, gloss: 0.18, skin: ([, y]) => mix(linear('#7a0712'), linear(shade), (y - Y + 0.35) * 1.3) }, ring: false, over: prev.slice(), tag }); prev.push(tag); }); });
  m.part('cup', () => { const o = { over: ['stalk', ...all.map((_, i) => `p${i}`)] }; for (const a of [60, 125, 5, 178]) { const c = Math.cos(rad(a)), s = Math.sin(rad(a)); mesh(m, Array.from({ length: 11 }, (_, i) => { const u = i / 10, r = 0.06 + 0.62 * Math.sin(u * 1.5) , w = 0.12 * Math.sin(Math.PI * (0.15 + 0.85 * u)) + 0.003; return [-1, 0, 1].map(v => [r * c - v * w * s, Y - 0.5 + 0.34 * u * u - 0.12 * u, r * s + v * w * c]); }), { mat: green, ring: false, ...o, tag: 'sepal' }); } oval(m, [0, Y - 0.52, 0], [0.14, 0.13, 0.14], green, { n: 20, rows: 12, over: [...o.over, 'sepal'] }); });
  return m;
}
export { views } from './views.mjs';
