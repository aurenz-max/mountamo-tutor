/** A hole in the ground. */
import { at, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { smooth, mesh, linear, mix } from '../../kit/shapes.mjs';
import { dice, heap, EARTH } from '../../kit/parts.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-0.8, 5.6, 8.4], to: [0.2, 0.45, 0], fov: 25, size: 950 };

export function build() {
  const m = new Laid(), rnd = dice(17), g = ['#3f8f34', '#57a842', '#2f7a2a'].map(c => paint(c, 0.1)), wob = (a) => 1 + 0.05 * Math.sin(3 * a) + 0.03 * Math.sin(7 * a);
  const ring = (r, y) => Array.from({ length: 72 }, (_, j) => { const a = (j / 72) * 2 * Math.PI; return [r * wob(a) * Math.cos(a) * 1.25, y, r * wob(a) * Math.sin(a)]; });
  m.part('ground', () => { mesh(m, smooth([[2.0, 0], [1.9, 0.12], [1.62, 0.2], [1.42, 0.24]], 10).map(q => ring(...q)), { mat: paint('#3f8a32', 0.05) }); mesh(m, smooth([[1.5, 0.22], [1.38, 0.33], [1.2, 0.27], [1.08, 0.1]], 12).map(q => ring(...q)), { mat: { color: '#7a5230', gloss: 0.04, skin: ([x, y, z]) => mix(linear('#8a5f38'), linear('#5a3a1e'), 0.5 + 0.5 * Math.sin(x * 19) * Math.sin(z * 23)) }, both: true }); });
  m.part('shovel', () => m.move(at(2.05, 0.62, -0.55, -14), () => { m.ext({ pts: round([[-0.3, 0.25], [0.3, 0.25], [0.28, -0.35], [0, -0.75], [-0.28, -0.35]], 0.08), from: -0.04, to: 0.04, bevel: 0.02, mat: M.steel }); m.rod([0, 0.1, 0.03], [0, 1.9, 0.03], 0.06, paint('#b8743a', 0.3), { n: 14 }); m.box({ x: [-0.26, 0.26], y: [1.86, 1.98], z: [-0.04, 0.1], bevel: 0.03, mat: paint('#c23a2a', 0.4) }); }));
  m.part('dirt', () => heap(m, { x: 2.05, z: -0.35, rx: 0.8, rz: 0.55, h: 0.62, mats: EARTH, count: 70, size: 0.13 }));
  m.part('hole', () => { const cap = (k, y, mat) => m.keep({ faces: [{ kind: 'cap', holes: [], n: [0, 1, 0], p: ring(k, y).reverse() }], mat, noShadow: true }); cap(1.12, 0.12, paint('#9a6a3e', 0)); m.move(at(0, 0, 0.13), () => cap(1.02, 0.125, paint('#70472a', 0))); m.move(at(0, 0, 0.27), () => cap(0.9, 0.13, paint('#4a2a12', 0))); m.move(at(0, 0, 0.38), () => cap(0.78, 0.135, paint('#2a1204', 0))); });
  m.part('grass', () => { const l = Array.from({ length: 90 }, () => { const a = rnd() * 6.283, r = 1.5 + 0.38 * rnd(); return [r * wob(a) * Math.cos(a) * 1.25, r * wob(a) * Math.sin(a), rnd()]; }).sort((a, b) => a[1] - b[1]); l.forEach(([x, z, q], i) => m.keep({ faces: [{ kind: 'cap', holes: [], n: [0, 0, 1], p: [[x - 0.045, 0.1, z], [x + 0.045, 0.1, z], [x + (q - 0.5) * 0.3, 0.4 + 0.2 * q, z]] }], mat: g[i % 3], noShadow: true })); });
  return m;
}
