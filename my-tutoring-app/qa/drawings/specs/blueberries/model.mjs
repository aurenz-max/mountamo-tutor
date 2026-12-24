/** A heap of blueberries. Centimetres. */
import { Model, at, circle, turnX, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.0, 3.6, 7.8], to: [0, 0.52, 0.05], fov: 24, size: 850 };
const blue = { color: '#27407c', gloss: 0.3 }, dark = paint('#101a38', 0.05);

export function build() {
  const m = new Model(), R = 0.5, spots = [[-0.98, 0.5, -0.45, 20, 30], [0.0, 0.5, -0.6, -20, 20], [1.0, 0.5, -0.4, 35, 40], [-0.5, 0.5, 0.35, -40, 62], [0.52, 0.5, 0.38, 25, 70], [-1.42, 0.46, 0.42, -60, 50], [0.02, 1.28, -0.12, 10, 35], [1.5, 0.44, 0.5, 60, 15]];
  const order = spots.map((s, i) => i).sort((a, b) => (spots[a][1] > 1) - (spots[b][1] > 1) || spots[a][2] - spots[b][2]), prev = ['leaf'];
  m.part('leaves', () => { for (const [x, z, L, s] of [[1.0, -0.5, 1.25, 1], [-1.0, -0.6, 1.15, -1]]) { const on = (u, v, o = 0) => { const b = 0.34 * Math.sin(Math.PI * u ** 0.8) ** 0.9; return [x + s * L * u, 0.25 + 0.5 * Math.sin(u * 2) + v * v * 0.06 + o - v * b * 0.3, z - 0.1 * u + v * b]; }; mesh(m, Array.from({ length: 21 }, (_, i) => Array.from({ length: 9 }, (_, j) => on(0.003 + (i / 20) * 0.994, j / 4 - 1))), { mat: { color: '#3a8426', gloss: 0.4 }, ring: false, tag: 'leaf' }); tube(m, Array.from({ length: 10 }, (_, i) => on((i / 9) * 0.93, 0, 0.012)), (u) => 0.02 * (1 - u) + 0.004, paint('#8fc258', 0.2), { n: 8, over: 'leaf', noShadow: true, tag: 'leaf' }); } });
  // Each berry has a pale bloom and a small crown with five points.
  m.part('berries', () => order.forEach((i, k) => { const [x, y, z, turn, tilt] = spots[i], tag = `b${i}`; m.move(at(x, y, z).multiply(turnY(turn)).multiply(turnX(tilt)), () => { const q = i > 4 && i !== 6 ? 0.92 : 1; turned(m, Array.from({ length: 24 }, (_, j) => { const v = Math.PI - (j / 23) * (Math.PI - 0.32); return [R * q * Math.sin(v) + 1e-3, R * q * 0.92 * Math.cos(v)]; }), { n: 44, mat: { ...blue, color: i % 3 ? '#27407c' : '#30498a' }, over: prev.slice(), tag });
    const h = R * q * 0.87, up = { over: [...prev, tag], noShadow: true }; m.keep({ faces: [{ kind: 'cap', holes: [], n: m.dir([0, 1, 0]), p: circle(0.155, 24).map(([a, b]) => m.point([a, h, b])).reverse() }], mat: dark, ...up, tag: `c${i}` }); const f = []; for (let t = 0; t < 5; t++) { const a = (t / 5) * 2 * Math.PI, pt = (r, d, e) => m.point([r * Math.cos(a + d), h + e, r * Math.sin(a + d)]); f.push({ kind: 'cap', holes: [], n: m.dir([Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3]), p: [pt(0.13, -0.58, 0.01), pt(0.27, 0, 0.02), pt(0.13, 0.58, 0.01)].reverse() }); } m.keep({ faces: f, mat: paint('#3d5590', 0.15), over: [...up.over, `c${i}`], noShadow: true, tag: `c${i}` }); prev.push(tag, `c${i}`); }); }));
  return m;
}
export { views } from './views.mjs';
