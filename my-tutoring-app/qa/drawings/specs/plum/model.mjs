/** A plum and half a plum. Centimetres divided by two. */
import { Model, at, turnX, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mesh, mix, oval, smooth, tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.1, 3.0, 8], to: [0.1, 0.72, 0], fov: 22, size: 850 };
const deep = linear('#4a1850'), rosy = linear('#7a2050'), bloom = linear('#7a6aa8');
const peel = { color: '#4a1850', gloss: 0.5, skin: ([x, y, z]) => mix(mix(deep, rosy, 0.5 + 0.5 * Math.sin(x * 2.5 + z)), bloom, 0.32 * Math.max(0, Math.sin(x * 3 + 1.5) * Math.sin(y * 4 + z * 3))) };

export function build() {
  const m = new Model(), crease = 2.0;
  m.move(at(-0.55, 0, -0.2), () => {
    m.part('plum', () => turned(m, smooth([[0.001, 0.02], [0.24, 0], [0.62, 0.22], [0.82, 0.7], [0.76, 1.18], [0.5, 1.5], [0.24, 1.56], [0.08, 1.48], [0.001, 1.44]], 52), { n: 80, k: (a, y) => { const d = Math.atan2(Math.sin(a - crease), Math.cos(a - crease)); return 1 - 0.06 * Math.exp(-((d / 0.12) ** 2)) * (0.4 + 0.4 * y); }, mat: peel, tag: 'plum' }));
    m.part('stalk', () => tube(m, smooth([[0, 1.42, 0], [0.01, 1.68, 0], [0.09, 1.9, 0.02]], 10), (u) => 0.036 + 0.014 * u, paint('#6b4a22', 0.15), { n: 12, over: 'plum', tag: 'stalk' }));
    m.part('leaf', () => { const on = (u, v, e = 0) => { const b = 0.26 * Math.sin(Math.PI * u ** 0.8) ** 0.85 * (1 + 0.04 * Math.sin(u * 60)); return [0.05 + 0.95 * u, 1.72 + 0.34 * Math.sin(u * 2.3) - v * b * 0.45 + 0.1 * v * v * b + e, 0.02 + 0.12 * u + v * b * 0.9]; }; mesh(m, Array.from({ length: 25 }, (_, i) => Array.from({ length: 11 }, (_, j) => on(0.003 + (i / 24) * 0.994, j / 5 - 1))), { mat: { color: '#3a8426', gloss: 0.4 }, ring: false, over: ['plum', 'stalk'], tag: 'leaf' }); tube(m, Array.from({ length: 13 }, (_, i) => on((i / 12) * 0.93, 0, 0.012)), (u) => 0.018 * (1 - u) + 0.004, paint('#9fce66', 0.2), { n: 8, over: 'leaf', noShadow: true }); });
  });
  // The half shows its yellow flesh and the stone.
  m.move(at(0.95, 0.66, 0.6).multiply(turnY(-16)).multiply(turnX(-26)), () => { const o = Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * 2 * Math.PI, d = Math.abs(a - Math.PI / 2); return [0.7 * Math.cos(a), 0.68 * Math.sin(a) - 0.09 * Math.exp(-((d / 0.2) ** 2))]; });
    m.part('half', () => { mesh(m, Array.from({ length: 16 }, (_, i) => { const v = (i / 15) * (Math.PI / 2); return o.map(([x, y]) => [x * Math.max(1e-3, Math.sin(v)), y * Math.max(1e-3, Math.sin(v)), -0.62 * Math.cos(v)]); }), { mat: peel, over: 'plum', tag: 'half' }); const cap = (k, z, mat, tag, over) => m.keep({ faces: [{ kind: 'cap', holes: [], n: m.dir([0, 0, 1]), p: o.map(([x, y]) => m.point([x * k, y * k, z])) }], mat, tag, over: ['plum', 'half', ...over] }); cap(1, 0, paint('#7a2050', 0.4), 'c1', []); cap(0.95, 0.003, paint('#d9942c', 0.5), 'c2', ['c1']); cap(0.8, 0.005, paint('#e4b04a', 0.5), 'c3', ['c1', 'c2']); oval(m, [0, -0.03, 0], [0.24, 0.33, 0.13], { color: '#7a4a20', gloss: 0.3 }, { n: 28, rows: 16, over: ['plum', 'half', 'c1', 'c2', 'c3'], shape: ([x, y, z]) => [x * (1 - 0.25 * Math.max(0, y)), y, z] }); }); });
  return m;
}
export { views } from './views.mjs';
