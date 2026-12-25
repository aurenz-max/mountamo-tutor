/** A tornado. */
import { paint } from '../../kit/materials.mjs';
import { tube } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';
import { petal, puffs } from '../../kit/everyday.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(1.9, { up: 1.4, side: 0.6 }), ground = false;

/** It whirls: each ring's bulge runs round it, and the leaves fly round, in front and then behind. */
export function build(t = 0, moves = false) {
  const w = 2 * Math.PI * t, m = new Laid(), rnd = dice(31), C = ['#7d8da4', '#a3b2c6', '#66768e'].map(c => paint(c, 0.12)), N = 11, K = moves ? 36 : 60; // fewer points when it moves, or the file is too heavy
  m.part('dust', () => puffs(m, paint('#8a7a66', 0.03), [[-0.6, 0.08, -0.1, 0.24], [0.4, 0.06, -0.1, 0.26], [-0.25, 0.05, 0.2, 0.26], [0.15, 0.04, 0.25, 0.2]]));
  const leaves = Array.from({ length: 7 }, (_, i) => ({ i, x: (i % 2 ? 1 : -1) * (0.9 + rnd() * 0.6), deg: rnd() * 360 }));
  // A leaf that is behind the funnel is another piece, drawn before it. They change places at the sides.
  const leaf = ({ i, x, deg }, near) => { const r = Math.hypot(x, 0.6), a0 = Math.atan2(0.6, x), side = Math.round((a0 / (2 * Math.PI)) * 16) / 16, a = a0 - w, when = near ? [side + 0.5, side] : [side, side + 0.5]; petal(m, [r * Math.cos(a), 0.5 + i * 0.28, r * Math.sin(a)], deg, 0.26, 0.08, paint(i % 2 ? '#c8822a' : '#6a8a34', 0.2), { rows: 8, half: 3, ...(moves ? { when } : {}) }); };
  if (moves) m.part('leaves', () => leaves.forEach(l => leaf(l, false)));
  m.part('funnel', () => { for (let i = 0; i < N; i++) { const h = i / (N - 1), y = 0.2 + 3.4 * h, r = 0.16 + 1.65 * h ** 1.35, cx = 0.28 * Math.sin(h * 4.2) + 0.07 * (Math.sin(h * 5 - w) - Math.sin(h * 5)), R = (k) => Array.from({ length: K }, (_, j) => { const a = (j / K) * 2 * Math.PI, q = r * (1 + 0.02 * Math.sin(3 * a + i + 3 * w)); return [cx + q * Math.cos(a), y + 0.09 * q * Math.sin(a + i * 1.3 + w), q * 0.62 * Math.sin(a)]; }); tube(m, R(), (u) => (0.13 + 0.12 * h) * (0.72 + 0.28 * Math.sin(u * 2 * Math.PI + i * 1.9 + w)), C[i % 3], { n: moves ? 12 : 16, loop: true, up: [0, 1, 0], flat: 1.15 }); } });
  m.part('leaves', () => leaves.forEach(l => leaf(l, true)));
  return m;
}
export const motion = { seconds: 3, frames: 16, slip: 9, turn: 30, build: (t) => build(t, true) };
