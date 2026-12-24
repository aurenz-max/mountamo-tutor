/** A fir tree. Metres. */
import { at } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-2.4, 5, 15], to: [0, 2.8, 0], fov: 24, size: 1000 };

export function build() {
  const m = new Laid(), rnd = dice(7), G = ['#1d6b38', '#247d42', '#17592e', '#2f8f4d'].map(c => paint(c, 0.12));
  m.part('trunk', () => m.lathe({ line: [[0.32, 0], [0.24, 0.2], [0.2, 1.1]], n: 30, mat: paint('#6b4527', 0.08) }));
  m.part('needles', () => { m.lathe({ line: [[1.35, 1.0], [0.001, 5.4]], n: 40, mat: paint('#0f4122', 0.03) });
    // Branches in rings, from the bottom up; each hangs a little and is brighter at its tip.
    for (let k = 0; k < 13; k++) { const y = 0.95 + k * 0.345, R = 1.75 * (1 - k / 13.6) ** 0.92, n = Math.max(7, Math.round(19 * (1 - k / 16))), list = Array.from({ length: n }, (_, i) => ((i + (k % 2) * 0.5 + rnd() * 0.3) / n) * 2 * Math.PI).filter(a => Math.sin(a) > -0.55).sort((a, b) => Math.sin(a) - Math.sin(b));
      for (const a of list) { const l = R * (0.9 + 0.2 * rnd()), c = Math.cos(a), s = Math.sin(a), w = 0.2 + 0.1 * R; mesh(m, Array.from({ length: 8 }, (_, i) => { const t = i / 7, q = w * (1 - t) ** 0.6 * (0.7 + 0.6 * t); return [-1, -0.5, 0, 0.5, 1].map(v => [c * l * t - s * v * q, y + 0.42 * (1 - t) - 0.16 * t * t - 0.14 * v * v, s * l * t + c * v * q]); }), { mat: G[Math.floor(rnd() * 4)], ring: false, noShadow: true }); } } });
  return m;
}
