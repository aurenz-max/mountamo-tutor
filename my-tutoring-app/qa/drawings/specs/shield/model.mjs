/** A knight's shield. */
import { circle } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { smooth } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.7, side: 1.2 }), ground = false;

export function build() {
  const m = new Laid(), o = (k) => [...smooth([[-1.35, 1.35], [-0.7, 1.45], [0, 1.65], [0.7, 1.45], [1.35, 1.35]], 16), ...smooth([[1.35, 1.35], [1.32, 0.2], [0.95, -0.85], [0, -1.8]], 18).slice(1), ...smooth([[0, -1.8], [-0.95, -0.85], [-1.32, 0.2], [-1.35, 1.35]], 18).slice(1, -1)].map(([x, y]) => [x * k, y * k]);
  m.part('rim', () => m.ext({ pts: o(1), from: -0.15, to: 0.1, bevel: 0.07, mat: M.chrome, crease: 40 }));
  m.part('face', () => { m.ext({ pts: o(0.86), from: 0.1, to: 0.16, bevel: 0.03, mat: paint('#1b56a8', 0.6), crease: 40 }); const inn = o(0.83); m.marks([inn.filter(([x]) => x <= 0.001)], 0.16, paint('#2f7bd6', 0.6)); });
  m.part('cross', () => { m.box({ x: [-0.15, 0.15], y: [-1.25, 1.3], z: [0.16, 0.24], bevel: 0.03, mat: M.chrome }); m.box({ x: [-1.05, 1.05], y: [0.2, 0.5], z: [0.16, 0.24], bevel: 0.03, mat: M.chrome }); m.ext({ pts: circle(0.33, 40, 0, 0.35), from: 0.24, to: 0.36, bevel: 0.07, mat: { color: '#d8a030', metal: 1, gloss: 0.75 }, crease: 60 }); });
  return m;
}
