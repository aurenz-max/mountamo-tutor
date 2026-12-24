/** A fuel pump. */
import { at, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { smooth, tube } from '../../kit/shapes.mjs';
import { Laid, facing, written } from '../../kit/laid.mjs';

export const view = facing(1.8, { up: 0.9, side: 1.6 });

export function build() {
  const m = new Laid(), red = paint('#c8242c', 0.6), dark = paint('#262d3a', 0.4), white = paint('#e6e9ee', 0.4), D = 0.55;
  m.part('base', () => m.box({ x: [-1.2, 1.2], y: [0, 0.18], z: [-0.75, 0.75], bevel: 0.03, mat: paint('#8a939f', 0.2) }));
  m.part('pump', () => { m.box({ x: [-0.98, 0.98], y: [0.18, 3.3], z: [-D, D], r: 0.16, bevel: 0.07, mat: red }); m.marks([round(rect(-0.74, 0.45, 0.74, 1.3), 0.06)], D, paint('#9c1720', 0.4)); });
  m.part('screen', () => { m.box({ x: [-0.76, 0.76], y: [1.85, 3.0], z: [D, D + 0.06], bevel: 0.02, mat: dark }); m.marks([round(rect(-0.64, 2.5, 0.64, 2.88), 0.04)], D + 0.06, { color: '#6fd0e8', glow: 0.4, gloss: 0 }); m.lines(written('25', 0, 2.69, 0.24), D + 0.06, 0.05, dark); for (let i = 0; i < 6; i++) m.marks([round(rect(-0.6 + (i % 3) * 0.44, 1.98 + (i > 2 ? 0.23 : 0), -0.28 + (i % 3) * 0.44, 2.14 + (i > 2 ? 0.23 : 0)), 0.03)], D + 0.06, white); });
  m.part('hose', () => { tube(m, smooth([[0.9, 0.75, 0.25], [1.35, 0.55, 0.35], [1.75, 0.9, 0.4], [1.72, 1.7, 0.4], [1.48, 2.35, 0.4]], 36), 0.085, dark, { n: 14 }); });
  m.part('nozzle', () => { m.box({ x: [0.98, 1.2], y: [1.9, 2.75], z: [0.1, 0.45], bevel: 0.03, mat: dark }); m.move(at(1.46, 2.42, 0.42, 0), () => { m.ext({ pts: round([[-0.16, -0.12], [0.16, -0.12], [0.2, 0.42], [0.04, 0.62], [-0.2, 0.5]], 0.08), from: -0.1, to: 0.1, bevel: 0.04, mat: white }); tube(m, smooth([[0.02, 0.5, 0], [-0.12, 0.78, 0], [-0.42, 0.72, 0]], 12), 0.06, M.chrome, { n: 12 }); }); });
  return m;
}
