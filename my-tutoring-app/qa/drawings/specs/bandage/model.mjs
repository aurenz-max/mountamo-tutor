/** A sticking plaster. */
import { at, circle, rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 1.2, side: 1.3 }), ground = false;

export function build() {
  const m = new Laid(), tan = paint('#d2996a', 0.2);
  m.move(at(0, 0, 0, 38), () => {
    m.part('strip', () => { m.ext({ pts: round(rect(-1.95, -0.58, 1.95, 0.58), 0.56, 12), from: -0.06, to: 0.04, bevel: 0.03, mat: tan }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) m.marks([circle(0.04, 12, s * (0.95 + i * 0.24), -0.33 + j * 0.22)], 0.04, paint('#8f5a36')); });
    m.part('pad', () => m.ext({ pts: round(rect(-0.62, -0.55, 0.62, 0.55), 0.08), from: 0.04, to: 0.13, bevel: 0.05, mat: paint('#ecd9c0', 0.1) }));
  });
  return m;
}
