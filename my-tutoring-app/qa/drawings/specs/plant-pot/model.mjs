/** An empty clay pot. */
import { circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-1.6, 4.2, 9], to: [0, 0.9, 0], fov: 24, size: 850 };

export function build() {
  const m = new Laid(), clay = paint('#bb622f', 0.2), dk = paint('#7a3a18', 0.08), front = (l, mat) => mesh(m, l.map(([r, y]) => Array.from({ length: 49 }, (_, j) => { const a = (j / 48) * Math.PI; return [r * Math.cos(a), y, r * Math.sin(a)]; })), { mat, ring: false });
  const rim = [[1.18, 1.35], [1.32, 1.38], [1.32, 1.75], [1.26, 1.8], [1.17, 1.78]];
  m.part('inside', () => mesh(m, [[0.8, 0.2], [1.17, 1.78]].map(([r, y]) => circle(r, 60).map(([x, z]) => [x, y, z])), { mat: dk, flip: true }));
  m.part('pot', () => { m.lathe({ line: [[0.8, 0], [0.84, 0.05], [1.18, 1.4]], n: 60, mat: clay }); mesh(m, rim.map(([r, y]) => circle(r, 60).map(([x, z]) => [x, y, z])), { mat: clay, both: true }); m.keep({ faces: [{ kind: 'cap', holes: [], n: [0, 1, 0], p: circle(1.17, 60).map(([x, z]) => [x, 1.785, z]).reverse() }], mat: paint('#4a200c', 0.05), noShadow: true }); mesh(m, Array.from({ length: 6 }, (_, i) => Array.from({ length: 41 }, (_, j) => { const a = Math.PI + (j / 40) * Math.PI, t = i / 5; return [(1.17 - 0.08 * t) * Math.cos(a), 1.785 - 0.0 * t, (1.17 - 0.42 * t * Math.abs(Math.sin(a))) * Math.sin(a)]; })), { mat: dk, ring: false, noShadow: true }); });
  m.part('pot', () => front(rim, clay));
  return m;
}
