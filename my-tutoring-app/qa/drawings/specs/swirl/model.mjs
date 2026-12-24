/** A spiral. */
import { paint } from '../../kit/materials.mjs';
import { tube } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.6, side: 0.7 }), ground = false;

export function build() {
  const m = new Laid(), arm = (o, c) => tube(m, Array.from({ length: 80 }, (_, i) => { const t = i / 79, a = o + t * 3.4 * Math.PI, r = 0.12 + 1.5 * t ** 0.9; return [r * Math.cos(a), r * Math.sin(a), 0.25 * (1 - t)]; }), (t) => 0.05 + 0.2 * Math.sin(Math.PI * Math.min(1, t * 0.93 + 0.03)) ** 0.7, paint(c, 0.6), { n: 18, flat: 0.6 });
  m.part('spiral', () => { arm(0, '#1f7fd0'); arm(Math.PI, '#5cc0ea'); });
  return m;
}
