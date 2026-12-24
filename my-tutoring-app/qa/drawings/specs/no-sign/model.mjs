/** The round red sign for "no". */
import { at, circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.7, side: 0.9 }), ground = false;

export function build() {
  const m = new Laid(), red = paint('#c8161f', 0.5);
  m.part('plate', () => m.ext({ pts: circle(1.5, 96), from: -0.1, to: 0, bevel: 0.03, mat: paint('#e4e7ec', 0.3), crease: 60 }));
  m.part('bar', () => m.move(at(0, 0, 0, -45), () => m.box({ x: [-1.25, 1.25], y: [-0.17, 0.17], z: [0, 0.1], mat: red })));
  m.part('ring', () => m.ext({ pts: circle(1.5, 96), holes: [circle(1.16, 88).reverse()], from: 0, to: 0.12, bevel: 0.03, mat: red, crease: 60 }));
  return m;
}
