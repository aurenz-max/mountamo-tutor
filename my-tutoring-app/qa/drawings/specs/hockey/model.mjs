/** A hockey stick and a puck. */
import { at, rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 1, side: 0.7 }), ground = false;

export function build() {
  const m = new Laid(), wood = paint('#c98f4a', 0.4), tape = paint('#e6e9ee', 0.2);
  m.part('stick', () => { m.move(at(0.35, 0.2, 0, -28), () => { m.box({ x: [-0.14, 0.14], y: [-1.7, 2.3], z: [-0.1, 0.1], bevel: 0.04, mat: wood }); m.box({ x: [-0.16, 0.16], y: [1.5, 2.36], z: [-0.12, 0.12], bevel: 0.04, mat: tape }); m.marks([rect(-0.13, -0.6, 0.13, 0.5)], 0.1, paint('#c8242c', 0.4), m.solids.at(-2)); }); m.ext({ pts: round([[-0.35, -1.18], [-0.62, -1.68], [-1.95, -1.55], [-2.05, -1.2], [-1.85, -1.1], [-0.75, -1.25]], [0.05, 0.2, 0.1, 0.12, 0.1, 0.1]), from: -0.1, to: 0.12, bevel: 0.04, mat: paint('#353f50', 0.3) }); });
  m.part('puck', () => m.move(at(1.1, -1.55, 0.3), () => m.lathe({ line: [[0.58, -0.14], [0.62, -0.1], [0.62, 0.1], [0.58, 0.14], [0.001, 0.14]], n: 52, mat: paint('#3a4456', 0.35) })));
  return m;
}
