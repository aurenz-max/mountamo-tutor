/** A striped winter scarf, wrapped as if round a neck. Decimetres. */
import { Model, add, cross, dot, rad, sub, unit } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, smooth, tube, cushion } from '../../kit/shapes.mjs';

export const view = { from: [-0.9, 2.6, 9], to: [0.05, -0.12, 0], fov: 23, size: 800 }, ground = false;
const red = paint('#b81222', 0.05), white = paint('#d8d2c4', 0.05);

export function build() {
  const m = new Model();
  // Cloth along a line, cut into stripes; ribs run along it.
  const cloth = (line, w, d, up, stripes, over, tag) => { const L = line.length - 1; for (let s = 0; s < stripes; s++) { const a = Math.round((s / stripes) * L), b = Math.round(((s + 1) / stripes) * L), rows = []; for (let i = a; i <= b; i++) { const p = line[i], t = unit(sub(line[Math.min(L, i + 1)], line[Math.max(0, i - 1)])), v = unit(sub(up(i / L), t.map(q => q * dot(up(i / L), t)))), n = cross(t, v), W = typeof w === 'function' ? w(i / L) : w; rows.push(Array.from({ length: 60 }, (_, j) => { const q = (j / 60) * 2 * Math.PI, c = Math.cos(q), e = Math.sin(q), rib = 1 + 0.05 * Math.sin(q * 30); return add(add(p, v, W * Math.sign(c) * Math.abs(c) ** 0.7), n, d * Math.sign(e) * Math.abs(e) ** 0.7 * rib); })); } mesh(m, rows, { mat: s % 2 ? white : red, over: [...over, ...(s ? [`${tag}${(s - 1) % 2}`] : [])], tag: `${tag}${s % 2}` }); } };
  const ring = (a0, a1) => Array.from({ length: 61 }, (_, i) => { const a = rad(a0 + ((a1 - a0) * i) / 60); return [0.98 * Math.cos(a), 0.92 + 0.12 * Math.sin(a) * -1 - 0.1 * Math.max(0, Math.sin(a)), 0.66 * Math.sin(a)]; }), Y = () => [0, 1, 0];
  m.part('neck', () => { cloth(ring(180, 360), 0.3, 0.13, Y, 6, [], 'back'); });
  const back = ['back0', 'back1'];
  m.part('tails', () => { const X = () => [1, 0, 0];
    const tail = (x0, x1, y1, z, over, tag, n) => { const line = smooth([[x0, 0.72, z - 0.05], [x0 + (x1 - x0) * 0.4, 0.2, z + 0.02], [x1 * 0.95, -0.6, z], [x1, y1, z - 0.05]], 60); cloth(line, (u) => 0.27 + 0.06 * u, 0.07, X, n, over, tag); for (let i = 0; i < 13; i++) tube(m, [[x1 - 0.31 + i * 0.052, y1 + 0.03, z - 0.05], [x1 - 0.33 + i * 0.055, y1 - 0.14, z - 0.03], [x1 - 0.34 + i * 0.057, y1 - 0.3, z - 0.04]], 0.021, i % 2 ? white : red, { n: 8, over: [...over, `${tag}0`, `${tag}1`], tag: `${tag}f` }); };
    tail(0.5, 0.78, -1.15, 0.6, back, 'long', 9); tail(0.34, 0.2, -1.6, 0.74, [...back, 'long0', 'long1', 'longf'], 'near', 11); });
  const all = [...back, 'long0', 'long1', 'longf', 'near0', 'near1', 'nearf'];
  m.part('neck', () => { cloth(ring(0, 180), 0.3, 0.14, Y, 6, all, 'front'); });
  m.part('knot', () => cushion(m, { x: [0.12, 0.72], y: [0.42, 1.08], z: [0.5, 0.98], sq: 3, edge: 2.6, mat: red, over: [...all, 'front0', 'front1'], shape: ([x, y, z]) => [x + 0.02 * Math.sin(y * 60), y, z] }));
  return m;
}
