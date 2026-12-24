/** Three Zs, floating up. */
import { at, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.6, side: 0.9 }), ground = false;

export function build() {
  const m = new Laid(), z = (x, y, s, d, c) => m.move(at(x, y, 0, d), () => m.ext({ pts: round([[-0.5, 0.5], [0.5, 0.5], [0.5, 0.27], [-0.14, -0.27], [0.5, -0.27], [0.5, -0.5], [-0.5, -0.5], [-0.5, -0.27], [0.14, 0.27], [-0.5, 0.27]].map(p => p.map(v => v * s)), 0.03 * s), from: -0.12 * s, to: 0.12 * s, bevel: 0.05 * s, mat: paint(c, 0.6) }));
  m.part('letters', () => { z(-1.75, -1.2, 0.95, 0, '#2a6fd0'); z(-0.45, -0.1, 1.35, 0, '#3f8ae6'); z(1.4, 1.35, 1.85, 0, '#62a8f2'); });
  return m;
}
