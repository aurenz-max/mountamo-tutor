/** A yield sign: a white triangle with a wide red border, one corner down, on a steel post. Metres. */
import { Model, circle, round, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { written } from '../../kit/laid.mjs';
import { roadSign } from '../../kit/everyday.mjs';

export const view = { from: [-1.6, 1.5, 6.2], to: [0, 1.3, 0], fov: 30, size: 1000 };
const red = paint('#b8121f', 0.5), white = paint('#f1f4f8', 0.4), tri = (k, r = 0.1) => round(circle(2 * (0.42 - k), 3, 0, 0, -Math.PI / 2), r, 8);
const Y = [[[0, 1], [0.5, 0.48], [1, 1]], [[0.5, 0.48], [0.5, 0]]];

export function build() {
  const m = new Model();
  m.move(turnY(-6), () => roadSign(m, { outline: (k) => tri(k, 0.1 - k), y: 1.9, edge: white, face: red, rim: 0.02, low: 0.84, high: 0.34, mark: () => {
    m.paint({ p: tri(0.17, 0.02).map(q => [...q, 0]), n: [0, 0, 1], mat: white });
    // The word sits in the red bar's white middle, small, as on the real sign.
    const h = 0.09, w = h * 0.62, step = w + h * 0.3, x0 = -(step * 5 - h * 0.3) / 2;
    const word = [...Y.map(l => l.map(([x, y]) => [x0 + x * w, 0.13 + (y - 0.5) * h])), ...written('IELD', step / 2, 0.13, h)];
    for (const l of word) m.paint({ p: l.map(q => [...q, 0]), n: [0, 0, 1], mat: red, width: 0.018 });
  } }));
  return m;
}
