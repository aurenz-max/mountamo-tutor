/** An old Greek pot with two handles. */
import { at, circle, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, decal, tube, turned } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(1.65, { up: 1.5, side: 1.2 });

export function build() {
  const m = new Laid(), clay = paint('#c4672e', 0.35), black = paint('#2a1c18', 0.4), pale = paint('#e8b070', 0.3);
  const line = smooth([[0.42, 0], [0.45, 0.1], [0.26, 0.22], [0.5, 0.6], [0.95, 1.25], [1.08, 1.75], [0.92, 2.2], [0.48, 2.5], [0.3, 2.72], [0.3, 3.05], [0.48, 3.22], [0.5, 3.3]], 88), R = (y) => { const i = Math.max(1, line.findIndex(q => q[1] >= y)), [a, b] = [line[i - 1], line[i]]; return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]); };
  m.part('handles', () => { for (const s of [-1, 1]) tube(m, smooth([[s * 0.3, 2.98, 0], [s * 0.72, 3.02, 0], [s * 0.98, 2.7, 0], [s * 0.88, 2.2, 0]], 26), 0.085, black, { n: 16 }); });
  m.part('hollow', () => turned(m, [[0.46, 3.29], [0.28, 3.05], [0.001, 2.95]], { n: 48, mat: black, flip: true, both: true }));
  const ring = (a, b, mat, k = 1) => turned(m, line.filter(q => q[1] >= a - 0.03 && q[1] <= b + 0.03).map(([r, y]) => [r * k, y]), { n: 80, mat });
  m.part('pot', () => { turned(m, line, { n: 80, mat: clay }); });
  m.part('pattern', () => { ring(0, 0.2, black, 1.006); ring(0.62, 0.72, black, 1.006); ring(1.1, 1.18, black, 1.006); ring(2.12, 2.2, black, 1.006); ring(2.78, 3.0, black, 1.012);
    const on = (a, y, k = 1.012) => [R(y) * k * Math.sin(a), y, R(y) * k * Math.cos(a)];
    // Rays at the foot, a key pattern round the middle and leaves on the shoulder.
    for (let i = -5; i <= 5; i++) { const a = i * 0.3; decal(m, [[a - 0.12, 0.75], [a + 0.12, 0.75], [a, 1.07]], [a, 0.85], on, black, { noShadow: true }); }
    for (let i = -4; i <= 4; i++) { const a = i * 0.34 - 0.15; tube(m, [[0, 1.35], [0, 1.95], [0.26, 1.95], [0.26, 1.52], [0.11, 1.52], [0.11, 1.75]].flatMap((p, k, l) => { const q = l[k + 1] ?? p; return [0, 0.25, 0.5, 0.75].map(t => on(a + p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)); }), 0.032, black, { n: 8, flat: 0.5, noShadow: true }); }
    for (let i = -4; i <= 4; i++) { const a = i * 0.34; decal(m, [[a - 0.08, 2.3], [a, 2.24], [a + 0.08, 2.3], [a, 2.46]], [a, 2.32], on, black, { noShadow: true }); } });
  m.part('lip', () => tube(m, circle(0.49, 48).map(([x, z]) => [x, 3.29, z]), 0.05, black, { n: 12, loop: true, up: [0, 1, 0] }));
  return m;
}
