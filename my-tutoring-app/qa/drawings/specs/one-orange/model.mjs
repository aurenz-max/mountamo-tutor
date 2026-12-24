/** One orange. Decimetres times two and a half. */
import { paint } from '../../kit/materials.mjs';
import { mesh, tube } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(1.1, { up: 2.4, side: 1.4 });

export function build() {
  const m = new Laid(), R = 1.15;
  m.part('orange', () => mesh(m, Array.from({ length: 49 }, (_, i) => { const v = (i / 48) * Math.PI, dip = 0.13 * Math.exp(-((v / 0.24) ** 2)); return Array.from({ length: 84 }, (_, j) => { const a = (j / 84) * 2 * Math.PI, r = R - dip; return [r * Math.sin(v) * Math.cos(a), 1.06 + r * 0.94 * Math.cos(v), r * Math.sin(v) * Math.sin(a)]; }); }), { mat: { color: '#dc6c0a', gloss: 0.42 } }));
  m.part('stalk', () => tube(m, [[0, 1.98, 0], [0.02, 2.12, 0], [0.06, 2.26, 0]], 0.05, paint('#6b4a22', 0.2), { n: 12 }));
  m.part('leaf', () => { const L = Array.from({ length: 21 }, (_, i) => { const t = i / 20, w = 0.27 * Math.sin(Math.PI * Math.min(0.995, t + 0.01)) ** 0.8; return Array.from({ length: 9 }, (_, j) => { const v = j / 4 - 1; return [0.05 + 1.0 * t, 2.16 + 0.34 * Math.sin(t * 2.4) - 0.75 * v * w, 0.7 * v * w + 0.15 * t]; }); }); mesh(m, L, { mat: paint('#3c8a2a', 0.45), ring: false }); m.hose({ pts: L.map(r => [r[4][0], r[4][1] + 0.012, r[4][2]]), r: 0.014, mat: paint('#8cc261', 0.2), noShadow: true }); });
  return m;
}
