/** An artist's brush. */
import { at } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { smooth, turned } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.8, side: 0.9 }), ground = false;

export function build() {
  const m = new Laid();
  m.move(at(0, 0, 0, -42), () => {
    m.part('handle', () => m.lathe({ line: smooth([[0.02, 2.75], [0.07, 2.6], [0.1, 1.9], [0.15, 1.0], [0.21, 0.35], [0.17, 0.02]], 30).reverse(), n: 32, mat: paint('#c4452a', 0.6) }));
    m.part('ring', () => { m.lathe({ line: [[0.27, -0.72], [0.24, -0.4], [0.19, 0.04], [0.2, 0.06]], n: 36, mat: M.chrome }); for (const y of [-0.12, -0.24]) m.lathe({ line: [[0.225 - y * 0.1, y], [0.225 - y * 0.1, y + 0.04]], n: 36, mat: M.steel }); });
    m.part('hairs', () => m.move(at(0, -0.7, 0, 180), () => turned(m, smooth([[0.25, 0], [0.34, 0.35], [0.33, 0.68], [0.2, 1.05], [0.05, 1.35], [0.001, 1.42]], 26), { n: 48, k: (a) => 1 + 0.03 * Math.sin(a * 16), mat: { color: '#7a4a26', gloss: 0.2 } })));
    m.part('paint', () => m.move(at(0, -0.7, 0, 180), () => turned(m, smooth([[0.348, 0.5], [0.34, 0.68], [0.215, 1.05], [0.06, 1.36], [0.001, 1.46]], 20), { n: 48, k: (a, y) => 1 + 0.03 * Math.sin(a * 16), mat: paint('#1f74d8', 0.8) })));
  });
  return m;
}
