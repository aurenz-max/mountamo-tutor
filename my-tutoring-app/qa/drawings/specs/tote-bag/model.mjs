/** A cloth shopping bag with two long handles and a leaf printed on it. Decimetres. */
import { paint } from '../../kit/materials.mjs';
import { mesh, smooth, tube } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-1.8, 2.2, 9], to: [0, 0.35, 0], fov: 25, size: 900 };
const cloth = paint('#d9c49a', 0.04), inside = paint('#8a7550', 0.03), band = paint('#c4ab7a', 0.05), leaf = paint('#2f8a3f', 0.08), vein = paint('#d9c49a', 0.04);

export function build() {
  const m = new Laid(), W = (v) => 1.42 - 0.1 * v, top = 1.0, low = -1.65, front = (u, v) => [u * W(v), low + (top - low) * v, 0.2 + 0.32 * Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 3)) * (0.75 + 0.25 * Math.sin(Math.PI * Math.min(1, v * 1.15))) + 0.02 * Math.sin(u * 9 + v * 5)];
  const strap = (z, o) => m.part('handles', () => tube(m, smooth([[-0.62, 0.7, z], [-0.6, 1.25, z * 1.02], [-0.38, 1.95, z * 0.7], [0, 2.18, z * 0.55], [0.38, 1.95, z * 0.7], [0.6, 1.25, z * 1.02], [0.62, 0.7, z]], 36), 0.1, band, { n: 14, flat: 0.32, ...o }));
  strap(-0.35);
  m.part('inside', () => mesh(m, [0.8, 1].map(v => Array.from({ length: 41 }, (_, j) => { const u = j / 20 - 1, p = front(u, v); return [p[0], p[1], -p[2] + 0.25]; })), { mat: inside, ring: false }));
  m.part('bag', () => { mesh(m, Array.from({ length: 21 }, (_, i) => Array.from({ length: 41 }, (_, j) => front(j / 20 - 1, i / 20))), { mat: cloth, ring: false }); mesh(m, [0.93, 1].map(v => Array.from({ length: 41 }, (_, j) => { const p = front(j / 20 - 1, v); return [p[0], p[1], p[2] + 0.015]; })), { mat: band, ring: false }); });
  m.part('leaf', () => { const on = (x, y) => { const v = (y - low) / (top - low); const p = front(x / W(v), v); return [p[0], p[1], p[2] + 0.025]; }, c = Math.cos(0.75), s = Math.sin(0.75), P = (u, w) => { const a = u * 1.45 - 0.72, x = a * s + w * c, y = a * c - w * s; return on(x, y - 0.42); }; mesh(m, Array.from({ length: 17 }, (_, i) => { const u = i / 16, w = 0.48 * Math.sin(Math.PI * Math.min(0.995, u + 0.004)) ** 0.75; return Array.from({ length: 9 }, (_, j) => P(u, w * (j / 4 - 1))); }), { mat: leaf, ring: false, noShadow: true }); const line = (l, r) => m.hose({ pts: l.map(([u, w]) => { const p = P(u, w); return [p[0], p[1], p[2] + 0.015]; }), r, mat: vein, noShadow: true }); line([[-0.16, 0], [0.4, 0], [0.92, 0]], 0.022); for (const u of [0.22, 0.42, 0.62]) for (const q of [-1, 1]) line([[u, 0], [u + 0.13, q * 0.27]], 0.014); });
  strap(0.55);
  return m;
}
