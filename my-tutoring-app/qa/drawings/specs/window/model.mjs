/** A house window, seen a little from the left. */
import { rect } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(1.4, { up: 0.9, side: 1.5 }), ground = false;

export function build() {
  const m = new Laid(), white = paint('#e3e7ee', 0.35), sky = { color: '#4aa6e0', gloss: 0.9, glow: 0.1 }, F = 0.1;
  m.part('glass', () => { m.box({ x: [-1.25, 1.25], y: [0.15, 3.05], z: [-0.1, 0], mat: sky }); m.marks([[[-1.1, 0.35], [-1.1, 0.75], [-0.2, 2.95], [0.15, 2.95]], [[0.25, 0.35], [0.45, 0.35], [1.15, 1.95], [1.15, 2.4]]], 0, { color: '#b5e0f8', glow: 0.35, gloss: 0.5 }); });
  m.part('frame', () => { m.ext({ pts: rect(-1.5, 0, 1.5, 3.3), holes: [rect(-1.18, 0.3, 1.18, 2.98).reverse()], from: -0.14, to: F + 0.1, bevel: 0.04, mat: white }); m.box({ x: [-0.09, 0.09], y: [0.28, 3.0], z: [0, F], bevel: 0.02, mat: white }); m.box({ x: [-1.2, 1.2], y: [1.55, 1.73], z: [0, F + 0.02], bevel: 0.02, mat: white }); });
  m.part('sill', () => m.box({ x: [-1.72, 1.72], y: [-0.2, 0.04], z: [-0.14, 0.5], bevel: 0.04, mat: paint('#c3ccd8', 0.3) }));
  return m;
}
