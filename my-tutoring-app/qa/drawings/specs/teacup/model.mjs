/** A bowl-shaped cup of green tea. */
import { at, circle, rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, mesh, tube, vessel } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-1.4, 4, 8.6], to: [0, 0.9, 0], fov: 24, size: 850 };

export function build() {
  const m = new Laid(), mat = paint('#2f6f8f', 0.7);
  m.part('cup', () => vessel(m, { out: smooth([[0.001, 0.02], [0.6, 0], [0.62, 0.14], [0.95, 0.4], [1.28, 0.95], [1.38, 1.6], [1.36, 1.68]], 34), inn: smooth([[0.001, 0.3], [0.8, 0.45], [1.2, 1.0], [1.32, 1.66]], 18), mat, inside: paint('#dfe6ea', 0.6), n: 64 }));
  m.solids.splice(1, 0); 
  m.part('tea', () => m.keep({ faces: [{ kind: 'cap', holes: [], n: [0, 1, 0], p: circle(1.255, 64).map(([x, z]) => [x, 1.32, z]).reverse() }], mat: { color: '#7f9e2c', gloss: 0.9 }, noShadow: true }));
  m.part('cup', () => { const out = smooth([[0.62, 0.14], [0.95, 0.4], [1.28, 0.95], [1.38, 1.6], [1.36, 1.68]], 24); mesh(m, out.map(([r, y]) => Array.from({ length: 41 }, (_, j) => { const a = -0.12 + (j / 40) * (Math.PI + 0.24); return [r * Math.cos(a), y, r * Math.sin(a)]; })), { mat, ring: false }); });
  m.part('tag', () => { m.hose({ pts: smooth([[0.55, 1.36, 0.95], [0.62, 1.7, 1.22], [0.66, 1.2, 1.3], [0.68, 0.95, 1.32]], 16), r: 0.018, mat: paint('#eef0f2', 0.1) }); m.move(at(0.7, 0.66, 1.36, 6), () => { m.ext({ pts: round(rect(-0.24, -0.3, 0.24, 0.3), 0.04), from: -0.02, to: 0.03, bevel: 0.01, mat: paint('#e8dfc4', 0.2) }); m.marks([smooth([[0, 0.2], [0.13, 0.02], [0, -0.18], [-0.13, 0.02]], 24, true)], 0.03, paint('#3f8a3a', 0.2)); }); });
  m.part('steam', () => { for (const [x, h] of [[-0.45, 0], [0, 0.25], [0.45, 0.05]]) tube(m, smooth([[x, 1.75 + h, 0], [x + 0.14, 2.05 + h, 0], [x - 0.12, 2.4 + h, 0], [x + 0.08, 2.75 + h, 0]], 20), (t) => 0.075 * Math.sin(Math.PI * Math.min(1, 0.08 + t * 0.9)), paint('#cdd8e4', 0.05), { n: 12, noShadow: true }); });
  return m;
}
