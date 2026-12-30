/** A green rectangle counter that faces the child. */
import { rect, round } from '../../kit/solids.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.7, side: 0.8 }), ground = false;

export function build() {
  const m = new Laid();
  m.part('rectangle', () => m.ext({ pts: round(rect(-1.9, -1.0, 1.9, 1.0), 0.1, 8), from: -0.24, to: 0.24, bevel: 0.12, mat: { color: '#1f9a4a', gloss: 0.55, glow: 0.12 } }));
  return m;
}
