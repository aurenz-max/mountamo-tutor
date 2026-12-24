/** A bowling ball and three pins. */
import { at, circle, add, cross, unit } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, oval } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-1.6, 3, 10], to: [0, 1.3, 0], fov: 24, size: 950 };

export function build() {
  const m = new Laid(), pin = (x, z) => m.move(at(x, 0, z), () => { m.lathe({ line: smooth([[0.24, 0], [0.32, 0.25], [0.47, 0.9], [0.4, 1.45], [0.21, 2.0], [0.19, 2.25], [0.28, 2.6], [0.2, 2.86], [0.001, 2.93]], 44), n: 48, mat: paint('#e8ebef', 0.6) }); for (const [y, r] of [[1.93, 0.232], [2.12, 0.2]]) m.lathe({ line: [[r, y], [r - 0.004, y + 0.08]], n: 48, mat: paint('#c8202c', 0.5) }); });
  m.part('pins', () => { pin(-0.35, -0.7); pin(1.35, -0.7); pin(0.5, 0.1); });
  m.part('ball', () => { oval(m, [-0.85, 0.85, 1.1], [0.85, 0.85, 0.85], { color: '#1f56b8', gloss: 0.8 }, { n: 56, rows: 32 }); const c = unit([-0.15, 0.62, 0.8]), a = unit(cross(c, [0, 1, 0])), b = cross(a, c); for (const [u, v] of [[-0.14, 0.12], [0.14, 0.12], [0, -0.17]]) { const n = unit(add(add(c, a, u), b, v)), p = add([-0.85, 0.85, 1.1], n, 0.855), s = unit(cross(n, [0, 1, 0])), t = cross(s, n); m.keep({ faces: [{ kind: 'cap', holes: [], n, p: circle(0.085, 20).map(([x, y]) => add(add(p, s, x), t, y)).reverse() }], mat: paint('#081226', 0.1), noShadow: true }); } });
  return m;
}
