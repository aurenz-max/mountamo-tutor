/** A Hanukkah menorah: eight candles in a row and a taller one in the middle. Decimetres. */
import { paint } from '../../kit/materials.mjs';
import { flame } from '../../kit/everyday.mjs';
import { tube, turned } from '../../kit/shapes.mjs';
import { arc, facing, Laid } from '../../kit/laid.mjs';

export const view = facing(1.62, { up: 1.2, side: 1.6, far: 11 });
const gold = { color: '#dda631', metal: 0.7, gloss: 0.75 }, wax = ['#3f7fd6', '#e8edf5'].map(c => paint(c, 0.3));

export function build() {
  const m = new Laid(), Y = 2.0;
  m.part('foot', () => turned(m, [[0.72, 0], [0.76, 0.04], [0.72, 0.13], [0.4, 0.22], [0.16, 0.36], [0.1, 0.6], [0.17, 0.72], [0.1, 0.84], [0.09, 1.9]], { n: 56, mat: gold }));
  m.part('arms', () => { for (const r of [1.72, 1.3, 0.88, 0.46]) tube(m, arc(0, Y, r, 180, 360, 40).map(([x, y]) => [x, y, 0]), 0.065, gold, { n: 16 }); });
  const cup = (x, y, h, i) => { m.part('cups', () => m.move(new (m.stack[0].constructor)().makeTranslation(x, y, 0), () => turned(m, [[0.05, -0.02], [0.08, 0.02], [0.17, 0.1], [0.17, 0.16], [0.1, 0.17]], { n: 30, mat: gold }))); m.part('candles', () => { m.rod([x, y + 0.14, 0], [x, y + 0.14 + h, 0], 0.075, wax[i % 2], { bevel: 0.015 }); }); m.part('flames', () => flame(m, [x, y + 0.14 + h, 0], 0.42)); };
  [-1.72, -1.3, -0.88, -0.46, 0.46, 0.88, 1.3, 1.72].forEach((x, i) => cup(x, Y, 0.72, i < 4 ? i : i + 1)); m.part('arms', () => m.rod([0, 1.88, 0], [0, 2.3, 0], 0.085, gold)); cup(0, 2.28, 0.76, 1);
  return m;
}
