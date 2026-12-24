/** A whole pizza with nothing on it but sauce and cheese. */
import { circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, turned, linear, mix } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-0.6, 7.4, 5.2], to: [0, 0.1, 0], fov: 22, size: 1000 };

export function build() {
  const m = new Laid(), a = linear('#eebf52'), b = linear('#d98a2a'), rnd = dice(41), spots = Array.from({ length: 26 }, (_, i) => [1.45 * Math.sqrt(rnd()) , rnd() * 6.28, 0.05 + 0.06 * rnd()]).map(([r, t, s]) => [r * Math.cos(t), r * Math.sin(t), s]);
  m.part('crust', () => turned(m, smooth([[0.001, 0], [1.75, 0], [1.98, 0.1], [2.0, 0.24], [1.88, 0.34], [1.72, 0.28], [1.66, 0.18]], 34), { n: 96, k: (q) => 1 + 0.008 * Math.sin(7 * q) + 0.006 * Math.sin(13 * q), mat: { color: '#c98436', gloss: 0.2, skin: ([x, y, z]) => mix(linear('#d79a48'), linear('#9c571c'), 0.3 + 0.35 * Math.sin(Math.atan2(z, x) * 11) * Math.sin(Math.atan2(z, x) * 5)) } }));
  m.part('sauce', () => turned(m, [[1.74, 0.2], [1.6, 0.21], [0.001, 0.21]], { n: 80, k: (q) => 1 + 0.012 * Math.sin(9 * q), mat: paint('#b8301a', 0.5) }));
  m.part('cheese', () => { turned(m, Array.from({ length: 16 }, (_, i) => { const r = 1.62 * (1 - i / 15); return [Math.max(0.001, r), 0.22 + (i ? 0.03 : 0)]; }), { n: 90, k: (q) => 1 + 0.018 * Math.sin(8 * q) + 0.014 * Math.sin(13 * q + 1), mat: { color: '#eebf52', gloss: 0.35, skin: ([x, y, z]) => mix(a, b, 0.2 + 0.25 * Math.sin(x * 6 + z * 3) * Math.sin(z * 7)) } }); for (const [x, z, s] of spots) m.keep({ faces: [{ kind: 'cap', holes: [], n: [0, 1, 0], p: circle(s, 18).map(([u, v]) => { const q = 1 + 0.15 * Math.sin(3 * Math.atan2(v, u) + x * 9); return [x + u * q, 0.255, z + v * q]; }).reverse() }], mat: paint('#d98f3a', 0.2), noShadow: true }); });
  return m;
}
