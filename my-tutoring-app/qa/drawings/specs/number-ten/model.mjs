/** A blue tile with the number ten on it. */
import { rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { Laid, facing, ellipse } from '../../kit/laid.mjs';

export const view = facing(0, { up: 1.2, side: 1.5 }), ground = false;

export function build() {
  const m = new Laid();
  m.part('tile', () => { m.ext({ pts: round(rect(-1.5, -1.5, 1.5, 1.5), 0.36), from: -0.32, to: 0.2, bevel: 0.1, mat: paint('#1c5fb8', 0.6) }); m.ext({ pts: round(rect(-1.26, -1.26, 1.26, 1.26), 0.24), from: 0.2, to: 0.24, bevel: 0.02, mat: paint('#123f86', 0.4) }); });
  const w = paint('#eef0f2', 0.4);
  m.part('number', () => { m.ext({ pts: [[-0.62, -0.8], [-0.3, -0.8], [-0.3, 0.82], [-0.58, 0.82], [-1.0, 0.5], [-1.0, 0.18], [-0.62, 0.4]], from: 0.24, to: 0.42, bevel: 0.03, mat: w }); m.ext({ pts: ellipse(0.42, 0.01, 0.57, 0.82, 56), holes: [ellipse(0.42, 0.01, 0.25, 0.5, 48).reverse()], from: 0.24, to: 0.42, bevel: 0.03, mat: w, crease: 50 }); });
  return m;
}
