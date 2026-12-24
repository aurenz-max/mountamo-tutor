/** A cook's knife. Decimetres. */
import { at, circle, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { smooth } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.9, side: 0.9 }), ground = false;

export function build() {
  const m = new Laid(), black = paint('#2a303d', 0.5);
  m.move(at(0, 0, 0, 40), () => {
    m.part('blade', () => { m.ext({ pts: [[-2.35, 0.3], [0.45, 0.3], [0.45, -0.38], [-0.9, -0.36], ...smooth([[-1.5, -0.22], [-2.0, 0.02], [-2.35, 0.3]], 8)], from: -0.03, to: 0.03, bevel: 0.01, mat: { color: '#b9c2cd', metal: 1, gloss: 0.7 } }); m.marks([[[0.44, -0.37], [-0.9, -0.35], [-1.5, -0.21], [-2.0, 0.03], [-2.3, 0.28], [-1.95, 0.12], [-1.45, -0.08], [-0.85, -0.2], [0.44, -0.24]]], 0.03, { color: '#e9eef4', metal: 0.6, gloss: 0.6 }); });
    m.part('handle', () => { m.box({ x: [0.42, 0.62], y: [-0.3, 0.3], z: [-0.09, 0.09], bevel: 0.03, mat: M.steel }); m.ext({ pts: round([[0.62, 0.3], [2.2, 0.3], [2.35, 0.05], [2.25, -0.3], [1.9, -0.22], [1.2, -0.1], [0.62, -0.18]], 0.08), from: -0.13, to: 0.13, bevel: 0.05, mat: black }); for (const x of [0.92, 1.42, 1.92]) m.ext({ pts: circle(0.06, 20, x, 0.09), from: 0.13, to: 0.145, mat: M.chrome }); });
  });
  return m;
}
