/** An open book. */
import { circle, rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-0.8, 5.2, 7.4], to: [0, 0.3, 0], fov: 23, size: 950 };

export function build() {
  const m = new Laid(), H = 1.35, pg = paint('#e9e5d8', 0.08), ink = paint('#7c8494', 0.05), curve = (u) => 0.12 + 0.34 * Math.sin(Math.min(1, u * 1.35 + 0.02) * Math.PI * 0.5) * (1 - 0.72 * u ** 1.6) - 0.02 * u;
  m.part('cover', () => { m.ext({ pts: round(rect(-2.12, -H - 0.1, 2.12, H + 0.1), 0.08), axis: 'y', from: 0, to: 0.07, bevel: 0.02, mat: paint('#1f5fa8', 0.4) }); });
  m.part('pages', () => { for (const s of [-1, 1]) { const edge = Array.from({ length: 15 }, (_, i) => [s * (i / 14) * 2.0, curve(i / 14)]); m.ext({ pts: [[0, 0.07], ...edge, [s * 2.0, 0.07]], from: -H, to: H, mat: paint('#c9c2ae', 0.05), crease: 50 }); mesh(m, edge.map(([x, y]) => [-H, H].map(z => [x, y + 0.006, z])), { mat: pg, ring: false, noShadow: true });
      const L = (u0, u1, z, r = 0.022, mat = ink) => m.hose({ pts: Array.from({ length: 9 }, (_, i) => { const u = u0 + ((u1 - u0) * i) / 8; return [s * u * 2.0, curve(u) + 0.016, z]; }), r, mat, noShadow: true });
      if (s > 0) for (let i = 0; i < 9; i++) L(0.14, i === 8 ? 0.55 : 0.9, -1.05 + i * 0.26); else { for (let i = 0; i < 4; i++) L(0.12, i === 3 ? 0.6 : 0.9, 0.28 + i * 0.26); const pic = (u, z) => [s * u * 2.0, curve(u) + 0.014, z]; mesh(m, Array.from({ length: 9 }, (_, i) => [-1.12, 0.02].map(z => pic(0.16 + (i / 8) * 0.7, z))), { mat: paint('#6bb4dc', 0.1), ring: false, noShadow: true }); mesh(m, Array.from({ length: 13 }, (_, i) => { const u = 0.16 + (i / 12) * 0.7; return [-0.45 - 0.16 * Math.sin(i * 0.8), 0.02].map(z => { const p = pic(u, z); p[1] += 0.004; return p; }); }), { mat: paint('#4a9a44', 0.1), ring: false, noShadow: true }); mesh(m, Array.from({ length: 5 }, (_, i) => circle(0.15 * (1 - i / 4) + 0.001, 20).map(([x, z]) => { const p = pic(0.68 + x * 0.5, -0.82 + z); p[1] += 0.008; return p; })), { mat: { color: '#f2c43a', glow: 0.2, gloss: 0 }, both: true, noShadow: true }); } } });
  return m;
}
