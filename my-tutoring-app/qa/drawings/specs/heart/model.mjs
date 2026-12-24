/** A soft red heart. */
import { mesh } from '../../kit/shapes.mjs';
import { Laid, facing, heartOf } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.6, side: 0.9 }), ground = false;

export function build() {
  const m = new Laid(), h = heartOf(0, 0.12, 1.5, 96);
  m.part('heart', () => mesh(m, Array.from({ length: 25 }, (_, i) => { const a = -Math.PI / 2 + (i / 24) * Math.PI, k = Math.max(0.001, Math.cos(a)) ** 0.7; return h.map(([x, y]) => [x * k, y * k, 0.5 * Math.sin(a)]); }), { mat: { color: '#cf1727', gloss: 0.6 }, flip: false }));
  return m;
}
