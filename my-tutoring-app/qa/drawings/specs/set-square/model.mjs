/** A set square with centimetre marks. */
import { at, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.7, side: 0.8 }), ground = false;

export function build() {
  const m = new Laid(), body = paint('#eeb422', 0.55), ink = paint('#4a3208', 0.2), z = 0.09;
  m.move(at(-0.1, -0.1, 0, 0), () => m.part('triangle', () => {
    m.ext({ pts: round([[-1.6, -1.6], [2.1, -1.6], [-1.6, 2.1]], 0.06), holes: [round([[-0.92, -0.92], [0.5, -0.92], [-0.92, 0.5]], 0.06).reverse()], from: -z, to: z, bevel: 0.03, mat: body });
    m.lines([...Array.from({ length: 15 }, (_, i) => { const x = -1.1 + i * 0.2; return [[x, -1.52], [x, (i + 1) % 5 ? -1.36 : -1.2]]; }), ...Array.from({ length: 15 }, (_, i) => { const y = -1.1 + i * 0.2; return [[-1.52, y], [(i + 1) % 5 ? -1.36 : -1.2, y]]; })], z, 0.04, ink);
  }));
  return m;
}
