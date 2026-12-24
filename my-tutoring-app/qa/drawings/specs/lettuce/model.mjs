/** A head of leaf lettuce. */
import { rad } from '../../kit/solids.mjs';
import { linear, mix } from '../../kit/shapes.mjs';
import { blade } from '../../kit/everyday.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-1.4, 3.6, 9], to: [0, 0.9, 0], fov: 24, size: 900 };

export function build() {
  const m = new Laid(), base = linear('#d7e39a'), mid = linear('#7ab83a'), tip = linear('#3f8a26'), skin = { color: '#6fae35', gloss: 0.25, skin: ([x, y, z]) => { const d = Math.hypot(x, z) * 0.75 + y * 0.42; return d < 0.9 ? mix(base, mid, d / 0.9) : mix(mid, tip, (d - 0.9) / 0.9); } }, all = [];
  for (const [n, o, R, H, w, c] of [[8, 0, 1.75, 0.95, 0.85, 1.7], [8, 22, 1.5, 1.55, 0.85, 2.1], [7, 5, 1.25, 1.95, 0.8, 2.5], [6, 30, 0.95, 2.1, 0.7, 2.75]]) for (let i = 0; i < n; i++) all.push([o + (i * 360) / n, R, H, w, c]);
  all.sort((p, q) => Math.sin(rad(p[0])) * p[1] - Math.sin(rad(q[0])) * q[1]);
  m.part('leaves', () => { for (const [d, R, H, w, c] of all) { const s = { out: t => R * Math.sin(t * c), rise: t => 0.1 + H * t ** 1.25 }; blade(m, [0, 0, 0], d, { ...s, wide: t => w * Math.min(1, 0.22 + 1.1 * t) * (t > 0.8 ? Math.sqrt(1 - ((t - 0.8) / 0.215) ** 2) : 1), cup: 0.35, ruffle: 0.085, mat: skin, n: 14, k: 9 }); } });
  return m;
}
