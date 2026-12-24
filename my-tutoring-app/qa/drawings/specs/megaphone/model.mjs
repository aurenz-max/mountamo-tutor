/** A cheering megaphone. */
import { at, circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 1.1, side: 2.4 }), ground = false;

export function build() {
  const m = new Laid(), red = paint('#c8202c', 0.55), white = paint('#e6e9ee', 0.5);
  m.move(at(0.2, 0, 0, 72), () => {
    m.part('inside', () => m.lathe({ line: [[0.2, 0.4], [1.22, 1.96]].reverse(), n: 60, mat: paint('#7d1018', 0.2) }));
    m.part('horn', () => { m.lathe({ line: [[0.3, -1.6], [0.42, -1.2]], n: 60, mat: white }); m.lathe({ line: [[0.42, -1.2], [0.78, 0.45]], n: 60, mat: red }); m.lathe({ line: smooth([[0.78, 0.45], [0.95, 1.1], [1.25, 1.95]], 14), n: 60, mat: white }); m.lathe({ line: [[0.26, -1.78], [0.34, -1.72], [0.34, -1.58], [0.3, -1.54]], n: 44, mat: paint('#262d3a', 0.4) }); });
    m.part('mouth', () => { m.keep({ faces: [{ kind: 'cap', holes: [], n: m.dir([0, 1, 0]), p: circle(1.2, 60).map(([x, z]) => m.point([x, 1.93, z])).reverse() }], mat: paint('#5a0d14', 0.15) }); tube(m, circle(1.24, 64).map(([x, z]) => [x, 1.95, z]), 0.07, red, { n: 12, loop: true, up: [0, 1, 0] }); });
    m.part('handle', () => tube(m, smooth([[-0.62, -0.85, 0.35], [-1.0, -0.6, 0.4], [-1.05, -0.1, 0.42], [-0.72, 0.1, 0.42]], 16), 0.09, paint('#262d3a', 0.4), { n: 14 }));
  });
  return m;
}
