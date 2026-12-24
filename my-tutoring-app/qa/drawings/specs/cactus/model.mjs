/** A cactus in a clay pot. Decimetres divided by two. */
import { Model, add, cross, sub, unit } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, oval, seen, smooth, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.1, 2.4, 8.6], to: [0.02, 1.42, 0], fov: 23, size: 800 };
const green = { color: '#2f8038', gloss: 0.2 }, clay = { color: '#b4552a', gloss: 0.15 }, soil = paint('#4a3020', 0), spine = paint('#efe6c8', 0.2);

export function build() {
  const m = new Model();
  m.part('pot', () => { turned(m, [[0.001, 0], [0.5, 0], [0.54, 0.04], [0.68, 0.62]], { n: 64, mat: clay, tag: 'pot' }); });
  m.part('soil', () => turned(m, [[0.765, 0.82], [0.4, 0.84], [0.001, 0.86]], { n: 48, mat: soil, over: 'pot', tag: 'soil' }));
  // A ribbed stem along any line, with spines standing on its ribs.
  const stem = (line, r, K, over, tag) => { const L = line.length - 1, sp = []; const rows = line.map((p, i) => { const d = unit(sub(line[Math.min(L, i + 1)], line[Math.max(0, i - 1)])), u = unit(cross(d, [0, 0, 1])), v = cross(d, u), end = (L - i) / 7, R = r * (end < 1 ? Math.sqrt(Math.max(0.0004, 1 - (1 - end) ** 2)) : 1); if (i % 4 === 2) for (let k = 0; k < K; k++) { const a = (k / K) * 2 * Math.PI, n = add(u.map(q => q * Math.cos(a)), v, Math.sin(a)), at3 = add(p, n, R * 1.08); if (seen(m, view, at3, n)) sp.push([at3, n, d]); } return Array.from({ length: K * 7 }, (_, j) => { const a = (j / (K * 7)) * 2 * Math.PI, q = R * (0.93 + 0.14 * Math.abs(Math.cos((a * K) / 2)) ** 1.5); return add(add(p, u, q * Math.cos(a)), v, q * Math.sin(a)); }); }); mesh(m, rows, { mat: green, over, tag }); const f = []; for (const [p, n, d] of sp) for (const s of [-1, 0, 1]) { const w = cross(n, d), tip = add(add(add(p, n, 0.1), d, s * 0.05 + 0.02), w, s * 0.05), side = unit(cross(sub(tip, p), sub(view.from, p))); f.push({ kind: 'cap', holes: [], n: unit(sub(view.from, p)), p: [add(p, side, 0.011), tip, add(p, side, -0.011)] }); } m.keep({ faces: f, mat: spine, over: [tag, ...over], tag: `${tag}s`, noShadow: true }); };
  const b = ['soil', 'pot'];
  m.part('cactus', () => { stem(smooth([[-0.25, 1.35, 0], [-0.68, 1.38, 0], [-0.86, 1.6, 0], [-0.88, 2.18, 0]], 26), 0.19, 8, b, 'left'); stem(smooth([[0.25, 1.68, 0], [0.62, 1.7, 0], [0.8, 1.9, 0], [0.82, 2.36, 0]], 24), 0.17, 8, b, 'right'); stem(Array.from({ length: 40 }, (_, i) => [0, 0.78 + (i / 39) * 1.95, 0]), 0.37, 11, [...b, 'left', 'right', 'lefts', 'rights'], 'main'); });
  m.part('flower', () => { const o = { over: ['main', 'mains', 'left', 'right'] }; for (let k = 0; k < 9; k++) { const a = (k / 9) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); mesh(m, Array.from({ length: 8 }, (_, i) => { const u = i / 7, w = 0.075 * Math.sin(Math.PI * (0.15 + 0.82 * u)); return [-1, 0, 1].map(v => [(0.03 + 0.24 * u) * c - v * w * s, 2.72 + 0.17 * Math.sin(u * 1.7), (0.03 + 0.24 * u) * s + v * w * c]); }), { mat: { color: '#e0508c', gloss: 0.2, glow: 0.45 }, ring: false, ...o, tag: 'petal' }); } oval(m, [0, 2.8, 0], [0.08, 0.06, 0.08], paint('#e8b010', 0.1), { n: 16, rows: 10, over: [...o.over, 'petal'] }); });
  m.part('rim', () => turned(m, [[0.68, 0.6], [0.78, 0.62], [0.8, 0.86], [0.76, 0.89], [0.72, 0.87]], { n: 64, mat: clay, over: ['pot', 'soil', 'main', 'mains'], tag: 'rim' }));
  return m;
}
export { views } from './views.mjs';
