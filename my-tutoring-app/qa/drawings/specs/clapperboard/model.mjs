/** A film clapperboard. */
import { at, circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { Laid, facing, written } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.6, side: 1 }), ground = false;

export function build() {
  const m = new Laid(), blk = paint('#2c3546', 0.35), w = paint('#e8eaee', 0.3), stripes = (n, slant) => Array.from({ length: n }, (_, i) => { const x = -1.7 + i * 0.78; return [[x, 0.02], [x + 0.39, 0.02], [x + 0.39 + slant, 0.4], [x + slant, 0.4]].map(([a, b]) => [Math.max(-1.74, Math.min(1.74, a)), b]); });
  m.part('board', () => { m.ext({ pts: round(rect(-1.75, -1.5, 1.75, 0.55), 0.08), from: -0.08, to: 0.06, bevel: 0.03, mat: blk }); m.lines([[[-1.6, -0.15], [1.6, -0.15]], [[-1.6, -0.75], [1.6, -0.75]], [[-0.5, -0.15], [-0.5, -0.75]], [[0.6, -0.15], [0.6, -0.75]]], 0.06, 0.035, w); m.marks([[[-0.28, -1.32], [0.32, -1.08], [-0.28, -0.86]]], 0.06, w); m.lines([...written('1', -1.05, -0.45, 0.3), ...written('2', 0.05, -0.45, 0.3), ...written('3', 1.15, -0.45, 0.3)], 0.06, 0.05, w); });
  m.part('arm', () => { m.move(at(0, 0.12, 0), () => { m.ext({ pts: rect(-1.75, 0, 1.75, 0.42), from: 0.06, to: 0.14, bevel: 0.02, mat: blk }); m.marks(stripes(5, 0.25), 0.14, w); }); m.move(at(-1.7, 0.62, 0, 17).multiply(at(1.7, 0, 0)), () => { m.ext({ pts: rect(-1.75, 0, 1.75, 0.42), from: 0.0, to: 0.14, bevel: 0.02, mat: blk }); m.marks(stripes(5, -0.25).map(l => l), 0.14, w); }); m.ext({ pts: circle(0.09, 24, -1.55, 0.6), from: 0.14, to: 0.2, bevel: 0.02, mat: M.chrome }); });
  return m;
}
