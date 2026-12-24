/** A watering can; its spout points left. */
import { at, circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube } from '../../kit/shapes.mjs';
import { Laid, arc } from '../../kit/laid.mjs';

export const view = { from: [-1.8, 3.2, 9], to: [0, 1.1, 0], fov: 24, size: 950 };

export function build() {
  const m = new Laid(), blue = paint('#2a78c4', 0.6), dk = paint('#1c5690', 0.5), Q = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  m.part('handle', () => tube(m, smooth([[0.95, 1.55, 0], [1.6, 1.75, 0], [1.95, 1.2, 0], [1.6, 0.55, 0], [1.02, 0.4, 0]], 30), 0.09, dk, { n: 16 }));
  m.part('can', () => { m.lathe({ line: [[1.0, 0], [1.05, 0.05], [1.05, 0.15], [1.0, 0.2]], n: 60, mat: dk }); m.lathe({ line: [[1.0, 0.18], [0.94, 1.7]], n: 60, mat: blue }); m.keep({ faces: [{ kind: 'cap', holes: [], n: [0, 1, 0], p: circle(0.93, 56).map(([x, z]) => [x, 1.7, z]).reverse() }], mat: paint('#0f2f52', 0.1) }); m.keep({ faces: [{ kind: 'cap', holes: [], n: [0, 1, 0], p: [...arc(0, 0, 0.93, -80, 80, 20)].map(([x, z]) => [-x, 1.71, z]).reverse() }], mat: blue }); tube(m, circle(0.95, 60).map(([x, z]) => [x, 1.72, z]), 0.055, dk, { n: 12, loop: true, up: [0, 1, 0] }); });
  m.part('handle', () => tube(m, smooth([[-0.75, 1.72, 0], [-0.55, 2.45, 0], [0.25, 2.6, 0], [0.85, 2.2, 0], [0.92, 1.72, 0]], 30), 0.09, dk, { n: 16 }));
  m.part('spout', () => { tube(m, [[-0.85, 0.4, 0.1], [-1.5, 1.15, 0.1], [-2.2, 2.0, 0.1]], (t) => 0.22 - 0.09 * t, blue, { n: 22, ends: false }); m.rod([-0.9, 1.45, 0.1], [-1.55, 1.35, 0.1], 0.04, dk, { n: 10 }); m.move(at(-2.2, 2.0, 0.1, 40), () => { m.lathe({ line: [[0.12, -0.05], [0.42, 0.32], [0.42, 0.42], [0.36, 0.48], [0.001, 0.52]], n: 40, mat: dk }); }); });
  return m;
}
