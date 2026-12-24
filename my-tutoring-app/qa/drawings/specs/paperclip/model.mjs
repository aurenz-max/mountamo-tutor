/** A paper clip. */
import { at } from '../../kit/solids.mjs';
import { tube } from '../../kit/shapes.mjs';
import { Laid, facing, arc } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.8, side: 0.8 }), ground = false;

export function build() {
  const m = new Laid(), z = 0;
  m.move(at(0, 0, 0, -32), () => m.part('clip', () => tube(m, [[0.62, 0.95, 0.05], [0.62, -1.15, 0.03], ...arc(0, -1.15, 0.62, 0, -180, 22).map(p => [...p, 0]), [-0.62, 1.25, 0], ...arc(-0.13, 1.25, 0.49, 180, 0, 20).map(p => [...p, 0.02]), [0.36, -0.95, 0.06], ...arc(0.0, -0.95, 0.36, 0, -180, 18).map(p => [...p, 0.08]), [-0.36, 0.75, 0.1]], 0.085, { color: '#b7c3d2', metal: 0.8, gloss: 0.8 }, { n: 16 })));
  return m;
}
