/** A cloud that lets snow fall. */
import { at, rad } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { puffs } from '../../kit/everyday.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-0.9, 0.9, 10], to: [0, -0.3, 0], fov: 25, size: 900 }, ground = false;

export function build() {
  const m = new Laid(), ice = { color: '#e4f3ff', glow: 0.3, gloss: 0.3 };
  const flake = (x, y, r, d) => m.move(at(x, y, 0.1, d), () => { const l = []; for (let i = 0; i < 6; i++) { const a = rad(i * 60), p = (k, b = 0) => [r * k * Math.cos(a) - r * b * Math.sin(a), r * k * Math.sin(a) + r * b * Math.cos(a)]; l.push([[0, 0, 0], [...p(1), 0]], [[...p(0.55), 0], [...p(0.85, 0.28), 0]], [[...p(0.55), 0], [...p(0.85, -0.28), 0]]); } l.forEach(pts => m.hose({ pts, r: r * 0.085, mat: ice, noShadow: true })); });
  m.part('snow', () => { for (const [x, y, r, d] of [[-1.2, -0.75, 0.24, 10], [-0.35, -0.95, 0.29, 0], [0.55, -0.7, 0.23, 20], [1.25, -1.0, 0.27, 5], [-0.95, -1.55, 0.27, 25], [0.15, -1.75, 0.25, 12], [0.95, -1.7, 0.22, 0]]) flake(x, y, r, d); });
  m.part('cloud', () => puffs(m, paint('#aab8cb', 0.05)));
  return m;
}
