/** A cricket bat and ball. */
import { at, rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { Laid, facing, arc } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.6, side: 1.1 }), ground = false;

export function build() {
  const m = new Laid(), wood = paint('#d9ae6a', 0.3);
  m.move(at(0.1, 0.1, 0, -38), () => {
    m.part('bat', () => { m.ext({ pts: round([[-0.42, -2.2], [0.42, -2.2], [0.44, 0.5], [0.13, 0.95], [-0.13, 0.95], [-0.44, 0.5]], [0.25, 0.25, 0.2, 0.05, 0.05, 0.2]), from: -0.16, to: 0.1, bevel: 0.06, mat: wood }); m.lines([[[-0.2, -2.05], [-0.18, 0.4]], [[0.02, -2.1], [0.02, 0.55]], [[0.22, -2.05], [0.2, 0.4]]], 0.1, 0.018, paint('#a87a3c')); m.marks([rect(-0.36, -0.55, 0.36, -0.15)], 0.1, paint('#c4232e', 0.3)); });
    m.part('handle', () => { m.rod([0, 0.85, 0], [0, 2.1, 0], 0.13, paint('#1f5fae', 0.2), { n: 24, bevel: 0.05 }); for (let i = 0; i < 8; i++) m.lathe({ line: [[0.133, 0.98 + i * 0.14], [0.138, 1.0 + i * 0.14], [0.133, 1.02 + i * 0.14]], n: 24, mat: paint('#123f78', 0.2) }); });
  });
  m.part('ball', () => { m.ball({ at: [1.15, -1.3, 0.2], r: 0.42, mat: paint('#b01822', 0.6) }); for (const d of [-0.045, 0.045]) m.hose({ pts: arc(0, 0, 0.42, -75, 75, 14).map(([z, y]) => [1.15 + d - 0.12, -1.3 + y, 0.2 + z * 0.97]), r: 0.014, mat: paint('#f0e4d8', 0.2), noShadow: true }); });
  return m;
}
