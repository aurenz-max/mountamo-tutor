/** A potato and half a potato. Centimetres divided by two. */
import { Model, at, rad, turnX, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mesh, mix, seen, smooth, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.1, 3.0, 8], to: [0.05, 0.62, 0.05], fov: 23, size: 850 };
const skin = { color: '#a9773c', gloss: 0.12, skin: ([x, y, z]) => mix(linear('#b98848'), linear('#8f5f2c'), 0.4 + 0.3 * Math.sin(x * 7 + y * 4) * Math.sin(z * 6 + 1) + 0.12 * Math.sin(x * 31 + z * 27) * Math.sin(y * 29)) }, eye = paint('#5e3c18', 0.05);

export function build() {
  const m = new Model(), knob = (a, y) => 1 + 0.05 * Math.sin(2 * a + 1) + 0.035 * Math.sin(3 * a + y * 3) + 0.03 * Math.sin(5 * a - y * 4);
  m.move(at(-0.42, 0.72, -0.25, 82).multiply(turnX(-8)), () => {
    const line = smooth([[0.001, -1.22], [0.3, -1.16], [0.62, -0.82], [0.74, -0.2], [0.7, 0.4], [0.56, 0.86], [0.26, 1.12], [0.001, 1.17]], 44); m.part('potato', () => turned(m, line, { n: 64, k: knob, mat: skin, tag: 'whole' }));
    m.part('eyes', () => { for (const [a, y, r] of [[80, 0.3, 0.06], [120, -0.35, 0.07], [60, -0.65, 0.05], [150, 0.5, 0.05], [100, 0.85, 0.045], [35, 0.1, 0.055], [170, -0.2, 0.05]]) { const A = rad(a), at3 = (da, dy) => { const yy = y + dy, R = line.reduce((b, q) => (Math.abs(q[1] - yy) < Math.abs(b[1] - yy) ? q : b))[0] * knob(A + da, yy) + 0.006; return [R * Math.cos(A + da), yy, R * Math.sin(A + da)]; }; if (!seen(m, view, at3(0, 0), [Math.cos(A), 0, Math.sin(A)])) continue; m.hose({ pts: Array.from({ length: 7 }, (_, i) => { const q = -1 + i / 3; return at3((q * r) / 0.7, 0.025 * (1 - q * q)); }), r: 0.011, mat: eye, over: 'whole', noShadow: true }); } });
  });
  m.move(at(0.98, 0.52, 0.62).multiply(turnY(-22)).multiply(turnX(-30)), () => { const o = Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * 2 * Math.PI; return [0.74 * Math.cos(a) * (1 + 0.04 * Math.sin(2 * a + 1)), 0.55 * Math.sin(a) * (1 + 0.05 * Math.sin(3 * a))]; });
    m.part('half', () => { mesh(m, Array.from({ length: 16 }, (_, i) => { const v = (i / 15) * (Math.PI / 2); return o.map(([x, y]) => [x * Math.max(1e-3, Math.sin(v)), y * Math.max(1e-3, Math.sin(v)), -0.55 * Math.cos(v)]); }), { mat: skin, over: 'whole', tag: 'half' }); const cap = (k, z, mat, tag, over) => m.keep({ faces: [{ kind: 'cap', holes: [], n: m.dir([0, 0, 1]), p: o.map(([x, y]) => m.point([x * k, y * k, z])) }], mat, tag, over }); cap(1, 0, paint('#b98c4c', 0.1), 'c1', ['whole', 'half']); cap(0.965, 0.003, paint('#e2cb82', 0.3), 'c2', ['whole', 'half', 'c1']); cap(0.8, 0.005, paint('#ecd99a', 0.3), 'c3', ['whole', 'half', 'c1', 'c2']); }); });
  return m;
}
export { views } from './views.mjs';
