/** A sheet of paper with a folded corner. */
import { at, unit } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.6, side: 1.0 }), ground = false;

export function build() {
  const m = new Laid(), W = 1.3, H = 1.75, c = 0.5;
  m.move(at(0, 0, 0, -4), () => {
    m.part('paper', () => { m.ext({ pts: [[-W, -H], [W, -H], [W, H - c], [W - c, H], [-W, H]], from: -0.05, to: 0, bevel: 0.01, mat: paint('#e4e7ec', 0.12) }); m.lines(Array.from({ length: 8 }, (_, i) => [[-W + 0.25, 0.95 - i * 0.32], [i === 7 ? 0.1 : i % 3 === 2 ? W - 0.55 : W - 0.25, 0.95 - i * 0.32]]), 0, 0.075, paint('#7d8a9c')); m.lines([[[-W + 0.25, 1.35], [0.2, 1.35]]], 0, 0.12, paint('#4a586c')); });
    m.part('corner', () => m.keep({ faces: [{ kind: 'cap', holes: [], n: m.dir(unit([0.3, 0.3, 1])), p: [[W, H - c, 0.01], [W - c, H, 0.01], [W - c + 0.03, H - c + 0.03, 0.18]].map(p => m.point(p)) }], mat: paint('#aab4c2', 0.12) }));
  });
  return m;
}
