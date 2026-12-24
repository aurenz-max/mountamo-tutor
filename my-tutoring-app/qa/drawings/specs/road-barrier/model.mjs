/** A road barrier. */
import { at, circle } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(1.1, { up: 1, side: 1.4 });

export function build() {
  const m = new Laid(), white = paint('#e8eaee', 0.4), org = paint('#e0661a', 0.45);
  m.part('legs', () => { for (const x of [-1.35, 1.35]) { m.rod([x, 1.9, -0.05], [x, 0, -0.55], 0.07, M.steel, { n: 14 }); m.rod([x, 1.9, 0.02], [x, 0, 0.55], 0.07, M.steel, { n: 14 }); m.box({ x: [x - 0.1, x + 0.1], y: [0, 0.08], z: [-0.65, 0.65], bevel: 0.02, mat: M.black }); } });
  const board = (y0, y1) => { m.box({ x: [-1.9, 1.9], y: [y0, y1], z: [0.55 - y0 * 0.25, 0.65 - y0 * 0.25], r: 0.06, bevel: 0.03, mat: white }); const h = y1 - y0 - 0.06, z = 0.65 - y0 * 0.25; for (let i = 0; i < 6; i++) { const x = -1.86 + i * 0.66; m.marks([[[x, y0 + 0.03], [x + 0.33, y0 + 0.03], [Math.min(1.87, x + 0.33 + h * 0.6), y1 - 0.03], [x + h * 0.6, y1 - 0.03]]], z, org); } };
  m.part('boards', () => { board(0.45, 0.85); board(1.15, 1.85); });
  m.part('lamps', () => { for (const x of [-1.35, 1.35]) { m.box({ x: [x - 0.16, x + 0.16], y: [1.85, 2.02], z: [0.12, 0.42], bevel: 0.02, mat: M.black }); m.move(at(x, 2.24, 0.27), () => { m.ext({ pts: circle(0.27, 36), from: -0.1, to: 0.12, bevel: 0.05, mat: { color: '#ffa61c', glow: 0.7, gloss: 0.7 }, crease: 60 }); }); } });
  return m;
}
