/** A seedling in a mound of soil. Centimetres. */
import { Model, at, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mesh, mix, smooth, tube, turned } from '../../kit/shapes.mjs';
import { dice, lump } from '../../kit/parts.mjs';

export const view = { from: [-1.3, 3.2, 8.5], to: [0, 0.92, 0], fov: 22, size: 900 };
const soil = linear('#4a2e18'), dry = linear('#6b472a'), leafA = { color: '#4c9a22', gloss: 0.4 }, stem = { color: '#6aa936', gloss: 0.35 };

export function build(t = 0) {
  const m = new Model(), rnd = dice(13), sway = 3 * Math.sin(2 * Math.PI * t), S = [0.06, 1.5, 0];
  m.part('soil', () => { turned(m, smooth([[1.25, 0], [1.12, 0.09], [0.8, 0.27], [0.4, 0.4], [0.001, 0.43]], 20), { n: 60, k: (a, y) => 1 + 0.05 * Math.sin(5 * a) + 0.03 * Math.sin(13 * a + y * 20), mat: { color: '#4a2e18', gloss: 0.02, skin: ([x, y, z]) => mix(soil, dry, 0.5 + 0.5 * Math.sin(x * 17 + z * 5) * Math.sin(z * 21 - x * 3)) }, tag: 'soil' });
    for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, r = 0.25 + 1.0 * rnd(), h = 0.43 * Math.max(0, 1 - (r / 1.25) ** 1.8); if (Math.sin(a) < -0.3) continue; lump(m, [r * Math.cos(a), h + 0.02, r * Math.sin(a)], 0.05 + 0.05 * rnd(), i, [paint('#5a3a20', 0.02), paint('#3d2512', 0.02), paint('#7a5637', 0.02)], i * 40, { over: 'soil', tag: 'crumb', noShadow: true }); } });
  m.move(at(0, 0.38, 0, sway).multiply(at(0, -0.38, 0)), () => {
    m.part('stem', () => tube(m, smooth([[0, 0.3, 0.02], [-0.03, 0.8, 0.02], [0.02, 1.2, 0], S], 14), (u) => 0.075 - 0.02 * u, stem, { n: 16, over: ['soil'], tag: 'stem' }));
    const leaf = (s, deg, l, w, up, o) => m.move(at(...S, 0).multiply(turnY(deg)), () => { const on = (u, v, e = 0) => { const b = w * Math.sin(Math.PI * u ** 0.72) ** 0.85; return [s * (l * u), up * Math.sin(u * 2.1) - 0.1 * u * u + 0.16 * v * v * b + e, v * b]; };
      mesh(m, Array.from({ length: 23 }, (_, i) => Array.from({ length: 11 }, (_, j) => on(0.003 + (i / 22) * 0.994, j / 5 - 1))), { mat: leafA, ring: false, ...o }); tube(m, Array.from({ length: 13 }, (_, i) => on(0.01 + (i / 12) * 0.9, 0, 0.012)), (u) => 0.022 * (1 - u) + 0.005, { color: '#9fd066', gloss: 0.2 }, { n: 8, over: o.tag, noShadow: true }); });
    m.part('leaves', () => { leaf(-1, -14, 1.15, 0.42, 0.55, { over: 'stem', tag: 'left' }); leaf(1, 16, 1.05, 0.4, 0.68, { over: ['stem', 'left'], tag: 'right' }); leaf(1, 70, 0.42, 0.15, 0.42, { over: ['stem', 'left', 'right'], tag: 'bud' }); });
  });
  return m;
}
export const motion = { seconds: 3.2, frames: 18, build, slip: 4 };
