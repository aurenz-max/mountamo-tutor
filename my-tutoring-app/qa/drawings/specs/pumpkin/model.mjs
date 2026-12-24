/** A pumpkin. Decimetres. */
import { Model, circle, unit } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, smooth, tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.1, 2.8, 8], to: [0, 0.92, 0], fov: 23, size: 850 };

export function build() {
  const m = new Model(), K = 11, ribs = (a, y) => { const f = Math.abs(Math.sin((a * K) / 2 + 0.3)); return 0.9 + 0.13 * f ** 0.55 * Math.min(1, 0.35 + Math.sin(Math.min(1, Math.max(0, y / 1.6)) * Math.PI)); };
  m.part('pumpkin', () => turned(m, smooth([[0.001, 0.12], [0.35, 0.02], [0.8, 0.12], [1.22, 0.46], [1.32, 0.86], [1.16, 1.28], [0.76, 1.56], [0.36, 1.6], [0.12, 1.5], [0.001, 1.46]], 50), { n: 132, k: ribs, mat: { color: '#d4650a', gloss: 0.4 }, tag: 'pumpkin' }));
  m.part('stalk', () => { const p = smooth([[0, 1.44, 0], [0.0, 1.64, 0], [0.06, 1.86, 0.03], [0.24, 2.04, 0.06]], 22); mesh(m, p.map(([x, y, z], i) => { const u = i / 21, r = 0.13 + 0.1 * (1 - u) ** 4 + 0.03 * u ** 4, lean = u * 0.8; return Array.from({ length: 50 }, (_, j) => { const a = (j / 50) * 2 * Math.PI, q = r * (1 + 0.14 * Math.cos(5 * a)); return [x + q * Math.cos(a) * Math.cos(lean), y - q * Math.cos(a) * Math.sin(lean), z + q * Math.sin(a)]; }); }), { mat: { color: '#5c7a2a', gloss: 0.15 }, over: 'pumpkin', tag: 'stalk' }); const e = p.at(-1); m.keep({ faces: [{ kind: 'cap', holes: [], n: unit([0.72, 0.7, 0]), p: circle(0.155, 24).map(([a, b]) => [e[0] + a * 0.7, e[1] - a * 0.72, e[2] + b]).reverse() }], mat: paint('#b3a566', 0.05), over: ['stalk', 'pumpkin'] }); });
  m.part('vine', () => { const p = smooth([[0.05, 1.6, 0.12], [-0.3, 1.74, 0.35], [-0.62, 1.66, 0.62], [-0.8, 1.42, 0.86]], 16), curl = Array.from({ length: 44 }, (_, i) => { const a = i * 0.36, r = 0.11 - i * 0.0012; return [-0.8 - 0.02 + r * Math.cos(a) - 0.11, 1.42 - i * 0.012, 0.88 + r * Math.sin(a) + 0.02 + i * 0.006]; }); tube(m, [...p, ...curl.slice(3)], 0.022, paint('#5f9a30', 0.3), { n: 10, up: [0, 1, 0], over: ['pumpkin', 'stalk'] }); });
  return m;
}
export { views } from './views.mjs';
