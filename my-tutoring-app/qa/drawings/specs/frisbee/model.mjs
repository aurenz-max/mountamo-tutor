/** A flying disc. */
import { at, circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-1.2, 1.9, 9], to: [0, 0, 0], fov: 22, size: 900 }, ground = false;

export function build() {
  const m = new Laid(), blue = paint('#1f78d2', 0.6);
  m.move(at(0, 0, 0, 12), () => { m.part('disc', () => m.lathe({ line: smooth([[1.88, -0.55], [1.95, -0.4], [1.95, -0.02], [1.72, 0.12], [1.3, 0.17], [0.001, 0.2]], 34), n: 90, mat: blue })); m.part('rings', () => { for (const r of [1.5, 1.34]) m.keep({ faces: [{ kind: 'cap', n: m.dir([0, 1, 0]), p: circle(r, 80).map(([x, z]) => m.point([x, 0.165 + (1.5 - r) * 0.05, z])).reverse(), holes: [circle(r - 0.06, 80).map(([x, z]) => m.point([x, 0.165 + (1.5 - r) * 0.05, z]))] }], mat: paint('#e9eef4', 0.4), noShadow: true }); }); });
  m.part('air', () => { for (const [x0, x1, y] of [[-3.5, -2.3, 0.1], [-3.8, -2.35, -0.35], [-3.4, -2.3, -0.8]]) tube(m, [[x0, y, 0], [(x0 + x1) / 2, y + 0.06, 0], [x1, y + 0.02, 0]], (t) => 0.02 + 0.05 * t, paint('#c3d2e2', 0.1), { n: 12, noShadow: true }); });
  return m;
}
