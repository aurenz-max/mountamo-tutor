/** A saxophone. */
import { at, circle } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { smooth, tube } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.6, side: 0.7 }), ground = false;

export function build() {
  const m = new Laid(), gold = { color: '#d99a20', metal: 0.75, gloss: 0.75 }, pale = paint('#ecd9a0', 0.6);
  m.part('neck', () => { tube(m, smooth([[0.55, 1.35, 0], [0.55, 1.8, 0], [0.15, 2.1, 0], [-0.4, 1.95, 0]], 22), (t) => 0.13 - 0.04 * t, gold, { n: 18 }); tube(m, [[-0.35, 1.97, 0], [-0.6, 1.88, 0], [-0.82, 1.76, 0]], (t) => 0.12 - 0.05 * t, paint('#262d3a', 0.5), { n: 16 }); });
  m.part('body', () => tube(m, smooth([[0.55, 1.4, 0], [0.52, 0.5, 0], [0.46, -0.6, 0], [0.38, -1.25, 0], [0.0, -1.75, 0], [-0.55, -1.75, 0], [-0.9, -1.3, 0], [-1.02, -0.7, 0], [-1.1, -0.2, 0]], 90), (t) => 0.13 + 0.3 * t ** 1.3, gold, { n: 30, ends: false }));
  m.part('bell', () => m.move(at(-1.1, -0.22, 0, 9), () => { m.lathe({ line: smooth([[0.43, -0.05], [0.47, 0.2], [0.6, 0.45], [0.82, 0.6]], 16), n: 56, mat: gold }); m.keep({ faces: [{ kind: 'cap', holes: [], n: m.dir([0, 1, 0]), p: circle(0.8, 56).map(([x, z]) => m.point([x, 0.59, z])).reverse() }], mat: paint('#6d4208', 0.3) }); tube(m, circle(0.82, 60).map(([x, z]) => [x, 0.6, z]), 0.045, gold, { n: 10, loop: true, up: [0, 1, 0] }); }));
  m.part('keys', () => { for (const [y, r] of [[1.05, 0.12], [0.75, 0.13], [0.42, 0.15], [0.05, 0.16], [-0.35, 0.18], [-0.78, 0.2]]) { const x = 0.51 + (y - 0.4) * 0.04; m.ext({ pts: circle(r, 28, x, y), from: 0.24, to: 0.32, bevel: 0.03, mat: gold }); m.ext({ pts: circle(r * 0.6, 24, x, y), from: 0.32, to: 0.35, bevel: 0.015, mat: pale }); } m.rod([0.8, 1.15, 0.12], [0.72, -0.95, 0.2], 0.03, M.chrome, { n: 8 }); m.ext({ pts: circle(0.24, 32, -0.35, -1.72), from: 0.36, to: 0.44, bevel: 0.03, mat: gold }); });
  return m;
}
