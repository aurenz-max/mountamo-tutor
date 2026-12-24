/** A target with a dart. */
import { at, circle, turnX, turnY } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.9, side: 1.5 }), ground = false;

export function build() {
  const m = new Laid(), red = paint('#c81c28', 0.35), white = paint('#e8eaee', 0.3);
  m.part('target', () => { m.ext({ pts: circle(1.7, 96), from: -0.25, to: 0, bevel: 0.05, mat: red, crease: 60 }); [[1.32, white], [0.96, red], [0.6, white], [0.26, red]].forEach(([r, mat]) => m.marks([circle(r, 72)], 0, mat)); });
  m.part('dart', () => { m.move(at(0.02, 0.0, 0.0).multiply(turnY(38)).multiply(turnX(-26)), () => { m.rod([0, 0, 0], [0, 0, 0.5], 0.025, M.chrome, { n: 10 }); m.rod([0, 0, 0.45], [0, 0, 1.25], 0.085, { color: '#d8a030', metal: 1, gloss: 0.7 }, { n: 20, bevel: 0.03 }); m.rod([0, 0, 1.25], [0, 0, 1.7], 0.035, paint('#262d3a', 0.4), { n: 12 }); const f = [[0, 1.6], [0.34, 1.85], [0.34, 2.2], [0, 2.25]], blue = paint('#1f6fd0', 0.3); for (const a of [0, 90, 180, 270]) m.move(at(0, 0, 0, a + 45), () => m.keep({ faces: [[0, 1, 0], [0, -1, 0]].map((n, i) => ({ kind: 'cap', holes: [], n: m.dir(n), p: (i ? [...f].reverse() : f).map(([x, z]) => m.point([x, 0, z])) })), mat: blue })); }); });
  return m;
}
