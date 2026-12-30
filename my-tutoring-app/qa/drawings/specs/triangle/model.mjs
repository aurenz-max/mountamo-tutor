/** A red triangle counter that faces the child. */
import { circle, round } from '../../kit/solids.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0.35, { up: 0.7, side: 0.8 }), ground = false;

export function build() {
  const m = new Laid();
  m.part('triangle', () => m.ext({ pts: round(circle(1.85, 3, 0, 0, Math.PI / 2), 0.1, 8), from: -0.24, to: 0.24, bevel: 0.12, mat: { color: '#d01a26', gloss: 0.55, glow: 0.12 } }));
  return m;
}
