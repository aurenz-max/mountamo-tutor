/** A radio. */
import { circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { smooth, tube } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(1.1, { up: 1, side: 1.4 });

export function build() {
  const m = new Laid(), red = paint('#c23a2a', 0.5), cream = paint('#e9dfc8', 0.3), dk = paint('#2b3342', 0.3), D = 0.5;
  m.part('antenna', () => { m.rod([1.3, 2.1, -0.25], [0.3, 3.6, -0.25], 0.035, M.chrome, { n: 10 }); m.ball({ at: [0.3, 3.62, -0.25], r: 0.08, mat: M.chrome }); });
  m.part('handle', () => tube(m, smooth([[-1.2, 2.05, 0], [-1.05, 2.5, 0], [0, 2.6, 0], [0.8, 2.5, 0], [0.95, 2.05, 0]], 30), 0.085, dk, { n: 14 }));
  m.part('case', () => m.box({ x: [-1.8, 1.8], y: [0, 2.1], z: [-D, D], r: 0.25, bevel: 0.09, mat: red }));
  m.part('speaker', () => { m.ext({ pts: circle(0.78, 60, -0.8, 1.02), from: D, to: D + 0.07, bevel: 0.03, mat: cream, crease: 60 }); m.ext({ pts: circle(0.64, 52, -0.8, 1.02), from: D + 0.07, to: D + 0.08, mat: dk, crease: 60 }); const d = []; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) if (Math.hypot(i, j) < 4.3) d.push(circle(0.038, 10, -0.8 + i * 0.13, 1.02 + j * 0.13)); m.marks(d, D + 0.08, paint('#93a0b2', 0.4)); });
  m.part('dial', () => { m.ext({ pts: round(rect(0.2, 1.25, 1.55, 1.8), 0.08), from: D, to: D + 0.05, bevel: 0.02, mat: { color: '#f4dc9a', glow: 0.35, gloss: 0.3 } }); m.lines(Array.from({ length: 9 }, (_, i) => [[0.34 + i * 0.135, 1.42], [0.34 + i * 0.135, i % 2 ? 1.54 : 1.64]]), D + 0.05, 0.022, dk); m.lines([[[1.0, 1.32], [1.0, 1.73]]], D + 0.05, 0.035, paint('#d0281e')); });
  m.part('knobs', () => { for (const x of [0.52, 1.23]) { m.ext({ pts: circle(0.27, 40, x, 0.68), from: D, to: D + 0.16, bevel: 0.05, mat: cream, crease: 60 }); m.lines([[[x, 0.72], [x + 0.08, 0.88]]], D + 0.16, 0.04, dk); } });
  return m;
}
