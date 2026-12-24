/** A blue feather. Centimetres. */
import { Model, at, unit } from '../../kit/solids.mjs';
import { tube } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';

export const view = { from: [-0.9, 1.6, 9], to: [0, 0, 0], fov: 23, size: 900 }, ground = false;
const blues = ['#1a62b0', '#2477c8', '#124c90'].map(c => ({ color: c, gloss: 0.3 })), quill = { color: '#d9d2bd', gloss: 0.5 };

export function build(t = 0) {
  const m = new Model(), w = 2 * Math.PI * t, rnd = dice(21);
  const spine = (u) => [0.34 * Math.sin(u * 2.2) - 0.2, -1.95 + 3.7 * u, 0.22 * Math.sin(u * 3)];
  m.move(at(0.16 * Math.sin(w), 0.14 * Math.sin(2 * w), 0, -28 + 7 * Math.sin(w + 0.8)), () => {
    // Every barb is a thin blade that leaves the quill at a slant. A few gaps show where barbs have come apart.
    m.part('barbs', () => { const sets = blues.map(() => []), wide = (u) => 0.62 * Math.sin(Math.PI * u ** 0.75) ** 0.6; const n = 74;
      for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const u = 0.2 + 0.79 * (i / (n - 1)), v = (u - 0.2) / 0.79, L = wide(0.05 + 0.95 * v) * (s < 0 ? 0.78 : 1) * (1 + 0.05 * (rnd() - 0.5)); if (L < 0.02) continue; const p = spine(u), slant = 0.75 + 0.9 * v, gap = (s > 0 && Math.abs(v - 0.42) < 0.018) || (s < 0 && Math.abs(v - 0.65) < 0.018) || (s > 0 && Math.abs(v - 0.7) < 0.012); if (gap) continue;
        const at1 = (k, o) => m.point([p[0] + s * L * k, p[1] + L * slant * k ** 1.35 + o, p[2] + 0.14 * Math.sin(k * 2) - 0.05 * k * k]), b = 0.034, tone = Math.floor((i % 6) / 5) + (s < 0 ? 1 : 0); const f = [at1(0, -b), at1(0.35, -b), at1(0.7, -b * 0.8), at1(1, 0.01), at1(0.7, b), at1(0.35, b), at1(0, b)]; sets[tone % 3].push({ kind: 'cap', holes: [], n: m.dir(unit([s * 0.04 - 0.1, -0.1 + 0.25 * (i % 2), 1])), p: s > 0 ? f : f.reverse() }); }
      sets.forEach((faces, k) => faces.length && m.keep({ faces, mat: blues[k], tag: 'barb' })); });
    m.part('quill', () => tube(m, Array.from({ length: 26 }, (_, i) => spine(0.0 + (i / 25) * 0.98)).map(([x, y, z]) => [x, y, z + 0.03]), (u) => 0.05 * (1 - u) + 0.008, quill, { n: 12, over: 'barb' }));
  });
  return m;
}
export const motion = { seconds: 4, frames: 20, build };
export { views } from './views.mjs';
