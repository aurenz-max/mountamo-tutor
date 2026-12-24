/** A tap on its pipe, dripping. */
import { at } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 1, side: 1 }), ground = false;

export function build() {
  const m = new Laid(), st = { color: '#a9b6c6', metal: 0.8, gloss: 0.8 }, blue = paint('#1f6fd0', 0.6), water = { color: '#2a94e6', gloss: 0.9, glow: 0.15 };
  m.part('pipe', () => { m.rod([1.95, 0.35, 0], [1.72, 0.35, 0], 0.62, st, { n: 44, bevel: 0.05 }); tube(m, smooth([[1.75, 0.35, 0], [0.6, 0.35, 0], [-0.5, 0.35, 0], [-1.05, 0.2, 0], [-1.25, -0.3, 0], [-1.25, -0.6, 0]], 50), 0.32, st, { n: 32 }); m.move(at(-1.25, -0.8, 0), () => m.lathe({ line: [[0.32, 0], [0.4, 0.04], [0.4, 0.26], [0.34, 0.3]], n: 40, mat: st })); });
  m.part('handle', () => { m.move(at(0.3, 0.55, 0), () => m.lathe({ line: [[0.34, 0], [0.34, 0.2], [0.18, 0.3], [0.14, 0.75], [0.001, 0.75]], n: 36, mat: st })); tube(m, [[-0.45, 1.32, 0], [0.3, 1.34, 0], [1.05, 1.32, 0]], 0.14, blue, { n: 22 }); m.ball({ at: [0.3, 1.36, 0], r: 0.24, mat: blue }); });
  m.part('water', () => m.move(at(-1.25, -1.62, 0), () => m.lathe({ line: smooth([[0.001, -0.32], [0.21, -0.22], [0.26, -0.03], [0.14, 0.26], [0.001, 0.58]], 24), n: 32, mat: water })));
  return m;
}
