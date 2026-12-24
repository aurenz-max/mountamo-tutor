/** A seedling in a mound of soil. Centimetres. */
import { Model, at, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mesh, mix, oval, smooth, tube, turned } from '../../kit/shapes.mjs';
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

/** Below the ground: the soil goes on down, the roots spread in it, and water goes up the stem in thin tubes to the leaves. */
function inside(m) {
  const rnd = dice(29), root = { color: '#e9dcc0', gloss: 0.15 }, water = { color: '#dfe8ee', gloss: 0.3 };
  m.part('soil', () => turned(m, smooth([[1.25, 0], [1.2, -0.25], [1.0, -0.7], [0.62, -1.12], [0.25, -1.32], [0.001, -1.36]], 20), { n: 60, k: (a, y) => 1 + 0.05 * Math.sin(5 * a) + 0.03 * Math.sin(4 * a + y * 6), mat: { color: '#4a2e18', gloss: 0.02 } }));
  m.part('roots', () => {
    const main = smooth([[0, 0.34, 0.02], [0.02, 0, 0.02], [-0.05, -0.4, 0.03], [0.04, -0.8, 0.02], [0, -1.18, 0]], 40), side = (u, dir, length, drop, r) => {
      const a = main[Math.round(u * (main.length - 1))], tip = [a[0] + dir * length, a[1] - drop, a[2] + (rnd() - 0.5) * 0.5];
      const line = smooth([a, [a[0] + dir * length * 0.4, a[1] - drop * 0.2 + 0.03, a[2] + (tip[2] - a[2]) * 0.4], [a[0] + dir * length * 0.75, a[1] - drop * 0.65, a[2] + (tip[2] - a[2]) * 0.8], tip], 16);
      tube(m, line, (v) => r * (1 - 0.85 * v), root, { n: 10, tag: 'side' });
      return line;
    };
    tube(m, main, (u) => 0.07 * (1 - u) + 0.01, root, { n: 16, over: 'side' });
    for (const [u, dir, length, drop, r] of [[0.2, -1, 0.85, 0.3, 0.034], [0.26, 1, 0.9, 0.34, 0.034], [0.42, -1, 0.72, 0.34, 0.03], [0.48, 1, 0.68, 0.36, 0.03], [0.62, -1, 0.5, 0.3, 0.025], [0.68, 1, 0.46, 0.3, 0.025], [0.82, -1, 0.28, 0.2, 0.02]]) {
      const line = side(u, dir, length, drop, r);
      // Finer roots on each side root.
      for (const k of [6, 9, 12]) { const p = line[Math.min(k, line.length - 1)], s = k % 2 ? 1 : 0.7; tube(m, smooth([p, [p[0] + dir * (k % 2 ? -0.02 : 0.06), p[1] - 0.08 * s, p[2]], [p[0] + dir * (k % 2 ? -0.06 : 0.08), p[1] - 0.2 * s, p[2]]], 6), (v) => 0.012 * (1 - 0.7 * v), root, { n: 6 }); }
    }
  });
  // The seed's empty coat, split in two, where the plant came out of it.
  m.part('coat', () => { for (const [x, deg] of [[0.17, -24], [0.29, 22]]) m.move(at(x, 0.12, 0.2, deg), () => oval(m, [0, 0, 0], [0.05, 0.15, 0.09], { color: '#c9b48c', gloss: 0.3 })); });
  m.part('tubes', () => { for (const [dx, dz] of [[-0.03, 0.02], [0.03, 0.02], [0, 0.04]]) tube(m, smooth([[dx, 0.3, 0.02 + dz], [-0.03 + dx, 0.8, 0.02 + dz], [0.02 + dx * 0.9, 1.2, dz], [0.06 + dx * 0.6, 1.5, dz * 0.6]], 14), 0.013, water, { n: 8 }); });
}

export const views = {
  topics: ['seedling', 'sprout', 'seed grows', 'seeds grow', 'plant grows', 'plants grow', 'plant drinks', 'plants drink', 'roots drink'],
  whole: { says: 'A seedling is a baby plant. It has just come up out of the soil.' },
  parts: {
    says: 'The stem holds the leaves up to the light. A new leaf is starting in the middle.',
    build,
    shows: [
      { name: 'Leaf', hue: 'cyan', of: [(s) => s.part === 'leaves' && ![s.tag, s.over].flat().includes('bud')], at: [-0.6, 2.04, 0.15], put: [12, 0], tells: 'It soaks up the sunshine.' },
      { name: 'New leaf', hue: 'pink', of: [(s) => s.part === 'leaves'], at: [0.14, 1.75, 0.2], tells: 'It is just starting to grow.' },
      { name: 'Stem', hue: 'blue', of: ['stem'], at: [0, 1.0, 0.07], put: [76, 38], tells: 'It holds the leaves up high.' },
      { name: 'Soil', hue: 'amber', of: ['soil'], at: [0.7, 0.2, 0.8], tells: 'It keeps the roots cozy and wet.' },
    ],
  },
  inside: {
    says: 'The roots drink water from the soil. Thin tubes in the stem carry the water up to the leaves.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Roots', hue: 'amber', of: ['roots'], at: [-0.5, -0.02, 0.03], put: [2, 78], tells: 'They drink water from the soil.' },
      { name: 'Water tubes', hue: 'cyan', of: ['tubes', (s) => s.mat.color === '#9fd066'], at: [-0.02, 0.95, 0.06], put: [20, 38], tells: 'They carry water up to the leaves.' },
      { name: 'Empty seed', hue: 'purple', of: ['coat'], at: [0.3, 0.12, 0.29], put: [98, 50], tells: 'It is where the plant began.' },
    ],
  },
};
