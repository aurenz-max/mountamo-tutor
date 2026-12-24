/** A volcano that is erupting. Kilometres. */
import { circle, rad } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, mesh, tube, oval, linear, mix } from '../../kit/shapes.mjs';
import { puffs } from '../../kit/everyday.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-1.6, 3.4, 10], to: [0, 1.6, 0], fov: 24, size: 950 };

export function build() {
  const m = new Laid(), lava = { color: '#f0541a', glow: 0.9, gloss: 0.2 }, hot = { color: '#ffb32a', glow: 1, gloss: 0 }, H = 2.35, R = (y) => 0.5 + 1.75 * (1 - y / H) ** 1.35, wob = (a, y) => 1 + (0.05 * Math.sin(5 * a + 1) + 0.04 * Math.sin(9 * a + y * 3) + 0.02 * Math.sin(17 * a)) * Math.min(1, (H - y) * 1.5 + 0.2);
  const rock = linear('#6a5a56'), dark = linear('#3f3436'), green = linear('#3f7a34');
  m.part('smoke', () => puffs(m, paint('#8a8f9c', 0.04), [[-0.55, 3.5, -0.5, 0.42], [0.6, 3.6, -0.5, 0.46], [-0.95, 4.0, -0.5, 0.5], [0.95, 4.1, -0.5, 0.48], [0.0, 4.15, -0.5, 0.62], [0.0, 3.35, -0.45, 0.4]]));
  m.part('fire', () => { for (const [x, h, w] of [[-0.55, 3.3, 0.1], [0.6, 3.25, 0.1], [-0.25, 3.75, 0.13], [0.28, 3.65, 0.13], [0, 3.95, 0.17]]) tube(m, smooth([[x * 0.35, H - 0.1, 0], [x * 0.7, (H + h) / 2 + 0.2, 0], [x * 1.25, h, 0.1]], 12), (t) => w * (1 - 0.7 * t), lava, { n: 14, noShadow: true }); for (const [x, y] of [[-0.85, 3.05], [0.95, 2.95], [-0.5, 3.65], [0.62, 3.6], [0.1, 4.25]]) oval(m, [x, y, 0.1], [0.075, 0.075, 0.075], hot, { n: 14, rows: 8 }); });
  m.part('crater', () => m.keep({ faces: [{ kind: 'cap', holes: [], n: [0, 1, 0], p: circle(0.5, 40).map(([x, z]) => [x, H - 0.03, z]).reverse() }], mat: lava, noShadow: true }));
  m.part('mountain', () => mesh(m, Array.from({ length: 30 }, (_, i) => { const y = (i / 29) * H; return Array.from({ length: 90 }, (_, j) => { const a = (j / 90) * 2 * Math.PI, r = R(y) * wob(a, y); return [r * Math.cos(a), y, r * 0.85 * Math.sin(a)]; }); }), { mat: { color: '#5a4c4a', gloss: 0.05, skin: ([x, y, z]) => { const a = Math.atan2(z, x), low = 0.3 + 0.12 * Math.sin(6 * a) + 0.06 * Math.sin(13 * a); return y < low ? green : mix(rock, dark, 0.45 + 0.45 * Math.sin(a * 13 + 2 * Math.sin(y * 5))); } } }));
  m.part('lava', () => { for (const [a0, end, w] of [[118, 0.7, 0.15], [84, 0.25, 0.2], [52, 0.95, 0.14]]) { const pts = Array.from({ length: 26 }, (_, i) => { const y = H + 0.02 - (H - end) * (i / 25), a = rad(a0 + 7 * Math.sin(y * 4 + a0)), r = R(Math.min(H, y)) * wob(a, y) + 0.02; return [r * Math.cos(a), y, r * 0.85 * Math.sin(a)]; }); tube(m, pts, (t) => w * (0.75 + 0.35 * t) * Math.sqrt(1 - Math.max(0, (t - 0.88) / 0.125) ** 2), lava, { n: 16 }); tube(m, pts.slice(0, 20).map(([x, y, z]) => [x * 1.02, y, z * 1.02 + w * 0.7]), (t) => w * 0.4 * (1 - t * 0.8), hot, { n: 10, noShadow: true }); } });
  return m;
}
