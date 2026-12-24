/** A round red counter that faces the child. */
import { turnX } from '../../kit/solids.mjs';
import { smooth, turned } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.7, side: 0.8 }), ground = false;

export function build() {
  const m = new Laid(), R = 1.5, line = smooth([[0.001, 0.26], [0.8, 0.22], [1.25, 0.12], [1.46, -0.02], [R, -0.14], [1.44, -0.24]], 30).reverse();
  m.part('circle', () => m.move(turnX(90), () => turned(m, line, { n: 96, mat: { color: '#d01a26', gloss: 0.55, glow: 0.12 } })));
  return m;
}
