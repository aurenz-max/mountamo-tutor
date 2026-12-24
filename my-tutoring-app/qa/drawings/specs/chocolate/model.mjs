/** A bar of chocolate, its wrapper torn open at the top. */
import { at, rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { Laid, facing, heartOf } from '../../kit/laid.mjs';

export const view = facing(1.5, { up: 1.2, side: 2.2 }), ground = false;

export function build() {
  const m = new Laid(), choc = paint('#5a2c16', 0.55), top = paint('#6b381e', 0.6), red = paint('#c8202f', 0.45), foil = { color: '#c9d2de', metal: 0.6, gloss: 0.75 }, gold = paint('#f0c04a', 0.5), W = 1.0, D = 0.16;
  m.move(at(0, 0, 0, -8), () => {
    m.part('chocolate', () => { m.box({ x: [-W + 0.08, W - 0.08], y: [0.1, 3.3], z: [-D, D - 0.06], bevel: 0.03, mat: choc }); for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { const x = -0.88 + c * 0.6, y = 1.28 + r * 0.5; m.box({ x: [x, x + 0.56], y: [y, y + 0.46], z: [D - 0.06, D + 0.08], bevel: 0.07, mat: top }); m.lines([[...round(rect(x + 0.15, y + 0.13, x + 0.41, y + 0.33), 0.03), [x + 0.18, y + 0.13]]], D + 0.08, 0.018, choc); } });
    const torn = (y, k, s) => Array.from({ length: 13 }, (_, i) => [-W - 0.02 + (i / 12) * (2 * W + 0.04), y + (i % 2 ? k : -k * 0.4) + 0.06 * Math.sin(i * s)]);
    m.part('foil', () => m.ext({ pts: [[-W - 0.02, 0.05], [W + 0.02, 0.05], ...torn(1.72, 0.14, 1.7).reverse()], from: D + 0.09, to: D + 0.12, mat: foil }));
    m.part('wrapper', () => { m.ext({ pts: [[-W - 0.06, 0], [W + 0.06, 0], ...torn(1.42, 0.05, 2.3).reverse().map(([x, y]) => [x * 1.04, y])], from: -D - 0.04, to: D + 0.17, bevel: 0.05, mat: red }); m.marks([rect(-W + 0.02, 0.3, W - 0.02, 0.42), rect(-W + 0.02, 1.02, W - 0.02, 1.14)], D + 0.17, gold); m.marks([heartOf(0, 0.75, 0.17)], D + 0.17, paint('#f4ead8', 0.3)); });
  });
  return m;
}
