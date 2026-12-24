/** A bookmark with a tassel. */
import { at, circle, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';
import { Laid, facing, starOf } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.6, side: 0.9 }), ground = false;

export function build() {
  const m = new Laid(), rnd = dice(4), gold = ['#e2a820', '#c98c10', '#f0c044'].map(c => paint(c, 0.25));
  m.move(at(0.1, -0.4, 0, -14), () => {
    m.part('bookmark', () => { m.ext({ pts: round([[-0.72, 1.45], [0.72, 1.45], [0.72, -1.75], [0, -1.25], [-0.72, -1.75]], [0.14, 0.14, 0, 0, 0]), holes: [circle(0.13, 24, 0, 1.15).reverse()], from: -0.05, to: 0.05, bevel: 0.02, mat: paint('#c4202e', 0.35) }); m.marks([starOf(0, 0.25, 0.42)], 0.05, paint('#f0c03a', 0.3)); m.lines([[[-0.58, 1.28], [-0.58, -1.45]], [[0.58, 1.28], [0.58, -1.45]]], 0.05, 0.03, paint('#f0c03a', 0.3)); });
    m.part('tassel', () => { tube(m, smooth([[0, 1.15, 0.05], [0.02, 1.5, 0.1], [0.3, 1.95, 0.1], [0.75, 1.9, 0.1], [0.98, 1.55, 0.1]], 24), 0.05, gold[0], { n: 10 }); for (let i = 0; i < 22; i++) { const x = -0.2 + 0.4 * rnd(); m.hose({ pts: [[0.99 + x * 0.35, 1.38, 0.1], [1.0 + x, 0.9, 0.12], [1.02 + x * 1.35, 0.5 + 0.08 * rnd(), 0.1]], r: 0.03, mat: gold[i % 3], noShadow: true }); } m.ball({ at: [0.99, 1.48, 0.12], r: 0.15, mat: gold[0] }); m.box({ x: [0.87, 1.12], y: [1.26, 1.34], z: [0.02, 0.24], bevel: 0.02, mat: paint('#c4202e', 0.3) }); });
  });
  return m;
}
