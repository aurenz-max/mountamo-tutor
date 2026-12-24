/** A corn broom, leaning. Decimetres. */
import { at } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, mesh, tube, turned } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';
import { Laid, facing, ellipse } from '../../kit/laid.mjs';

export const view = facing(2.2, { up: 1.3, side: 1.5, far: 11 });

export function build() {
  const m = new Laid(), rnd = dice(5), straw = ['#c9973a', '#b78328', '#d8ab50'].map(c => paint(c, 0.15)), red = paint('#b8202c', 0.3);
  m.move(at(-0.55, 0.06, 0, -17), () => {
    m.part('handle', () => m.rod([0, 1.7, 0], [0, 5.1, 0], 0.085, paint('#a8662c', 0.45), { n: 24, bevel: 0.03 }));
    // Straws fan out from the binding; the far ones first.
    const list = Array.from({ length: 150 }, () => { const a = rnd() * 2 * Math.PI, q = Math.sqrt(rnd()); return [q * Math.cos(a), q * Math.sin(a), rnd()]; }).sort((a, b) => a[1] - b[1]);
    m.part('straw', () => list.forEach(([u, v, q], i) => tube(m, smooth([[u * 0.17, 1.86, v * 0.12], [u * 0.44, 1.35, v * 0.2], [u * 0.72, 0.7, v * 0.27], [u * 0.86, 0.02 + 0.13 * q, v * 0.32]], 5), 0.036, straw[i % 3], { n: 6, ends: false, noShadow: i % 3 > 0 })));
    m.part('binding', () => { const band = (y, a, b) => mesh(m, [y - 0.05, y, y + 0.05].map((h, i) => ellipse(0, 0, a + (i === 1 ? 0.02 : 0), b + (i === 1 ? 0.02 : 0), 40).map(([x, z]) => [x, h, z])), { mat: red }); band(1.1, 0.62, 0.27); band(1.35, 0.5, 0.25); turned(m, smooth([[0.27, 1.62], [0.22, 1.85], [0.13, 2.0], [0.11, 2.1]], 12), { n: 32, mat: red }); });
  });
  return m;
}
