/** A glass jar of strawberry jam with a red checked cloth lid. Decimetres over two. */
import { Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { decal, linear, mesh, mix, smooth, tube } from '../../kit/shapes.mjs';

export const view = { from: [-1.6, 3.0, 7.4], to: [0, 0.98, 0], fov: 19, size: 1000 };

export function build() {
  const m = new Model(), N = 130, turn = (line, k = () => 0) => line.map(([r, y]) => Array.from({ length: N }, (_, j) => { const a = (j / N) * 2 * Math.PI, q = Math.max(1e-4, r) + k(a, y); return [q * Math.cos(a), y, q * Math.sin(a)]; }));
  const front = Math.atan2(7.4, -1.6), R = 0.8, on = (u, v, lift = 0.012) => { const a = front - u / R; return [(R + lift) * Math.cos(a), v, (R + lift) * Math.sin(a)]; };
  m.part('jam', () => mesh(m, turn(smooth([[0.001, 0], [0.66, 0], [0.76, 0.05], [R, 0.18], [R, 1.12], [0.76, 1.3], [0.64, 1.4]], 44)), { mat: { color: '#8f0a1c', gloss: 0.92, skin: (p) => { const a = Math.atan2(p[2], p[0]); return p[1] > 1.2 ? linear('#c4dbe6') : mix(linear('#8f0a1c'), linear('#d42a35'), 0.25 + 0.15 * Math.sin(a * 3 + p[1] * 3)); } }, tag: 'jar' }));
  m.part('label', () => {
    decal(m, Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * 2 * Math.PI, p = (v) => Math.sign(v) * Math.abs(v) ** 0.55; return [0.47 * p(Math.cos(a)), 0.63 + 0.33 * p(Math.sin(a))]; }), [0, 0.63], on, paint('#e9dfc6', 0.3), { over: 'jar', tag: 'label' });
    decal(m, Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * 2 * Math.PI, y = Math.sin(a); return [0.19 * Math.cos(a) * (y > 0 ? 1 : (1 + y) ** 0.45), 0.62 + (y > 0 ? 0.11 : 0.24) * y]; }), [0, 0.6], (u, v) => on(u, v, 0.02), { color: '#c0141f', gloss: 0.5 }, { over: 'label', tag: 'berry' });
    for (let i = 0; i < 9; i++) { const u = [-0.1, 0, 0.1, -0.055, 0.055, -0.03, 0.04, 0, -0.12][i], v = [0.65, 0.66, 0.65, 0.58, 0.58, 0.51, 0.51, 0.45, 0.6][i]; m.ball({ at: on(u, v, 0.022), r: 0.011, mat: paint('#e8c25a', 0.3), over: ['berry', 'label'] }); }
    decal(m, Array.from({ length: 50 }, (_, i) => { const a = (i / 50) * 2 * Math.PI, r = 0.04 + 0.12 * Math.max(0, Math.cos(a * 5 - Math.PI / 2)) ** 1.6; return [r * 1.2 * Math.cos(a), 0.74 + r * 0.6 * Math.sin(a)]; }), [0, 0.74], (u, v) => on(u, v, 0.028), paint('#1c6e2c', 0.3), { over: ['berry', 'label'] });
  });
  m.part('lid', () => {
    // Cloth over the lid, tied with string, so its skirt stands out in folds.
    const fold = (a, y) => (y < 1.5 ? (0.05 + 0.32 * (1.5 - y)) * Math.sin(a * 13) * 0.55 : 0);
    const check = (p) => { const a = Math.atan2(p[2], p[0]), flat = p[1] > 1.72, s = flat ? Math.sin(p[0] * 21) : Math.sin(a * 14), t = flat ? Math.sin(p[2] * 21) : Math.sin(p[1] * 24); return mix(linear('#e8e2d6'), linear('#b3121f'), (s > 0 ? 0.5 : 0) + (t > 0 ? 0.5 : 0)); };
    mesh(m, turn(smooth([[0.98, 1.2], [0.9, 1.33], [0.79, 1.47], [0.76, 1.52], [0.8, 1.6], [0.8, 1.7], [0.74, 1.76], [0.4, 1.79], [0.001, 1.8]], 40), fold), { mat: { color: '#b3121f', gloss: 0.1, skin: check }, over: 'jar', tag: 'cloth' });
    tube(m, Array.from({ length: 41 }, (_, i) => { const a = front + (i / 40 - 0.5) * 3.3; return [0.79 * Math.cos(a), 1.51, 0.79 * Math.sin(a)]; }), 0.028, paint('#c99a55', 0.2), { n: 10, up: [0, 1, 0], over: 'cloth' });
  });
  return m;
}
