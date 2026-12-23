/** Two red dice. Centimetres. */
import { Model, at, circle, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';

export const view = { from: [-2.2, 4.2, 7.4], to: [0.02, 0.6, 0], fov: 22, size: 850 };
const red = paint('#b81420', 0.8), white = paint('#eceef2', 0.4);

export function build() {
  const m = new Model(), S = 0.62, P = 0.32, SPOTS = { 1: [[0, 0]], 2: [[-P, P], [P, -P]], 3: [[-P, P], [0, 0], [P, -P]], 4: [[-P, P], [P, P], [-P, -P], [P, -P]], 5: [[-P, P], [P, P], [0, 0], [-P, -P], [P, -P]], 6: [[-P, P], [P, P], [-P, 0], [P, 0], [-P, -P], [P, -P]] };
  // Opposite sides always add up to seven, so only the three sides in view are marked.
  const die = (x, z, turn, [up, front, left], tag, over) => m.move(at(x, S, z).multiply(turnY(turn)), () => { m.box({ x: [-S, S], y: [-S, S], z: [-S, S], r: 0.14, bevel: 0.12, mat: red, tag, over }); const put = (n, to) => SPOTS[n].forEach(([a, b]) => m.paint({ p: circle(0.115, 24, a, b).map(([u, v]) => to(u, v)), n: to(0, 0).map(q => q / S), mat: white })); put(up, (u, v) => [u, S, -v]); put(front, (u, v) => [u, v, S]); put(left, (u, v) => [-S, v, u]); if (turn < 0) put(7 - left, (u, v) => [S, v, -u]); });
  die(0.82, -0.35, 28, [5, 3, 1], 'a', []); die(-0.72, 0.3, 8, [6, 2, 4], 'b', 'a');
  return m;
}
