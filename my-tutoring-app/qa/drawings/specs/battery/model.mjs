/** One battery. */
import { M, paint } from '../../kit/materials.mjs';
import { mesh, decal } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(1.6, { up: 0.9, side: 1.2 });

export function build() {
  const m = new Laid(), black = paint('#2b3446', 0.55), copper = { color: '#d08a3a', metal: 0.9, gloss: 0.7 }, R = 0.8;
  m.part('battery', () => { m.lathe({ line: [[R - 0.05, 0], [R, 0.05], [R, 2.05]], n: 64, mat: black }); m.lathe({ line: [[R, 2.05], [R, 2.9], [R - 0.06, 2.98], [0.001, 2.98]], n: 64, mat: copper }); m.lathe({ line: [[0.3, 2.96], [0.3, 3.16], [0.26, 3.2], [0.001, 3.2]], n: 40, mat: M.chrome }); m.lathe({ line: [[R + 0.004, 2.0], [R + 0.004, 2.08]], n: 64, mat: paint('#f0e6d0', 0.4) }); });
  const on = (u, v) => [(R + 0.008) * Math.sin(u / R), v, (R + 0.008) * Math.cos(u / R)], w = paint('#f2f4f7', 0.3);
  m.part('marks', () => { const bar = (x0, y0, x1, y1) => mesh(m, [0, 1].map(i => Array.from({ length: 9 }, (_, j) => on(x0 + ((x1 - x0) * j) / 8, i ? y1 : y0))), { mat: w, ring: false, noShadow: true }); bar(-0.28, 2.45, 0.24, 2.58); bar(-0.085, 2.26, 0.045, 2.77); const b = [[0.16, 1.78], [-0.38, 0.98], [-0.04, 0.98], [-0.2, 0.3], [0.36, 1.18], [0.02, 1.18]]; decal(m, b.flatMap((p, i) => { const q = b[(i + 1) % 6]; return [0, 0.33, 0.66].map(k => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); }), [-0.01, 1.08], on, { color: '#f5c832', glow: 0.3, gloss: 0.2 }, { noShadow: true }); });
  return m;
}
