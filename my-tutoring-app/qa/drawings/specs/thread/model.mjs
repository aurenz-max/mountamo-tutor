/** A reel of thread and a needle. */
import { at, circle } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { smooth, tube } from '../../kit/shapes.mjs';
import { Laid, facing, ellipse } from '../../kit/laid.mjs';

export const view = facing(1.4, { up: 1.3, side: 1.1 });

export function build() {
  const m = new Laid(), wood = paint('#cf9a56', 0.35), red = paint('#c4243a', 0.3);
  m.part('spool', () => { m.lathe({ line: [[0.98, 0], [1.02, 0.05], [1.02, 0.25], [0.95, 0.32], [0.6, 0.42]], n: 56, mat: wood }); });
  m.part('thread', () => { m.lathe({ line: Array.from({ length: 81 }, (_, i) => { const y = 0.36 + (i / 80) * 1.85; return [0.84 + 0.05 * Math.sin((i / 80) * Math.PI) + 0.022 * Math.sin(i * 2.1), y]; }), n: 52, mat: red }); });
  m.part('spool', () => { m.lathe({ line: [[0.6, 2.15], [0.95, 2.25], [1.02, 2.32], [1.02, 2.52], [0.98, 2.57], [0.001, 2.57]], n: 56, mat: wood }); m.keep({ faces: [{ kind: 'cap', holes: [], n: [0, 1, 0], p: circle(0.26, 32).map(([x, z]) => [x, 2.575, z]).reverse() }], mat: paint('#4a2c10', 0.05), noShadow: true }); });
  m.part('needle', () => { m.move(at(1.75, 1.35, 0.5, -16), () => { m.rod([0, -1.4, 0], [0, 1.2, 0], 0.04, M.chrome, { n: 12 }); tube(m, ellipse(0, 1.38, 0.07, 0.2, 24).map(p => [...p, 0]), 0.03, M.chrome, { n: 8, loop: true }); }); });
  m.part('thread', () => m.hose({ pts: smooth([[0.82, 0.75, 0.3], [1.35, 0.5, 0.55], [2.35, 0.9, 0.6], [2.55, 2.0, 0.55], [2.12, 2.66, 0.52], [1.85, 2.45, 0.52]], 40), r: 0.032, mat: red }));
  return m;
}
