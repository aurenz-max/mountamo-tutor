/** An overhand knot in a thick rope. */
import { at, sub, dot, cross, unit, mean } from '../../kit/solids.mjs';
import { smooth, tube, linear, mix } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.6, side: 0.5 }), ground = false;

export function build() {
  const m = new Laid(), tan = linear('#d3a45e'), dk = linear('#7d5322');
  // The middle of a trefoil, opened at the bottom: the line goes over, under, over, as in the real knot.
  const mid = Array.from({ length: 200 }, (_, i) => { const t = Math.PI + 0.42 + (i / 199) * (2 * Math.PI - 0.84); return [0.62 * (Math.sin(t) + 2 * Math.sin(2 * t)), 0.62 * (Math.cos(t) - 2 * Math.cos(2 * t)), -0.42 * Math.sin(3 * t)]; }), end = (s) => smooth([[s * 2.7, -1.75, 0], [s * 2.0, -1.72, 0], [s * 1.25, -1.62, 0], mid[s > 0 ? 0 : 199]], 30);
  const path = [...end(1).slice(0, -1), ...mid, ...end(-1).reverse().slice(1)], K = path.length - 1;
  const skin = { color: '#d3a45e', gloss: 0.15, skin: (p) => { let b = 0, d = 1e9; for (let i = 0; i <= K; i += 2) { const q = path[i], e = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; if (e < d) { d = e; b = i; } } const q = path[b], n = path[Math.min(K, b + 2)], o = path[Math.max(0, b - 2)], t = unit(sub(n, o)), v = sub(p, q), side = cross(t, [0, 0, 1]), a = Math.atan2(v[2], dot(v, unit(side))), w = Math.sin((a * 1.5 + b * 0.36)); return mix(dk, tan, Math.min(1, 0.15 + Math.abs(w) * 1.5)); } };
  const cuts = [0, ...[1, 2, 3, 4, 5].map(k => 30 + Math.round(((k * Math.PI / 3 - 0.42) / (2 * Math.PI - 0.84)) * 199)), K], runs = cuts.slice(1).map((e, i) => path.slice(Math.max(0, cuts[i] - 1), Math.min(K + 1, e + 2))).sort((a, b) => mean(a.slice(a.length * 0.3 | 0, a.length * 0.7 | 0))[2] - mean(b.slice(b.length * 0.3 | 0, b.length * 0.7 | 0))[2]);
  m.part('rope', () => { for (const r of runs) tube(m, r, 0.3, skin, { n: 26, ends: r[0] === path[0] || r.at(-1) === path[K] }); });
  return m;
}
