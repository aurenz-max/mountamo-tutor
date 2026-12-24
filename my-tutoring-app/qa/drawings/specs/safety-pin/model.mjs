/** A safety pin, closed. */
import { at, round } from '../../kit/solids.mjs';
import { tube } from '../../kit/shapes.mjs';
import { Laid, facing, arc } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.8, side: 0.8 }), ground = false;

export function build() {
  const m = new Laid(), st = { color: '#b7c3d2', metal: 0.8, gloss: 0.8 };
  m.move(at(0, 0, 0, -38), () => m.part('pin', () => {
    tube(m, [[1.75, 0.5, 0], [-1.4, 0.42, 0], ...arc(-1.75, 0.02, 0.4, 85, 275, 18).map(p => [...p, 0]), [-1.4, -0.4, 0.02], [1.75, -0.46, 0.02]], 0.062, st, { n: 14 });
    tube(m, arc(-1.75, 0.02, 0.4, 60, 420, 32).map((p, i) => [...p, 0.06 + i * 0.004]), 0.062, st, { n: 14 });
    m.ext({ pts: round([[1.25, 0.66], [1.8, 0.7], [2.2, 0.42], [2.28, 0], [2.2, -0.4], [1.8, -0.64], [1.35, -0.6], [1.35, -0.24], [1.72, -0.2], [1.78, 0.02], [1.7, 0.24], [1.25, 0.28]], 0.1), from: -0.15, to: 0.2, bevel: 0.07, mat: st });
  }));
  return m;
}
