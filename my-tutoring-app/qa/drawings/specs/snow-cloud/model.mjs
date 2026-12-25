/** A cloud that lets snow fall. */
import { at, rad } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { puffs } from '../../kit/everyday.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-0.9, 0.9, 10], to: [0, -0.3, 0], fov: 25, size: 900 }, ground = false;

const FALL = 2.3;
/** Each flake leaves the cloud, sways and turns as it falls, melts at the bottom and starts again. */
export function build(t = 0, moves = false) {
  const m = new Laid(), ice = { color: '#e4f3ff', glow: 0.3, gloss: 0.3 };
  const flake = (x, y, r, d, when) => m.move(at(x, y, 0.1, d), () => { const l = []; for (let i = 0; i < 6; i++) { const a = rad(i * 60), p = (k, b = 0) => [r * k * Math.cos(a) - r * b * Math.sin(a), r * k * Math.sin(a) + r * b * Math.cos(a)]; l.push([[0, 0, 0], [...p(1), 0]], [[...p(0.55), 0], [...p(0.85, 0.28), 0]], [[...p(0.55), 0], [...p(0.85, -0.28), 0]]); } l.forEach(pts => m.hose({ pts, r: r * 0.085, mat: ice, noShadow: true, ...(moves ? { when } : {}) })); });
  m.part('snow', () => { for (const [x, y, r, d] of [[-1.2, -0.75, 0.24, 10], [-0.35, -0.95, 0.29, 0], [0.55, -0.7, 0.23, 20], [1.25, -1.0, 0.27, 5], [-0.95, -1.55, 0.27, 25], [0.15, -1.75, 0.25, 12], [0.95, -1.7, 0.22, 0]]) { const late = -y / FALL, u = (t + late) % 1, sway = (q) => 0.09 * Math.sin(2 * Math.PI * q + x * 3); flake(x + sway(u) - sway(late), y + FALL * (late - u), r * Math.max(0.3, Math.min(1, (0.98 - u) * 6)), d + 60 * t, [0.03, 0.97].map(q => (q - late + 1) % 1)); } });
  m.part('cloud', () => puffs(m, paint('#aab8cb', 0.05)));
  return m;
}
// A flake is flat, so each is drawn once and carried down. Drawn afresh as they turn, they made the page run at 15 frames a second.
export const motion = { seconds: 6, frames: 36, turn: 360, slip: 500, even: true, build: (t) => build(t, true) };
