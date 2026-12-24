/** A peach and half a peach. Centimetres divided by three. */
import { Model, at, circle, turnX, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mesh, mix, oval, smooth, tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.1, 2.8, 8], to: [0.25, 0.9, 0], fov: 24, size: 800 };
const warm = linear('#e07a3c'), rosy = linear('#c02c30'), gold = linear('#eda94e');
const peel = { color: '#e07a3c', gloss: 0.12, skin: ([x, y, z]) => { const k = 0.68 + 0.55 * x + 0.3 * (y - 0.9) + 0.1 * Math.sin(x * 5 + z * 4); return k > 0.5 ? mix(warm, rosy, (k - 0.5) * 1.5) : mix(gold, warm, k * 2); } };

export function build() {
  const m = new Model(), crease = 1.95;
  m.move(at(-0.45, 0, -0.25), () => {
    m.part('peach', () => turned(m, smooth([[0.001, 0.02], [0.24, 0], [0.7, 0.24], [0.99, 0.74], [0.97, 1.2], [0.7, 1.62], [0.34, 1.76], [0.12, 1.68], [0.001, 1.6]], 56), { n: 96, k: (a, y) => { const d = Math.atan2(Math.sin(a - crease), Math.cos(a - crease)); return 1 - 0.12 * Math.exp(-((d / 0.12) ** 2)) * (0.45 + 0.35 * y) + 0.02 * Math.exp(-((d / 0.5) ** 2)); }, mat: peel, tag: 'peach' }));
    m.part('leaf', () => { const on = (u, v, e = 0) => { const b = 0.28 * Math.sin(Math.PI * u ** 0.75) ** 0.85 * (1 + 0.03 * Math.sin(u * 60)); return [0.05 + 1.12 * u, 1.86 + 0.42 * Math.sin(u * 2.3) - 0.1 * u - v * b * 0.45 + 0.1 * v * v * b + e, 0.02 + 0.15 * u + v * b * 0.9]; }; mesh(m, Array.from({ length: 27 }, (_, i) => Array.from({ length: 11 }, (_, j) => on(0.003 + (i / 26) * 0.994, j / 5 - 1))), { mat: { color: '#3a8426', gloss: 0.4 }, ring: false, over: ['peach'], tag: 'leaf' }); tube(m, Array.from({ length: 13 }, (_, i) => on((i / 12) * 0.93, 0, 0.012)), (u) => 0.02 * (1 - u) + 0.004, paint('#9fce66', 0.2), { n: 8, over: 'leaf', noShadow: true }); });
  });
  // The half shows its orange flesh and the wrinkled stone.
  m.move(at(1.12, 0.74, 0.62).multiply(turnY(-16)).multiply(turnX(-26)), () => { const o = Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * 2 * Math.PI, d = Math.abs(a - Math.PI / 2); return [0.7 * Math.cos(a), 0.68 * Math.sin(a) - 0.09 * Math.exp(-((d / 0.2) ** 2))]; });
    m.part('half', () => { mesh(m, Array.from({ length: 16 }, (_, i) => { const v = (i / 15) * (Math.PI / 2); return o.map(([x, y]) => [x * Math.max(1e-3, Math.sin(v)), y * Math.max(1e-3, Math.sin(v)), -0.62 * Math.cos(v)]); }), { mat: peel, over: 'peach', tag: 'half' }); const cap = (k, z, mat, tag, over) => m.keep({ faces: [{ kind: 'cap', holes: [], n: m.dir([0, 0, 1]), p: o.map(([x, y]) => m.point([x * k, y * k, z])) }], mat, tag, over: ['peach', 'half', ...over] }); cap(1, 0, paint('#c8502c', 0.2), 'c1', []); cap(0.95, 0.003, paint('#dc8a2c', 0.5), 'c2', ['c1']); cap(0.8, 0.005, paint('#e8a640', 0.5), 'c3', ['c1', 'c2']); m.keep({ faces: [{ kind: 'cap', holes: [], n: m.dir([0, 0, 1]), p: circle(1, 32).map(([x, y]) => m.point([0.33 * x, -0.03 + 0.42 * y, 0.007])) }], mat: paint('#b83a1c', 0.3), over: ['peach', 'half', 'c1', 'c2', 'c3'], tag: 'c4' }); oval(m, [0, -0.03, 0], [0.24, 0.33, 0.13], { color: '#7c2c18', gloss: 0.15 }, { n: 28, rows: 16, over: ['peach', 'half', 'c1', 'c2', 'c3', 'c4'], shape: ([x, y, z]) => [x * (1 - 0.25 * Math.max(0, y)), y, z * (1 + 0.12 * Math.sin(x * 50) * Math.sin(y * 40))] }); }); });
  return m;
}
export { views } from './views.mjs';
