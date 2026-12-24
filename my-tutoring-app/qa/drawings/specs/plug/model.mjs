/** An electric plug. */
import { at, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 1.2, side: 1.2 }), ground = false;

export function build() {
  const m = new Laid(), b = paint('#3f4c62', 0.45), dk = paint('#28303f', 0.4);
  m.move(at(0.1, 0.3, 0, -35), () => {
    m.part('prongs', () => { for (const x of [-0.36, 0.36]) m.box({ x: [x - 0.09, x + 0.09], y: [0.75, 1.75], z: [-0.14, 0.14], bevel: 0.03, mat: { color: '#d8a848', metal: 1, gloss: 0.75 } }); });
    m.part('cord', () => tube(m, smooth([[0, -0.9, 0], [0, -1.5, 0], [-0.35, -2.05, 0], [-1.1, -2.1, 0], [-1.55, -1.6, 0], [-1.7, -0.9, 0]], 44), 0.11, dk, { n: 16 }));
    m.part('plug', () => { m.ext({ pts: round([[-0.72, 0.8], [0.72, 0.8], [0.72, 0.05], [0.3, -0.75], [-0.3, -0.75], [-0.72, 0.05]], [0.1, 0.1, 0.3, 0.1, 0.1, 0.3]), from: -0.36, to: 0.36, bevel: 0.12, mat: b }); for (let i = 0; i < 3; i++) m.box({ x: [-0.3, 0.3], y: [0.1 + i * 0.17, 0.18 + i * 0.17], z: [0.36, 0.4], bevel: 0.015, mat: dk }); for (let i = 0; i < 3; i++) m.lathe({ line: [[0.19, -1.08 + i * 0.13], [0.21, -1.05 + i * 0.13], [0.21, -0.99 + i * 0.13], [0.19, -0.96 + i * 0.13]], n: 28, mat: dk }); });
  });
  return m;
}
