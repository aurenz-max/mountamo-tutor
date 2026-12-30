/** A sand timer in a wooden frame. The sand runs down. Decimetres. */
import { circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, turned } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-1.6, 2.6, 9.4], to: [0, 1.7, 0], fov: 25, size: 900 };
const wood = { color: '#8a4a20', gloss: 0.5 }, sand = paint('#e9b75a', 0.08), glass = { color: '#9fd6f2', clear: true, gloss: 1 };
const wall = (y) => 0.06 + 0.74 * Math.min(1, Math.abs(y - 1.7) / 0.95) ** 0.72 * (Math.abs(y - 1.7) > 1.0 ? Math.sqrt(Math.max(0, 1 - ((Math.abs(y - 1.7) - 1.0) / 0.42) ** 2 * 0.4)) : 1);

export function build(t) {
  const m = new Laid(), u = t === undefined ? 0.4 : 0.96 * t, cap = (y0, y1) => m.part('frame', () => { m.ext({ pts: circle(1.12, 72), axis: 'y', from: y0, to: y1, bevel: 0.05, mat: wood, crease: 60 }); });
  cap(0, 0.2);
  const posts = (front) => m.part('frame', () => { for (const a of [35, 145, 215, 325]) { const r = (a * Math.PI) / 180; if ((Math.sin(r) > 0) !== front) continue; m.move(new (m.stack[0].constructor)().makeTranslation(0.95 * Math.cos(r), 0.2, 0.95 * Math.sin(r)), () => turned(m, smooth([[0.09, 0], [0.07, 0.2], [0.1, 0.45], [0.06, 1.0], [0.075, 1.5], [0.06, 2.0], [0.1, 2.55], [0.07, 2.8], [0.09, 3.0]], 30), { n: 22, mat: wood })); } });
  posts(false);
  m.part('glass', () => turned(m, Array.from({ length: 41 }, (_, i) => { const y = 0.24 + (i / 40) * 2.92; return [wall(y), y]; }), { n: 56, mat: glass, noShadow: true }));
  m.part('sand', () => {
    // The top cone sinks and the heap below grows by as much.
    const hi = 1.76 + 0.82 * (1 - u) ** 0.62, lo = 0.28 + 0.9 * (0.25 + 0.75 * u) ** 0.62, line = [[0.001, 0.28], ...Array.from({ length: 12 }, (_, i) => { const y = 0.28 + (i / 12) * (lo - 0.28); return [Math.min(wall(y) - 0.04, (lo - y) * 1.15), y]; }), [0.001, lo]];
    turned(m, line, { n: 48, mat: sand }); m.rod([0, lo - 0.05, 0], [0, 1.76, 0], 0.022, sand, { noShadow: true }); turned(m, [[0.02, 1.7], ...Array.from({ length: 10 }, (_, i) => { const y = 1.72 + (i / 9) * (hi - 1.72); return [Math.max(0.02, wall(y) - 0.045), y]; }), [0.001, hi - 0.06]], { n: 48, mat: sand });
  });
  m.part('glass', () => { for (const q of [0.62, 1]) m.hose({ pts: Array.from({ length: 7 }, (_, i) => { const y = 1.7 + (q === 1 ? 1 : -1) * (0.5 + i * 0.12), r = wall(y) * 0.98, w = 2.05; return [r * Math.cos(w), y, r * Math.sin(w)]; }), r: 0.028, mat: paint('#eaf6ff', 0.5), noShadow: true }); });
  posts(true); cap(3.2, 3.4);
  return m;
}
export const motion = { seconds: 8, frames: 40, build };
