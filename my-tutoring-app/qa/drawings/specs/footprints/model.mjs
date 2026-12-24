/** A left and a right footprint. */
import { at } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth } from '../../kit/shapes.mjs';
import { Laid, facing, ellipse } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.8, side: 0.6 }), ground = false;

export function build() {
  const m = new Laid(), mat = paint('#c98a56', 0.2), sole = smooth([[0.02, 0.98], [0.46, 0.82], [0.52, 0.3], [0.28, -0.35], [0.3, -0.95], [0.02, -1.3], [-0.32, -1.0], [-0.36, -0.45], [-0.44, 0.1], [-0.5, 0.65], [-0.34, 0.95]], 64, true);
  const foot = (x, y, s, d) => m.move(at(x, y, 0, d), () => m.part('print', () => { m.ext({ pts: sole.map(([a, b]) => [a * s, b]), from: 0, to: 0.14, bevel: 0.06, mat, crease: 60 }); [[-0.36, 1.32, 0.2], [0.0, 1.42, 0.135], [0.24, 1.33, 0.12], [0.44, 1.18, 0.105], [0.6, 0.98, 0.09]].forEach(([a, b, r]) => m.ext({ pts: ellipse(a * s, b, r, r * 1.2, 30), from: 0, to: 0.14, bevel: 0.05, mat, crease: 60 })); }));
  foot(-0.8, -0.5, -1, 6); foot(0.8, 0.45, 1, -6);
  return m;
}
