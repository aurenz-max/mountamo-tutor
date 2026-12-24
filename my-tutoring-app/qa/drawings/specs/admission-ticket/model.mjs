/** A ticket for a show. */
import { at, rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { Laid, facing, arc, starOf, written } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.6, side: 0.9 }), ground = false;

export function build() {
  const m = new Laid(), W = 1.95, H = 0.98, notch = [[W, -H], ...Array.from({ length: 5 }, (_, i) => arc(W, -0.72 + i * 0.36, 0.11, 270, 90, 8)).flat(), [W, H], [-W, H], ...Array.from({ length: 5 }, (_, i) => arc(-W, 0.72 - i * 0.36, 0.11, 90, -90, 8)).flat(), [-W, -H]], cream = paint('#f3e6c8', 0.2);
  m.move(at(0, 0, 0, 12), () => m.part('ticket', () => { m.ext({ pts: notch, from: -0.04, to: 0.04, bevel: 0.015, mat: paint('#c4282c', 0.25) }); const f = round(rect(-1.6, -0.78, 1.6, 0.78), 0.12); m.lines([[...f, f[0]]], 0.04, 0.04, cream); m.lines(written('ADMIT', 0, 0.26, 0.5), 0.04, 0.085, cream); m.lines(written('ONE', 0, -0.42, 0.42), 0.04, 0.075, cream); m.marks([starOf(-1.15, -0.42, 0.2), starOf(1.15, -0.42, 0.2)], 0.04, cream); }));
  return m;
}
