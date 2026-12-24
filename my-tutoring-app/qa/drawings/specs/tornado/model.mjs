/** A tornado. */
import { paint } from '../../kit/materials.mjs';
import { tube } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';
import { petal, puffs } from '../../kit/everyday.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(1.9, { up: 1.4, side: 0.6 }), ground = false;

export function build() {
  const m = new Laid(), rnd = dice(31), C = ['#7d8da4', '#a3b2c6', '#66768e'].map(c => paint(c, 0.12)), N = 11;
  m.part('dust', () => puffs(m, paint('#8a7a66', 0.03), [[-0.6, 0.08, -0.1, 0.24], [0.4, 0.06, -0.1, 0.26], [-0.25, 0.05, 0.2, 0.26], [0.15, 0.04, 0.25, 0.2]]));
  m.part('funnel', () => { for (let i = 0; i < N; i++) { const t = i / (N - 1), y = 0.2 + 3.4 * t, r = 0.16 + 1.65 * t ** 1.35, cx = 0.28 * Math.sin(t * 4.2), R = (k) => Array.from({ length: 60 }, (_, j) => { const a = (j / 60) * 2 * Math.PI, q = r * (1 + 0.02 * Math.sin(3 * a + i)); return [cx + q * Math.cos(a), y + 0.09 * q * Math.sin(a + i * 1.3), q * 0.62 * Math.sin(a)]; }); tube(m, R(), (u) => (0.13 + 0.12 * t) * (0.72 + 0.28 * Math.sin(u * 2 * Math.PI + i * 1.9)), C[i % 3], { n: 16, loop: true, up: [0, 1, 0], flat: 1.15 }); } });
  m.part('leaves', () => { for (let i = 0; i < 7; i++) petal(m, [(i % 2 ? 1 : -1) * (0.9 + rnd() * 0.6), 0.5 + i * 0.28, 0.6], rnd() * 360, 0.26, 0.08, paint(i % 2 ? '#c8822a' : '#6a8a34', 0.2), { rows: 8, half: 3 }); });
  return m;
}
