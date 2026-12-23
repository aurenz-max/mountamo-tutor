/** Four jigsaw pieces, one still to fit. Centimetres. */
import { Model, at, sub, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth } from '../../kit/shapes.mjs';

export const view = { from: [-1.6, 5.6, 6.2], to: [0.12, 0.1, 0.02], fov: 24, size: 900 };
const C = ['#c8202b', '#1b6fc4', '#dca407', '#2f9444'].map(c => paint(c, 0.45));

export function build() {
  const m = new Model(), S = 1.2, G = 0.012;
  // One edge from corner to corner: k = 1 pushes a knob out, -1 cuts a hole, 0 is straight. The outside is to the right.
  const edge = (a, b, k) => { const d = sub([...b, 0], [...a, 0]), n = [d[1], -d[0]], at2 = (u, v) => [a[0] + d[0] * u + n[0] * v * k, a[1] + d[1] * u + n[1] * v * k]; if (!k) return [a]; return [a, ...smooth([[0.36, 0], [0.43, 0.02], [0.43, 0.07], [0.375, 0.15], [0.42, 0.25], [0.5, 0.275], [0.58, 0.25], [0.625, 0.15], [0.57, 0.07], [0.57, 0.02], [0.64, 0]], 36).map(([u, v]) => at2(u, v))]; };
  const piece = (x, z, [b, r, t, l], mat, tag, over, turn = at(0, 0, 0)) => { const g = G, p = [[x + g, z + g], [x + S - g, z + g], [x + S - g, z + S - g], [x + g, z + S - g]], pts = [...edge(p[0], p[1], b), ...edge(p[1], p[2], r), ...edge(p[2], p[3], t), ...edge(p[3], p[0], l)]; m.move(turn, () => m.ext({ pts, axis: 'y', from: 0, to: 0.2, bevel: 0.028, mat, tag, over })); };
  m.move(turnY(10), () => {
    m.part('pieces', () => {
      piece(-S, 0, [1, -1, 0, 0], C[0], 'a');
      piece(0, 0, [-1, 0, 0, 1], C[1], 'b', 'a');
      piece(-S, -S, [0, 1, -1, 0], C[2], 'c', ['a', 'b']);
    });
    // The last one waits beside its place.
    m.part('last', () => piece(0, -S, [0, 0, 1, -1], C[3], 'd', ['a', 'b', 'c'], at(0.52, 0, 0.42).multiply(turnY(-14))));
  });
  return m;
}
