/** A cupcake with a swirl of icing and a cherry. Centimetres times three. */
import { Model, add } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, oval, seen, smooth, tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.3, 3.0, 8], to: [0, 1.12, 0], fov: 22, size: 900 };
const paper = { color: '#1a86c8', gloss: 0.2 }, icing = { color: '#d4648f', gloss: 0.4 }, cherry = { color: '#a80a18', gloss: 0.9 }, bits = ['#f2f4f8', '#e8b010', '#1f7fd0', '#2f9a4a'].map(c => paint(c, 0.5));

export function build() {
  const m = new Model(), N = 96;
  m.part('cup', () => { mesh(m, [[0.66, 0], [0.7, 0.02], [0.8, 0.4], [0.93, 0.92], [0.9, 0.94]].map(([r, y]) => Array.from({ length: N }, (_, j) => { const a = (j / N) * 2 * Math.PI, q = r * (1 + 0.035 * Math.cos(24 * a)); return [q * Math.cos(a), y, q * Math.sin(a)]; })), { mat: paper, tag: 'cup' }); });
  m.part('cake', () => turned(m, smooth([[0.88, 0.9], [0.98, 0.95], [1.0, 1.03], [0.9, 1.12], [0.001, 1.14]], 14), { n: 48, mat: paint('#c78a40', 0.1), over: 'cup', tag: 'cake' }));
  // The icing is one thick rope that winds up to a point.
  const turns = 3.25, L = 150, path = Array.from({ length: L + 1 }, (_, i) => { const u = i / L, a = u * turns * 2 * Math.PI + 0.4, r = 0.68 * (1 - u) ** 0.85; return [r * Math.cos(a), 1.2 + 0.98 * u ** 0.9, r * Math.sin(a)]; }), thick = (u) => 0.3 * (1 - u) ** 0.6 + 0.045;
  m.part('icing', () => {
    // Drawn in lengths, so that each turn lies over the one below it.
    const cut = 26, step = L / cut, done = ['cake', 'cup'];
    turned(m, smooth([[0.7, 1.1], [0.72, 1.3], [0.5, 1.6], [0.2, 2.0], [0.001, 2.15]], 12), { n: 32, mat: icing, over: ['cake', 'cup'], tag: 'core' }); done.push('core');
    const parts = Array.from({ length: cut }, (_, k) => k).filter(k => { const p = path[Math.round((k + 0.5) * step)]; return p[2] > -0.3 * (1 - k / cut) - 0.05; });
    parts.forEach((k) => { const a = Math.max(0, Math.round(k * step) - 3), b = Math.min(L, Math.round((k + 1) * step) + 2); tube(m, path.slice(a, b + 1), (u) => thick((a + u * (b - a)) / L), icing, { n: 22, up: [0, 1, 0], ends: k === 0 || k === cut - 1, over: [...done], tag: `ice${k}` }); done.push(`ice${k}`); });
    for (let i = 0; i < 40; i++) { const k = Math.round(8 + (i / 40) * 118), p = path[k], q = thick(k / L), a = Math.atan2(p[2], p[0]), e = 0.35 + 0.8 * Math.abs(Math.sin(i * 3.7)), n = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)], c = add(p, n, q * 1.01), b = i * 2.1; if (p[2] < 0.05 || !seen(m, view, c, n)) continue; m.hose({ pts: [add(c, [Math.cos(b) * 0.04, Math.sin(b) * 0.04, 0], -1), add(c, [Math.cos(b) * 0.04, Math.sin(b) * 0.04, 0])], r: 0.018, mat: bits[i % 4], over: done, noShadow: true, tag: 'bits' }); }
  });
  m.part('cherry', () => { oval(m, [0, 2.3, 0.02], [0.22, 0.2, 0.22], cherry, { n: 32, rows: 16, over: Array.from({ length: 26 }, (_, k) => `ice${k}`).concat('core', 'bits'), tag: 'cherry' }); m.hose({ pts: smooth([[0, 2.46, 0.02], [0.05, 2.66, 0.02], [0.19, 2.82, 0.02]], 10), r: 0.017, mat: paint('#5b7a22', 0.3), over: 'cherry' }); });
  return m;
}
