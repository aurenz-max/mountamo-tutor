/** A puff of moving air, with the leaves it carries. */
import { rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { petal, puffs } from '../../kit/everyday.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.5, side: 0.6 }), ground = false;

export function build() {
  const m = new Laid(), a = paint('#d6e2ee', 0.02), b = { color: '#8fc6ea', gloss: 0.05, glow: 0.15 };
  m.part('streaks', () => { for (const [x0, x1, y] of [[1.0, 2.6, 0.8], [1.35, 3.3, 0.35], [1.3, 2.9, -0.1], [1.0, 2.4, -0.55]]) m.flat(round(rect(x0, y - 0.05, x1, y + 0.05), 0.045), 0, b); });
  m.part('puff', () => puffs(m, a, [[0.3, -0.42, -0.1, 0.34], [-0.15, 0.62, -0.1, 0.42], [-0.85, 0.85, -0.1, 0.5], [-1.6, 0.45, 0, 0.5], [-1.75, -0.2, 0.05, 0.44], [0.1, 0.12, 0.05, 0.46], [-1.1, -0.45, 0.1, 0.46], [-0.4, -0.45, 0.15, 0.44], [-0.8, 0.2, 0.3, 0.7]]));
  m.part('leaves', () => { for (const [x, y, d, c] of [[-2.6, 0.75, 20, '#d9822a'], [-2.75, -0.35, -25, '#c8502a'], [1.7, 1.15, 15, '#5aa83a']]) petal(m, [x, y, 0.1], d, 0.5, 0.15, paint(c, 0.25), { cup: 0.4, full: 0.85 }); });
  return m;
}
