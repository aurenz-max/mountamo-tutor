/** A red post box on a post. */
import { rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { Laid, facing, arc } from '../../kit/laid.mjs';

export const view = facing(1.8, { up: 1, side: 2 });

export function build() {
  const m = new Laid(), red = paint('#c81f22', 0.6), dark = paint('#6e0f12', 0.3), white = paint('#e8eaee', 0.3), D = 0.75;
  m.part('post', () => { m.box({ x: [-0.75, 0.75], y: [0, 0.14], z: [-0.55, 0.55], bevel: 0.03, mat: paint('#59626f', 0.2) }); m.box({ x: [-0.26, 0.26], y: [0.14, 1.2], z: [-0.22, 0.22], bevel: 0.03, mat: paint('#8a939f', 0.4) }); });
  m.part('box', () => { m.ext({ pts: [[-1.1, 1.15], [1.1, 1.15], [1.1, 2.9], ...arc(0, 2.9, 1.1, 0, 180, 24, 0.68)], from: -D, to: D, bevel: 0.07, mat: red, crease: 40 }); });
  m.part('slot', () => { m.box({ x: [-0.78, 0.78], y: [2.72, 3.1], z: [D, D + 0.12], bevel: 0.03, mat: red }); m.marks([round(rect(-0.62, 2.84, 0.62, 2.98), 0.05)], D + 0.12, paint('#1a0608', 0.1)); m.marks([round(rect(-0.62, 1.5, 0.62, 2.4), 0.05)], D, white, m.solids.find(s => s.part === 'box')); m.lines([rect(-0.42, 1.7, 0.42, 2.22).concat([[-0.42, 1.7]]), [[-0.42, 2.22], [0, 1.92], [0.42, 2.22]]], D, 0.045, dark, m.solids.find(s => s.part === 'box')); });
  return m;
}
