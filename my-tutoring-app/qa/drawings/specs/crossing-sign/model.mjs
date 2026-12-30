/** A crossing sign: a yellow diamond on a steel post, with two children walking. Metres. */
import { Model, circle, round, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { roadSign } from '../../kit/everyday.mjs';

export const view = { from: [-1.6, 1.5, 6.2], to: [0, 1.34, 0], fov: 30, size: 1000 };
const yellow = paint('#f2b80c', 0.45), black = paint('#14171f', 0.3), diamond = (k) => round(circle(0.84 - k * 1.41, 4, 0, 0, 0), 0.09);

export function build() {
  const m = new Model();
  // One walker, `h` tall with its feet at (x, y), going left: head, body, arms and legs as thick strokes.
  const walker = (x, y, h) => {
    const p = (l) => l.map(([a, b]) => [x + a * h, y + b * h, 0]), stroke = (l, w) => m.paint({ p: p(l), n: [0, 0, 1], mat: black, width: w * h, curve: false });
    m.paint({ p: circle(0.1 * h, 26, x - 0.02 * h, y + 0.9 * h).map(q => [...q, 0]), n: [0, 0, 1], mat: black });
    stroke([[0, 0.7], [0.01, 0.5]], 0.17); stroke([[0, 0.48], [-0.09, 0.27], [-0.2, 0.04]], 0.1); stroke([[0.01, 0.48], [0.07, 0.26], [0.2, 0.05]], 0.1);
    stroke([[-0.02, 0.72], [-0.14, 0.57], [-0.23, 0.47]], 0.07); stroke([[0.02, 0.72], [0.13, 0.58], [0.2, 0.44]], 0.07);
  };
  m.move(turnY(-6), () => roadSign(m, { outline: diamond, y: 1.95, edge: black, face: yellow, rim: 0.035, low: 0.86, high: 0.6, mark: () => { walker(-0.2, -0.36, 0.72); walker(0.24, -0.36, 0.55); } }));
  return m;
}
