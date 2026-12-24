/** A bunch of purple grapes. Centimetres times two. */
import { Model, at } from '../../kit/solids.mjs';
import { mesh, oval, smooth, tube } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';

export const view = { from: [-1.2, 1.4, 9], to: [0, 0.1, 0], fov: 23, size: 900 }, ground = false;
const skins = ['#5a1f78', '#6a2788', '#4d1a6c'].map(color => ({ color, gloss: 0.75 })), green = { color: '#437f22', gloss: 0.25 }, wood = { color: '#6d4a22', gloss: 0.15 };

export function build() {
  const m = new Model(), rnd = dice(5), all = [];
  // Rings of grapes round the stalk, wide at the top and one alone at the bottom.
  [[0.82, 0.66, 7], [0.42, 0.78, 8], [0.0, 0.66, 7], [-0.42, 0.5, 5], [-0.82, 0.32, 4], [-1.22, 0.02, 1]].forEach(([y, r, n], k) => { for (let i = 0; i < n; i++) { const a = ((i + (k % 2) / 2) / n) * 2 * Math.PI + 0.3; all.push([r * Math.cos(a), y + 0.08 * (rnd() - 0.5), r * Math.sin(a), 0.29 + 0.02 * rnd(), k]); } });
  all.push([0.02, 0.62, 0.62, 0.3, 0], [0, 0.15, 0.7, 0.29, 0]);
  all.sort((a, b) => a[2] - b[2]);
  m.part('stalk', () => tube(m, smooth([[0, 0.8, 0], [0.02, 1.25, 0], [-0.08, 1.7, 0.02]], 10), 0.06, wood, { n: 12, tag: 'stalk' }));
  m.part('grapes', () => all.filter(g => g[2] > -0.45).forEach(([x, y, z, r], i) => oval(m, [x, y, z], [r, r * 1.08, r], skins[i % 3], { n: 26, rows: 14, tag: `g${i}`, over: ['stalk', ...Array.from({ length: i }, (_, q) => `g${q}`)] })));
  m.part('leaf', () => m.move(at(0.05, 1.3, 0.35, -18), () => {
    const edge = (a) => 0.72 * (1 + 0.24 * Math.cos(5 * a) + 0.05 * Math.sin(23 * a)) * (1 - 0.32 * Math.max(0, -Math.cos(a)) ** 3), on = (a, u, o = 0) => { const r = edge(a) * u; return [0.5 + r * Math.cos(a), r * Math.sin(a) * 0.9, 0.12 - 0.28 * u * u + 0.05 * Math.cos(5 * a) * u + o]; };
    mesh(m, Array.from({ length: 12 }, (_, i) => Array.from({ length: 80 }, (_, j) => on((j / 80) * 2 * Math.PI, Math.max(0.01, i / 11)))), { mat: green, both: true, over: ['stalk', ...all.map((_, q) => `g${q}`)], tag: 'leaf' });
    for (let k = -2; k <= 2; k++) tube(m, Array.from({ length: 9 }, (_, i) => on((k * 2 * Math.PI) / 5, 0.02 + (i / 8) * 0.86, 0.012)), (u) => 0.02 * (1 - u) + 0.005, { color: '#9cc766', gloss: 0.1 }, { n: 8, over: 'leaf', noShadow: true });
  }));
  return m;
}
export { views } from './views.mjs';
