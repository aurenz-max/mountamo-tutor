/** A fair-weather cloud. */
import { puffs } from '../../kit/everyday.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-0.9, 1.2, 10], to: [0, 0.4, 0], fov: 25, size: 900 }, ground = false;

export function build() {
  const m = new Laid();
  m.part('cloud', () => puffs(m, { color: '#dfe6ef', gloss: 0.05 }, [[-1.5, 0.12, -0.1, 0.44], [1.5, 0.1, -0.1, 0.46], [-0.85, 0.62, -0.15, 0.62], [0.05, 0.98, -0.15, 0.78], [0.92, 0.6, -0.15, 0.6], [-0.95, 0.12, 0.2, 0.54], [0.95, 0.1, 0.2, 0.55], [0, 0.18, 0.35, 0.72]]));
  return m;
}
