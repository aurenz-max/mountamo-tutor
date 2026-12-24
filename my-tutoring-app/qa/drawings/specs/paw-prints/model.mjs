/** Two paw prints, as soft pads. */
import { at } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth } from '../../kit/shapes.mjs';
import { Laid, facing, ellipse } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.8, side: 0.7 }), ground = false;

export function build() {
  const m = new Laid(), pad = paint('#a5663a', 0.25);
  const paw = (x, y, deg, k) => m.move(at(x, y, 0, deg), () => m.part('print', () => { m.ext({ pts: smooth([[0, 0.38], [0.36, 0.2], [0.56, -0.18], [0.42, -0.46], [0.14, -0.38], [-0.14, -0.38], [-0.42, -0.46], [-0.56, -0.18], [-0.36, 0.2]], 54, true).map(q => q.map(v => v * k)), from: 0, to: 0.16, bevel: 0.07, mat: pad, crease: 60 }); for (const [tx, ty, r, a] of [[-0.66, 0.38, 0.2, 24], [-0.25, 0.74, 0.22, 7], [0.25, 0.74, 0.22, -7], [0.66, 0.38, 0.2, -24]]) m.move(at(tx * k, ty * k, 0, a), () => m.ext({ pts: ellipse(0, 0, r * 0.8 * k, r * 1.25 * k, 36), from: 0, to: 0.16, bevel: 0.07, mat: pad, crease: 60 })); }));
  paw(-0.85, -0.75, 14, 1.05); paw(0.85, 0.65, 14, 1.05);
  return m;
}
