/** A painted wooden doll. */
import { circle, rad } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, decal } from '../../kit/shapes.mjs';
import { Laid, facing, arc, ellipse } from '../../kit/laid.mjs';

export const view = facing(1.7, { up: 0.8, side: 0.6 });

export function build() {
  const m = new Laid(), line = smooth([[0.75, 0], [0.98, 0.12], [1.16, 0.7], [1.1, 1.35], [0.84, 1.9], [0.78, 2.2], [0.84, 2.6], [0.68, 3.05], [0.35, 3.32], [0.001, 3.4]], 60), R = (y) => { const k = line.findIndex(q => q[1] >= y), a = line[Math.max(0, k - 1)], b = line[Math.max(k, 1)]; return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1] || 1); }, on = (l) => (u, v) => { const r = R(v) + l; return [r * Math.sin(u / 0.9), v, r * Math.cos(u / 0.9)]; };
  m.part('body', () => { m.lathe({ line: line.filter(q => q[1] < 1.97), n: 64, mat: paint('#c22230', 0.65) }); m.lathe({ line: line.filter(q => q[1] > 1.86), n: 64, mat: paint('#e0a01c', 0.65) }); });
  const D = (pts, mid, mat, l) => decal(m, pts, mid, on(l), mat, { noShadow: true });
  m.part('face', () => { D(ellipse(0, 2.55, 0.56, 0.52, 40), [0, 2.55], paint('#e6b48e', 0.4), 0.01); D([...arc(0, 2.6, 0.5, 15, 165, 20, 0.45), ...smooth([[-0.45, 2.7], [-0.2, 2.92], [0, 2.98], [0.2, 2.92], [0.45, 2.7]], 14)], [0, 3.0], paint('#5e3216', 0.4), 0.016); for (const s of [-1, 1]) { D(circle(0.055, 16, s * 0.2, 2.6), [s * 0.2, 2.6], paint('#1c1410', 0.6), 0.02); D(circle(0.09, 18, s * 0.33, 2.42), [s * 0.33, 2.42], paint('#dc7a72', 0.3), 0.018); m.hose({ pts: arc(s * 0.2, 2.66, 0.09, 30, 150, 6).map(p => on(0.02)(...p)), r: 0.013, mat: paint('#3a2010', 0.2), noShadow: true }); } m.hose({ pts: arc(0, 2.44, 0.12, 210, 330, 8).map(p => on(0.02)(...p)), r: 0.022, mat: paint('#c0303a', 0.4), noShadow: true }); });
  m.part('flower', () => { D(ellipse(0, 1.0, 0.72, 0.72, 40), [0, 1.0], paint('#f0e2c4', 0.4), 0.008); for (const d of [215, 325, 270]) { const a = rad(d); D(ellipse(0, 0, 0.2, 0.1, 20).map(([x, y]) => [0.46 * Math.cos(a) + x * Math.cos(a) - y * Math.sin(a), 0.98 + 0.46 * Math.sin(a) + x * Math.sin(a) + y * Math.cos(a)]), [0.46 * Math.cos(a), 0.98 + 0.46 * Math.sin(a)], paint('#2f8a48', 0.4), 0.014); } for (let i = 0; i < 6; i++) { const a = rad(i * 60 + 30), c = [0.25 * Math.cos(a), 1.08 + 0.25 * Math.sin(a)]; D(circle(0.155, 20, ...c), c, paint('#2a62c0', 0.4), 0.018); } D(circle(0.14, 20, 0, 1.08), [0, 1.08], paint('#f0b82a', 0.4), 0.022); });
  m.part('knot', () => { for (const s of [-1, 1]) D(ellipse(s * 0.15, 1.92, 0.16, 0.09, 20), [s * 0.15, 1.92], paint('#c0800e', 0.5), 0.03); D(circle(0.08, 16, 0, 1.92), [0, 1.92], paint('#e8b02a', 0.5), 0.04); });
  return m;
}
