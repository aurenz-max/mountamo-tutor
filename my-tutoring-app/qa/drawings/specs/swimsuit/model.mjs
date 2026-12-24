/** A child's one-piece swimsuit. */
import { circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.5, side: 1 }), ground = false;

export function build() {
  const m = new Laid(), half = smooth([[0.62, 1.95], [0.6, 1.4], [0.72, 1.0], [0.95, 0.72], [0.98, 0.2], [0.9, -0.3], [1.02, -0.75], [1.06, -0.98]], 24), leg = smooth([[0.98, -1.12], [0.72, -1.32], [0.42, -1.72], [0.32, -2.0]], 12), neck = smooth([[0.34, 1.95], [0.32, 1.5], [0.26, 1.15], [0.0, 1.0]], 14), blue = paint('#1f74c8', 0.3), right = [...half, ...leg], outline = [...right, ...right.map(([x, y]) => [-x, y]).reverse(), ...neck.map(([x, y]) => [-x, y]), ...neck.slice(0, -1).reverse()];
  m.part('back', () => m.ext({ pts: [...smooth([[0.62, 1.95], [0.6, 1.4], [0.76, 1.0]], 8), ...smooth([[-0.76, 1.0], [-0.6, 1.4], [-0.62, 1.95]], 8), [-0.34, 1.95], ...smooth([[-0.32, 1.7], [0, 1.45], [0.32, 1.7]], 8), [0.34, 1.95]], from: -0.3, to: -0.24, mat: paint('#123f75', 0.1) }));
  m.part('suit', () => { m.ext({ pts: outline, from: -0.12, to: 0.16, bevel: 0.045, mat: blue, crease: 50 }); const dots = []; for (let r = 0; r < 7; r++) for (let c = -2; c <= 2; c++) { const x = c * 0.42 + (r % 2 ? 0.21 : 0), y = 0.8 - r * 0.33; if (Math.abs(x) < 0.76 - Math.max(0, (-1.15 - y)) * 1.2) dots.push(circle(0.075, 18, x, y)); } m.marks(dots, 0.16, paint('#e9eef4', 0.2)); });
  m.part('ruffle', () => m.hose({ pts: neck.map(([x, y]) => [x, y, 0.14]).concat(neck.slice(0, -1).reverse().map(([x, y]) => [-x, y, 0.14])), r: 0.045, mat: paint('#f0c23a', 0.2), noShadow: true }));
  return m;
}
