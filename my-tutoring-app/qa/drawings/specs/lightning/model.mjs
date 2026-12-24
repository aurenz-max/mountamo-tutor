/** A bolt of lightning. */
import { round } from '../../kit/solids.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.6, side: 0.9 }), ground = false;

export function build() {
  const m = new Laid();
  m.part('bolt', () => m.ext({ pts: round([[0.55, 2.0], [-1.05, -0.2], [-0.12, -0.2], [-0.6, -2.0], [1.1, 0.42], [0.18, 0.42], [1.0, 2.0]], 0.05), from: -0.18, to: 0.18, bevel: 0.08, mat: { color: '#f2b91a', glow: 0.35, gloss: 0.6 } }));
  return m;
}
