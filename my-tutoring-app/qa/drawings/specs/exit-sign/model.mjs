/** An exit sign: a lit box on two short rods, with red letters and an arrow. Decimetres. */
import { circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { Laid, facing, written } from '../../kit/laid.mjs';

export const view = { ...facing(0.2, { up: -0.9, side: 1.9, far: 9 }), size: 900 }, ground = false;
const white = paint('#dfe4ea', 0.4), glow = { color: '#e0140f', glow: 0.5, gloss: 0 }, face = paint('#f3f0e6', 0.3);

export function build() {
  const m = new Laid();
  m.part('ceiling plate', () => m.box({ x: [-0.8, 0.8], y: [1.36, 1.48], z: [-0.3, 0.3], bevel: 0.03, mat: white }));
  m.part('rods', () => { for (const x of [-0.55, 0.55]) m.rod([x, 0.86, 0], [x, 1.36, 0], 0.05, M.chrome); });
  m.part('sign', () => {
    m.ext({ pts: round(rect(-1.75, -0.86, 1.75, 0.86), 0.12), from: -0.28, to: 0.28, bevel: 0.05, mat: white });
    m.marks([round(rect(-1.58, -0.7, 1.58, 0.7), 0.06)], 0.28, face);
    m.lines(written('EXIT', 0, 0, 0.86, { wide: 0.48, gap: 0.36 }), 0.28, 0.17, glow);
  });
  return m;
}
