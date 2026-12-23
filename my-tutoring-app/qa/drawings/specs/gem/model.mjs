/** A red gem with flat sides. Centimetres. */
import { Model, add, at, cross, dot, sub, unit } from '../../kit/solids.mjs';

export const view = { from: [-0.7, 3.4, 8], to: [0, 0.9, 0], fov: 21, size: 850 };
const tone = ['#6f0418', '#a00a26', '#c81436', '#e23a58', '#f0708a', '#8a0620'];

export function build() {
  const m = new Model(), N = 8, P = (r, y, i, o = 0) => { const a = ((i + o) / N) * 2 * Math.PI + 0.2; return [r * Math.cos(a), y, r * Math.sin(a)]; };
  const T = (i) => P(0.72, 1.72, i), S = (i) => P(1.0, 1.52, i, 0.5), G = (i) => P(1.3, 1.22, i), H = (i) => P(1.3, 1.14, i), L = (i) => P(0.72, 0.6, i, 0.5), K = [0, 0.02, 0];
  // Every flat side gets its own shade, as light does inside a cut stone.
  const face = (p, k, tag, over) => { const c = p.reduce((q, v) => add(q, v, 1 / p.length), [0, 0, 0]); let n = unit(cross(sub(p[1], p[0]), sub(p[2], p[0]))); const out = [c[0], (c[1] - 1.1) * 2, c[2]]; if (dot(n, out) < 0) { n = n.map(v => -v); p = [...p].reverse(); } m.keep({ faces: [{ kind: 'cap', holes: [], n: m.dir(n), p: p.map(v => m.point(v)) }], mat: { color: tone[k % 6], gloss: 0.9, glow: 0.22 }, tag, over }); };
  m.move(at(0.0, 0.42, 0, -12), () => {
    m.part('under', () => { for (let i = 0; i < N; i++) { face([H(i), H(i + 1), L(i)], (i * 5 + 1) % 6, 'low'); face([L(i), K, L(i - 1), H(i)], (i * 7 + 3) % 6, 'low'); } });
    m.part('edge', () => { for (let i = 0; i < N; i++) face([G(i), G(i + 1), H(i + 1), H(i)], 4, 'edge', 'low'); });
    m.part('crown', () => { const o = ['low', 'edge']; for (let i = 0; i < N; i++) { face([T(i), S(i), G(i), S(i - 1)], (i * 5 + 2) % 6, 'top', o); face([T(i), T(i + 1), S(i)], (i * 3 + 4) % 6, 'top', o); face([S(i), G(i + 1), G(i)], (i * 7 + 1) % 6, 'top', o); } face(Array.from({ length: N }, (_, i) => T(i)), 3, 'table', [...o, 'top']); const t = Array.from({ length: N }, (_, i) => T(i)); m.keep({ faces: [{ kind: 'cap', holes: [], n: m.dir([0, 1, 0]), p: [add(t[3], sub(t[5], t[3]), 0.1), add(t[3], sub(t[6], t[3]), 0.4), add(t[4], sub(t[6], t[4]), 0.45), t[4]].map(v => m.point(add(v, [0, 0.002, 0]))).reverse() }], mat: { color: '#ffd5de', glow: 0.8, gloss: 0 }, over: [...o, 'top', 'table'], noShadow: true }); });
  });
  m.part('sparkle', () => { for (const [x, y, z, r] of [[-1.15, 2.05, 0.6, 0.24], [1.35, 1.95, 0.4, 0.15]]) m.keep({ faces: [{ kind: 'cap', holes: [], n: [0, 0, 1], p: Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 2 * Math.PI, q = i % 2 ? r * 0.2 : r; return [x + q * Math.cos(a), y + q * Math.sin(a), z]; }) }], mat: { color: '#ffffff', glow: 1, gloss: 0 }, over: ['low', 'edge', 'top', 'table'], noShadow: true }); });
  return m;
}
