/** A wooden toy block. Centimetres divided by two. */
import { Model, at, rad, rect, round, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';

export const view = { from: [-2.4, 3.6, 7.6], to: [0, 0.78, 0], fov: 18, size: 800 };
const wood = paint('#d2a05c', 0.35), red = paint('#c4202a', 0.4), blue = paint('#1f6cc0', 0.4), green = paint('#2f8f40', 0.4), cream = paint('#ecd9b0', 0.25);

export function build() {
  const m = new Model(), S = 0.8;
  m.move(at(0, S, 0).multiply(turnY(8)), () => {
    m.part('block', () => { m.box({ x: [-S, S], y: [-S, S], z: [-S, S], r: 0.07, bevel: 0.06, mat: wood, tag: 'block' });
      const F = 0.64, side = (to, n, mat, strokes) => { const on = (p, mt, width) => m.paint({ p: p.map(([u, v]) => to(u, v)), n, mat: mt, width }); on(round(rect(-F, -F, F, F), 0.07), mat); on(round(rect(-F + 0.09, -F + 0.09, F - 0.09, F - 0.09), 0.05), cream); strokes.forEach(p => on(p, mat, 0.12)); };
      const arc = (cx, cy, rx, ry, a0, a1) => Array.from({ length: 15 }, (_, i) => { const a = rad(a0 + ((a1 - a0) * i) / 14); return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
      side((u, v) => [u, v, S], [0, 0, 1], red, [[[-0.28, -0.36], [0, 0.38], [0.28, -0.36]], [[-0.17, -0.1], [0.17, -0.1]]]);
      side((u, v) => [-S, v, u], [-1, 0, 0], blue, [[[-0.2, -0.36], [-0.2, 0.36], [0.02, 0.36], ...arc(0.02, 0.18, 0.2, 0.18, 90, -90), [-0.2, 0]], [[-0.2, 0], [0.05, 0], ...arc(0.05, -0.18, 0.22, 0.18, 90, -90), [-0.2, -0.36]]]);
      side((u, v) => [u, S, -v], [0, 1, 0], green, [arc(0.04, 0, 0.3, 0.36, 50, 310)]); });
  });
  return m;
}
