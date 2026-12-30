/** A decorated fir tree in a pot, with lights that twinkle. Metres. */
import { paint } from '../../kit/materials.mjs';
import { mesh, turned } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';
import { Laid, starOf } from '../../kit/laid.mjs';

export const view = { from: [-1.6, 3.6, 11], to: [0, 1.72, 0], fov: 22, size: 900 };

export function build(t) {
  const m = new Laid(), rnd = dice(11), G = ['#1d6b38', '#247d42', '#17592e'].map(c => paint(c, 0.12)), ball = ['#c3202e', '#e3aa2f', '#2a6fd0', '#c3202e', '#d8dde6'].map(c => ({ color: c, gloss: 0.9, metal: 0.2 }));
  m.part('pot', () => { turned(m, [[0.3, 0], [0.36, 0.02], [0.44, 0.4], [0.48, 0.42], [0.48, 0.52], [0.42, 0.52]], { n: 48, mat: paint('#a3231c', 0.4) }); });
  m.part('trunk', () => m.lathe({ line: [[0.1, 0.45], [0.09, 0.85]], n: 24, mat: paint('#6b4527', 0.08) }));
  const RR = (h) => 1.18 * (1 - h) ** 0.95, Y = (h) => 0.72 + 2.4 * h;
  m.part('needles', () => { m.lathe({ line: [[0.95, 0.76], [0.001, 3.2]], n: 40, mat: paint('#0f4122', 0.03) });
    for (let k = 0; k < 10; k++) { const h = k / 10.4, y = Y(h), R = RR(h), n = Math.max(7, Math.round(18 * (1 - h * 0.7))), list = Array.from({ length: n }, (_, i) => ((i + (k % 2) * 0.5 + rnd() * 0.3) / n) * 6.2832).filter(a => Math.sin(a) > -0.5).sort((a, b) => Math.sin(a) - Math.sin(b));
      for (const a of list) { const l = R * (0.92 + 0.16 * rnd()), c = Math.cos(a), s = Math.sin(a), w = 0.14 + 0.1 * R; mesh(m, Array.from({ length: 6 }, (_, i) => { const u = i / 5, q = w * (1 - u) ** 0.6 * (0.7 + 0.6 * u); return [-1, 0, 1].map(v => [c * l * u - s * v * q, y + 0.34 * (1 - u) - 0.1 * u * u - 0.09 * v * v, s * l * u + c * v * q]); }), { mat: G[Math.floor(rnd() * 3)], ring: false, noShadow: true }); } } });
  const on = (h, a, o = 1.02) => [RR(h) * o * Math.cos(a), Y(h) + 0.02, RR(h) * o * Math.sin(a)];
  m.part('garland', () => { for (const h of [0.12, 0.36, 0.6]) m.hose({ pts: Array.from({ length: 25 }, (_, i) => { const u = i / 24, a = Math.PI * (0.1 + 0.8 * u), p = on(h + 0.1 * u, a, 1.04); return [p[0], p[1] + 0.03 * Math.cos(u * 25), p[2]]; }), r: 0.035, mat: { color: '#e8bd45', metal: 0.5, gloss: 0.7 } }); });
  m.part('ornaments', () => { [[0.02, 0.62], [0.03, 1.2], [0.02, 1.85], [0.04, 2.5], [0.24, 0.75], [0.25, 1.45], [0.26, 2.2], [0.46, 0.9], [0.49, 1.75], [0.7, 1.15], [0.72, 2.1]].forEach(([h, a], i) => m.ball({ at: on(h, a, 1.08), r: 0.105, mat: ball[i % 5] })); });
  m.part('lights', () => { [[0.1, 0.35], [0.13, 0.95], [0.1, 1.55], [0.13, 2.15], [0.1, 2.8], [0.33, 0.5], [0.35, 1.12], [0.36, 1.85], [0.33, 2.6], [0.56, 1.3], [0.58, 2.35], [0.57, 0.6], [0.8, 1.6]].forEach(([h, a], i) => m.ball({ at: on(h, a, 1.1), r: 0.048, mat: { color: ['#ffe27a', '#ff6a5a', '#7ad8ff'][i % 3], glow: 2, gloss: 0 }, noShadow: true, ...(t === undefined ? {} : { blink: i % 2 }) })); });
  m.part('star', () => m.ext({ pts: starOf(0, 3.28, 0.3), from: -0.04, to: 0.05, bevel: 0.03, mat: { color: '#ffd24a', glow: 0.6, gloss: 0.6 } }));
  return m;
}
export const motion = { seconds: 1.8, frames: 4, build };
