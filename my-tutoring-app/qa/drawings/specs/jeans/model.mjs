/** A pair of jeans. */
import { circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { Laid, facing, arc, ellipse } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.5, side: 0.9 }), ground = false;

export function build() {
  const m = new Laid(), denim = paint('#2d5c9c', 0.12), dk = paint('#1d3f70', 0.1), th = paint('#e0a040', 0.2);
  m.part('inside', () => m.ext({ pts: ellipse(0, 2.02, 0.92, 0.16, 40), from: -0.3, to: -0.2, mat: dk }));
  m.part('jeans', () => { m.ext({ pts: [[-0.95, 2.0], ...arc(0, 2.0, 0.95, 180, 360, 16, 0.12), [1.05, 1.1], [1.2, 0.2], [1.22, -2.0], [0.38, -2.0], [0.08, 0.35], [-0.08, 0.35], [-0.38, -2.0], [-1.22, -2.0], [-1.2, 0.2], [-1.05, 1.1]], from: -0.2, to: 0.2, bevel: 0.09, mat: denim, crease: 40 });
    const L = (l, w = 0.022, mat = th) => m.lines([l], 0.2, w, mat);
    L([[-0.92, 1.66], ...arc(0, 1.66, 0.96, 182, 358, 14, 0.12)], 0.03, dk); L([[0, 1.55], [0, 0.42]], 0.035, dk); L([[0.18, 1.55], [0.18, 0.85], [0.02, 0.6]]);
    for (const s of [-1, 1]) { L([[s * 0.48, 1.58], ...arc(s * 0.98, 1.56, 0.5, s > 0 ? 180 : 0, s > 0 ? 262 : -82, 10)], 0.026); L([[s * 1.12, -1.82], [s * 0.45, -1.82]]); } });
  m.part('button', () => m.ext({ pts: circle(0.09, 24, 0, 1.75), from: 0.2, to: 0.27, bevel: 0.02, mat: { color: '#d8a030', metal: 1, gloss: 0.7 } }));
  m.part('loops', () => { for (const x of [-0.6, 0.6]) m.box({ x: [x - 0.04, x + 0.04], y: [1.6, 1.98], z: [0.2, 0.25], bevel: 0.01, mat: dk }); });
  return m;
}
