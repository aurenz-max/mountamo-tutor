/** A gold crown with jewels and balls on its points. Decimetres. */
import { paint } from '../../kit/materials.mjs';
import { mesh, oval, tube } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-1.2, 3.2, 8.4], to: [0, 0.72, 0], fov: 24, size: 900 };
const gold = { color: '#e3aa2f', metal: 0.7, gloss: 0.8 }, inner = { color: '#8a5f14', metal: 0.4, gloss: 0.35 }, red = { color: '#c41424', gloss: 0.95 }, blue = { color: '#1a5fc4', gloss: 0.95 }, velvet = paint('#7d1024', 0.03);

export function build() {
  const m = new Laid(), N = 160, K = 8, rise = (a) => { const s = ((((a - Math.PI / 2) / 6.2832) * K) % 1 + 1) % 1, d = Math.abs(s - 0.5) * 2; return 0.62 + 0.78 * d ** 1.5; };
  const at2 = (a, v) => { const y = rise(a) * v, r = 1.12 + 0.2 * y; return [r * Math.cos(a), y, r * Math.sin(a)]; }, half = (from, mat) => mesh(m, Array.from({ length: 9 }, (_, i) => Array.from({ length: N / 2 + 1 }, (_, j) => at2(from + (j / (N / 2)) * Math.PI, i / 8))), { mat, ring: false }), K2 = Array.from({ length: K }, (_, i) => Math.PI / 2 + (i / K) * 6.2832);
  const balls = (front) => { for (const a of K2) if ((Math.sin(a) > 0.01) === front) { const p = at2(a, 1); m.ball({ at: [p[0], p[1] + 0.08, p[2]], r: 0.115, mat: gold }); } }, edge = (from) => tube(m, Array.from({ length: N / 2 + 1 }, (_, j) => at2(from + (j / (N / 2)) * Math.PI, 1)), 0.032, gold, { n: 8, up: [0, 1, 0] });
  m.part('crown', () => { half(Math.PI, inner); edge(Math.PI); balls(false); });
  m.part('velvet', () => oval(m, [0, 0.35, 0], [1.08, 0.42, 1.08], velvet, { n: 48, rows: 20 }));
  m.part('crown', () => { half(0, gold); edge(0); balls(true); for (const y of [0.05, 0.42]) tube(m, Array.from({ length: 49 }, (_, j) => { const a = (j / 48) * Math.PI, r = 1.13 + 0.2 * y; return [r * Math.cos(a), y, r * Math.sin(a)]; }), 0.05, gold, { n: 10, up: [0, 1, 0] }); });
  m.part('jewels', () => { for (let i = 0; i < 9; i++) { const a = Math.PI / 2 + ((i - 4) / 16) * 6.2832; if (Math.sin(a) < 0.15) continue; const r = 1.2; oval(m, [r * Math.cos(a), 0.235, r * Math.sin(a)], i % 2 ? [0.085, 0.085, 0.085] : [0.13, 0.105, 0.13], i % 2 ? blue : red, { n: 24, rows: 12 }); } for (const a of K2) if (Math.sin(a) > 0.3) { const p = at2(a, 0.66); oval(m, [p[0] * 1.02, p[1], p[2] * 1.02], [0.085, 0.13, 0.07], blue, { n: 24, rows: 12 }); } });
  return m;
}
