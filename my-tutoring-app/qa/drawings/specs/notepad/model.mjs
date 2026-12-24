/** A notepad with a wire along its top. */
import { at, circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { tube } from '../../kit/shapes.mjs';
import { Laid, facing, arc } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.6, side: 1.2 }), ground = false;

export function build() {
  const m = new Laid(), W = 1.3, H = 1.7;
  m.move(at(0, 0, 0, 5), () => {
    m.part('cover', () => m.ext({ pts: round(rect(-W - 0.05, -H - 0.05, W + 0.05, H + 0.05), 0.12), from: -0.28, to: -0.2, bevel: 0.02, mat: paint('#1f6fc4', 0.4) }));
    m.part('pages', () => { m.ext({ pts: round(rect(-W, -H, W, H), 0.1), from: -0.2, to: 0, mat: paint('#c9c4b4', 0.05) }); m.ext({ pts: round(rect(-W, -H, W, H), 0.1), from: 0, to: 0.03, bevel: 0.01, mat: paint('#ece9df', 0.1) }); m.lines(Array.from({ length: 9 }, (_, i) => [[-W + 0.12, 0.95 - i * 0.29], [W - 0.12, 0.95 - i * 0.29]]), 0.03, 0.018, paint('#6fa3d6')); m.lines([[[-0.92, 1.2], [-0.92, -H + 0.08]]], 0.03, 0.018, paint('#d8606a')); m.marks(Array.from({ length: 8 }, (_, i) => circle(0.07, 16, -1.05 + i * 0.3, 1.42)), 0.03, paint('#39424f')); });
    m.part('wire', () => { for (let i = 0; i < 8; i++) { const x = -1.05 + i * 0.3; tube(m, arc(0, 0, 0.22, -30, 205, 14).map(([z, y]) => [x, 1.6 + y * 1.1, z - 0.08]), 0.035, M.chrome, { n: 10 }); } });
  });
  return m;
}
