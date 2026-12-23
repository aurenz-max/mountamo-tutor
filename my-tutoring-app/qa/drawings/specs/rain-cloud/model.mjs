/** A grey rain cloud with falling drops. No scale. */
import { Model, at } from '../../kit/solids.mjs';
import { oval, smooth, turned } from '../../kit/shapes.mjs';

export const view = { from: [-0.9, 0.9, 10], to: [0, -0.25, 0], fov: 25, size: 900 }, ground = false;
const cloud = { color: '#8fa0b8', gloss: 0.05 }, drop = { color: '#1a86dc', gloss: 0.8, glow: 0.1 };
const PUFFS = [[-1.12, 0.22, -0.1, 0.5], [1.15, 0.2, -0.1, 0.52], [-0.55, 0.72, -0.1, 0.62], [0.42, 0.8, -0.1, 0.72], [-0.62, 0.2, 0.2, 0.6], [0.66, 0.22, 0.2, 0.62], [0.02, 0.26, 0.38, 0.66]];
const DROPS = Array.from({ length: 11 }, (_, i) => [-1.15 + (i % 6) * 0.46 + (i > 5 ? 0.23 : 0), (i * 0.37) % 1]);

export function build(t = 0) {
  const m = new Model();
  // Each drop falls from the cloud to the bottom edge, shrinks to nothing and starts again.
  m.part('rain', () => DROPS.forEach(([x, late]) => { const u = (t + late) % 1, k = Math.max(0.02, Math.min(1, u * 6, (1 - u) * 6)); m.move(at(x, 0.0 - 1.75 * u, 0.1), () => turned(m, smooth([[0.001, -0.1], [0.075, -0.07], [0.09, -0.01], [0.05, 0.1], [0.001, 0.23]], 12).map(([r, y]) => [r * k, y * k]), { n: 18, mat: drop, tag: 'drop', noShadow: true })); }));
  m.part('cloud', () => PUFFS.forEach(([x, y, z, r], i) => oval(m, [x, y, z], [r * 1.12, r * 0.95, r], cloud, { n: 34, rows: 17, tag: `puff${i}`, over: ['drop', ...Array.from({ length: i }, (_, k) => `puff${k}`)] })));
  return m;
}
export const motion = { seconds: 1.8, frames: 24, build };
