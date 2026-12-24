/** A table mirror. */
import { rad } from '../../kit/solids.mjs';
import { smooth } from '../../kit/shapes.mjs';
import { Laid, facing, ellipse } from '../../kit/laid.mjs';

export const view = facing(1.7, { up: 0.6, side: 1.5 });

export function build() {
  const m = new Laid(), gold = { color: '#cf9a2a', metal: 0.8, gloss: 0.7 };
  m.part('stand', () => { m.lathe({ line: smooth([[0.95, 0], [0.98, 0.06], [0.7, 0.16], [0.16, 0.26], [0.1, 0.5]], 18), n: 56, mat: gold }); });
  m.part('frame', () => m.ext({ pts: ellipse(0, 2.05, 1.3, 1.65, 90), from: -0.12, to: 0.08, bevel: 0.05, mat: gold, crease: 60 }));
  m.part('glass', () => { m.flat(ellipse(0, 2.05, 1.12, 1.46, 80), 0.082, { color: '#9cc3dc', gloss: 0.8, metal: 0.3 }); const w = { color: '#eef8ff', glow: 0.5, gloss: 0 }; m.marks([[[-0.72, 1.75], [0.1, 2.95], [0.42, 2.85], [-0.6, 1.4]], [[-0.45, 1.25], [0.6, 2.72], [0.7, 2.55], [-0.36, 1.05]]], 0.082, w); });
  m.part('frame', () => { m.ext({ pts: ellipse(0, 2.05, 1.3, 1.65, 90), holes: [ellipse(0, 2.05, 1.12, 1.46, 80).reverse()], from: 0.08, to: 0.18, bevel: 0.05, mat: gold, crease: 60 }); for (const a of [90, 0, 180]) m.ball({ at: [1.21 * Math.cos(rad(a)), 2.05 + 1.56 * Math.sin(rad(a)), 0.18], r: 0.13, mat: gold }); });
  return m;
}
