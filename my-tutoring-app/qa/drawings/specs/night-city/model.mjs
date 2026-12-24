/** A city after dark. */
import { rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { building } from '../../kit/everyday.mjs';
import { Laid, facing, arc, starOf } from '../../kit/laid.mjs';

export const view = facing(1.5, { up: 0.6, side: 0.7 }), ground = false;

export function build() {
  const m = new Laid(), far = paint('#2c4478', 0.1), near = ['#3a5a94', '#46669c', '#33508a'].map(c => paint(c, 0.15)), star = { color: '#fff2c0', glow: 1, gloss: 0 };
  m.part('sky', () => { m.ext({ pts: round(rect(-2.1, 0, 2.1, 3.3), 0.35), from: -0.5, to: -0.4, bevel: 0.03, mat: { color: '#15264f', gloss: 0.05, glow: 0.1 } }); });
  m.part('stars', () => m.marks([[-1.7, 2.95, 0.09], [-0.95, 2.6, 0.07], [-0.35, 3.0, 0.08], [0.3, 2.55, 0.09], [0.55, 3.05, 0.06], [1.85, 2.2, 0.08], [-1.85, 2.0, 0.07], [0.15, 2.0, 0.07]].map(([x, y, r]) => starOf(x, y, r)), -0.395, star));
  m.part('moon', () => m.flat([...arc(1.3, 2.7, 0.36, 60, 300, 30), ...arc(1.5, 2.7, 0.33, 285, 75, 26)], -0.39, { color: '#ffeeb0', glow: 0.9, gloss: 0 }));
  m.part('buildings', () => { for (const [x, w, h] of [[-1.75, 0.5, 1.5], [-1.0, 0.45, 1.25], [0.75, 0.5, 1.2], [1.4, 0.5, 1.7]]) building(m, { x: [x, x + w], y: [0.02, h], z: [-0.3, -0.05], mat: far, glass: paint('#1b2c56'), rows: 5, cols: 3, side: 1, lit: (i) => i % 3 !== 1 }); [[-2.05, 0.75, 1.0], [-1.2, 0.7, 2.0], [-0.4, 0.75, 0.95], [0.45, 0.62, 1.55], [1.2, 0.85, 1.1]].forEach(([x, w, h], i) => building(m, { x: [x, x + w], y: [0, h], z: [0, 0.5], mat: near[i % 3], glass: paint('#1a2a52'), rows: Math.round(h * 4), cols: 3, side: 2, lit: (k) => (k * 7 + i) % 5 < 3 })); });
  return m;
}
