/** A baby's bib. Decimetres. */
import { Model, at, circle, turnX } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, smooth, tube } from '../../kit/shapes.mjs';

export const view = { from: [-1.0, 1.4, 9], to: [0, 0.18, 0], fov: 21, size: 800 }, ground = false;
const yellow = { color: '#e0b02c', gloss: 0.06 }, blue = { color: '#1f6cc0', gloss: 0.1 };

export function build() {
  const m = new Model(), rim = smooth([[0, -1.3], [0.62, -1.18], [0.98, -0.72], [1.04, -0.1], [0.92, 0.45], [0.8, 0.95], [0.6, 1.38], [0.3, 1.52], [0.16, 1.4], [0.24, 1.26], [0.42, 1.1], [0.47, 0.82], [0.32, 0.56], [0, 0.46]], 44), left = rim.slice(1, -1).reverse().map(([x, y]) => [-x, y]), all = [...rim, ...left], puff = (x, y) => 0.1 * Math.sin(x * 2.4 + 0.6) + 0.05 * Math.cos(y * 2.2) - 0.05 * x * x;
  // The cloth is drawn as strips from the neck edge out to the outside edge.
  m.part('cloth', () => { const out = rim.slice(0, 29), inn = rim.slice(29).reverse(), at2 = (l, u) => { const k = u * (l.length - 1), i = Math.min(l.length - 2, Math.floor(k)); return [0, 1].map(d => l[i][d] + (l[i + 1][d] - l[i][d]) * (k - i)); }; for (const s of [-1, 1]) mesh(m, Array.from({ length: 41 }, (_, i) => { const u = i / 40, a = at2(out, u), b = at2(inn, u); return Array.from({ length: 11 }, (_, j) => { const v = j / 10, x = a[0] + (b[0] - a[0]) * v, y = a[1] + (b[1] - a[1]) * v; return [s * x, y, puff(s * x, y)]; }); }), { mat: yellow, ring: false, tag: 'cloth' }); });
  m.part('edge', () => tube(m, all.map(([x, y]) => [x, y, puff(x, y)]), 0.06, blue, { n: 12, loop: true, over: 'cloth', tag: 'edge' }));
  m.part('stud', () => m.move(at(-0.33, 1.38, puff(-0.33, 1.38) + 0.03).multiply(turnX(90)), () => m.lathe({ line: [[0.075, 0], [0.075, 0.03], [0.04, 0.045]], n: 22, mat: paint('#e6eaf0', 0.5), over: ['cloth', 'edge'] })));
  // A duck is sewn on the front.
  m.part('duck', () => { const flat = (p, mat, tag, over, h) => m.keep({ faces: [{ kind: 'cap', holes: [], n: [0, 0, 1], p: p.map(([x, y]) => [x, y, 0.17 + h]) }], mat, tag, over: ['cloth', ...over], noShadow: true }), white = paint('#eef0f4', 0.1); flat(smooth([[-0.5, -0.36], [-0.56, -0.12], [-0.3, -0.24], [0, -0.22], [0.12, -0.06], [0.1, 0.14], [0.26, 0.28], [0.44, 0.16], [0.42, -0.04], [0.46, -0.3], [0.3, -0.58], [-0.1, -0.64], [-0.38, -0.56]], 60, true).slice().reverse(), white, 'duck', [], 0); flat([[0.42, 0.16], [0.66, 0.1], [0.43, 0.02]].reverse(), paint('#e07a12', 0.2), 'beak', ['duck'], 0.002); flat(circle(0.032, 16, 0.31, 0.14), paint('#1a2230', 0.3), 'eye', ['duck'], 0.004); flat(smooth([[-0.22, -0.36], [0.02, -0.32], [0.18, -0.38], [0.04, -0.52], [-0.14, -0.5]], 30, true).slice().reverse(), paint('#c9d4e2', 0.1), 'wing', ['duck'], 0.004); });
  return m;
}
