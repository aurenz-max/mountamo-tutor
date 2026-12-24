/** A storm cloud. */
import { at } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth } from '../../kit/shapes.mjs';
import { puffs } from '../../kit/everyday.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-0.9, 0.9, 10], to: [0, -0.3, 0], fov: 25, size: 900 }, ground = false;

export function build() {
  const m = new Laid(), drop = { color: '#2a90e0', gloss: 0.8, glow: 0.1 };
  m.part('rain', () => { for (const [x, y] of [[-1.35, -0.6], [-0.95, -1.05], [-1.25, -1.6], [-0.65, -1.7], [0.75, -0.75], [1.2, -0.6], [0.95, -1.35], [1.4, -1.25], [0.6, -1.85]]) turnedDrop(m, x, y, drop); });
  m.part('lightning', () => m.ext({ pts: [[0.32, 0.1], [-0.42, -0.95], [-0.02, -0.95], [-0.3, -2.05], [0.52, -0.62], [0.1, -0.62], [0.55, 0.1]], from: 0.1, to: 0.3, bevel: 0.05, mat: { color: '#f8c21c', glow: 0.7, gloss: 0.5 } }));
  m.part('cloud', () => puffs(m, paint('#56637c', 0.06)));
  return m;
}
function turnedDrop(m, x, y, mat) { m.move(at(x, y, 0.1, -8), () => m.lathe({ line: smooth([[0.001, -0.15], [0.1, -0.1], [0.115, -0.02], [0.06, 0.13], [0.001, 0.3]], 12), n: 18, mat, noShadow: true })); }
