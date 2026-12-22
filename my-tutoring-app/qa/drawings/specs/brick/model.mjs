/** A red clay brick with three holes. Decimetres. */
import { Model, circle, rect, round, turnX } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { dice } from '../../kit/parts.mjs';

export const view = { from: [-3.2, 3.8, 7], to: [0, 0.32, 0], fov: 21, size: 1000 };
const clay = paint('#a03d24', 0.05), dark = paint('#5e2012', 0.03), pale = paint('#c46a4a', 0.03);

export function build() {
  const m = new Model(), rnd = dice(31), X = 1.15, Z = 0.55, Y = 0.66;
  m.part('brick', () => m.move(turnX(-90), () => {
    m.ext({ pts: round(rect(-X, -Z, X, Z), 0.05), from: 0, to: Y, bevel: 0.035, mat: clay });
    // The three holes, looking in from the front: the far wall catches some light, and the near rim hides the rest.
    for (const x of [-0.68, 0, 0.68]) {
      m.paint({ p: circle(0.205, 44, x, 0).map(q => [...q, Y]), n: [0, 0, 1], mat: paint('#220a05', 0.02) });
      m.paint({ p: [...Array.from({ length: 23 }, (_, i) => { const a = (i / 22) * Math.PI - 0.35; return [x + 0.205 * Math.cos(a), 0.205 * Math.sin(a), Y]; }), ...Array.from({ length: 23 }, (_, i) => { const a = (1 - i / 22) * Math.PI - 0.35; return [x + 0.03 + 0.17 * Math.cos(a), -0.075 + 0.17 * Math.sin(a), Y]; })], n: [0, 0, 1], mat: paint('#7c2c18', 0.03) });
    }
    // Sand and small pits left by the kiln, on the three sides that show.
    const speck = (on, n, w, h, count) => { for (let i = 0; i < count; i++) { const a = (rnd() - 0.5) * w, b = (rnd() - 0.5) * h, r = 0.007 + 0.016 * rnd() ** 2; if (on === top && [-0.68, 0, 0.68].some(x => Math.hypot(a - x, b) < 0.25)) continue; m.paint({ p: circle(r, 7, 0, 0, rnd() * 3).map(([u, v]) => on(a + u * (1 + rnd() * 0.6), b + v)), n, mat: i % 3 ? dark : pale, opacity: 0.75 }); } };
    const top = (a, b) => [a, b, Y];
    speck(top, [0, 0, 1], 2 * X - 0.16, 2 * Z - 0.16, 130);
    speck((a, b) => [a, -Z, Y / 2 + b], [0, -1, 0], 2 * X - 0.16, Y - 0.14, 100);
    speck((a, b) => [-X, a, Y / 2 + b], [-1, 0, 0], 2 * Z - 0.16, Y - 0.14, 50);
  }));
  return m;
}
