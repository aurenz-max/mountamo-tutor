/** A box truck. Metres; it faces left. */
import { rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { wheel, cabOver, face, chassis } from '../../kit/parts.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-9, 4.6, 14], to: [0, 1.5, 0], fov: 24, size: 1000 };

export function build() {
  const m = new Laid(), W = 1.1, cab = paint('#d9620f', 0.7), box = paint('#dfe4ea', 0.35);
  for (const x of [-1.95, 1.75]) wheel(m, { x, r: 0.48, z: W, side: -1 });
  chassis(m, -2.6, 3.0, 0.5, 0.78);
  m.part('box', () => { m.box({ x: [-1.05, 3.05], y: [0.78, 3.25], z: [-W - 0.05, W + 0.05], bevel: 0.05, mat: box }); m.marks([rect(-0.98, 1.2, 2.98, 1.62)], W + 0.05, cab); m.lines([rect(-0.96, 0.86, 2.96, 3.17).concat([[-0.96, 0.86]])], W + 0.05, 0.03, paint('#8a95a5')); m.marks([round(rect(0.45, 1.9, 1.55, 2.85), 0.06)], W + 0.05, paint('#b98246', 0.1)); m.marks([rect(0.93, 1.9, 1.07, 2.85)], W + 0.05, paint('#dcb27a', 0.1)); });
  cabOver(m, { F: -3.0, B: -1.12, lo: 0.55, hi: 2.45, w: W, belt: 1.45, mat: cab, arch: { x: -1.95, y: 0.48, r: 0.62 } });
  face(m, { F: -3.0, w: W, y0: 0.85, y1: 1.2, bumper: [0.42, 0.7], half: 0.55 });
  for (const x of [-1.95, 1.75]) wheel(m, { x, r: 0.48, z: W + 0.02 });
  return m;
}
