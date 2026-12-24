/** The pin that marks a place. */
import { circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth } from '../../kit/shapes.mjs';
import { Laid, facing, arc, ellipse } from '../../kit/laid.mjs';

export const view = facing(0.4, { up: 0.6, side: 1 });

export function build() {
  const m = new Laid(), red = paint('#d0242c', 0.6), Y = 1.9, R = 1.05;
  m.part('ground', () => { for (const [r, c] of [[0.85, '#1e4f86'], [0.5, '#3a7cc0']]) m.keep({ faces: [{ kind: 'cap', holes: [], n: [0, 1, 0], p: ellipse(0, 0, r, r * 0.6, 44).map(([x, z]) => [x, 0.002, z]).reverse() }], mat: paint(c, 0.3), noShadow: true }); });
  m.part('pin', () => { const o = [...arc(0, Y, R, -28, 208, 44), ...smooth([[-0.927, 1.407], [-0.45, 0.72], [0, 0]], 14).slice(1), ...smooth([[0, 0], [0.45, 0.72], [0.927, 1.407]], 14).slice(1, -1)]; m.ext({ pts: o, from: -0.28, to: 0.28, bevel: 0.15, mat: red, crease: 50 }); m.ext({ pts: circle(0.42, 48, 0, Y), from: 0.28, to: 0.3, mat: paint('#eceef2', 0.4), crease: 60 }); });
  return m;
}
