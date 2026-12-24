/** A ticket with a stub to tear off. */
import { at, rect } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { Laid, facing, arc, starOf } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.6, side: 0.9 }), ground = false;

export function build() {
  const m = new Laid(), W = 1.95, H = 0.95, X = 0.95, r = 0.2, o = [[-W, -H], [X - r, -H], ...arc(X, -H, r, 180, 0, 10), [W, -H], [W, H], [X + r, H], ...arc(X, H, r, 0, -180, 10), [-W, H]], ink = paint('#8a4a12', 0.2);
  m.move(at(0, 0, 0, -10), () => m.part('ticket', () => { m.ext({ pts: o, from: -0.04, to: 0.04, bevel: 0.015, mat: paint('#e6b43a', 0.25) }); m.lines(Array.from({ length: 7 }, (_, i) => [[X, -0.62 + i * 0.2], [X, -0.54 + i * 0.2]]), 0.04, 0.04, ink); m.marks([starOf(-0.45, 0.0, 0.62)], 0.04, paint('#c8402a', 0.3)); for (let i = 0; i < 7; i++) m.marks([rect(1.25, -0.6 + i * 0.18, 1.7, -0.52 + i * 0.18 + (i % 2) * 0.05)], 0.04, ink); m.lines([[[-1.7, 0.72], [0.62, 0.72]], [[-1.7, -0.72], [0.62, -0.72]]], 0.04, 0.045, ink); }));
  return m;
}
