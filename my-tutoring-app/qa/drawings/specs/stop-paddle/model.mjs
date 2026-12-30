/** A crossing guard's paddle: a small red octagon on a wooden handle. Decimetres. */
import { circle, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { at } from '../../kit/solids.mjs';
import { facing, Laid, written } from '../../kit/laid.mjs';
import { turned } from '../../kit/shapes.mjs';

export const view = facing(0, { up: 1.2, side: 2, far: 11.5 }), ground = false;
const red = paint('#b8121f', 0.5), white = paint('#f1f4f8', 0.4), wood = paint('#b9803f', 0.4), dark = paint('#1a1f2b', 0.2), oct = (r) => circle(r / Math.cos(Math.PI / 8), 8, 0, 0, Math.PI / 8);

export function build() {
  const m = new Laid();
  m.move(at(0.1, 0.72, 0, -9), () => {
    m.part('handle', () => { turned(m, [[0.001, -2.98], [0.12, -2.96], [0.15, -2.88], [0.13, -2.7], [0.115, -1.9], [0.115, -0.9]], { n: 28, mat: wood }); turned(m, [[0.135, -2.62], [0.15, -2.6], [0.15, -1.96], [0.135, -1.94]], { n: 28, mat: dark }); });
    m.part('sign', () => { m.ext({ pts: oct(1.2), from: -0.05, to: 0.13, bevel: 0.025, mat: white }); m.marks([oct(1.09)], 0.13, red); m.lines(written('STOP', 0, 0, 0.66, { wide: 0.46, gap: 0.3 }), 0.13, 0.115, white); });
    m.part('screws', () => { for (const y of [-0.92, 0.92]) m.ext({ pts: circle(0.05, 18, 0, y), from: 0.13, to: 0.16, bevel: 0.01, mat: { color: '#a3a7ad', metal: 1, gloss: 0.5 } }); });
  });
  return m;
}
