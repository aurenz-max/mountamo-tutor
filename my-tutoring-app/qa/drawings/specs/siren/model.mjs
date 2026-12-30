/** A red emergency light. It flashes. Decimetres. */
import { circle } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { mesh, smooth, turned } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-2, 2.4, 8.6], to: [0, 0.95, 0], fov: 26, size: 900 };
const dome = smooth([[0.98, 0.42], [0.98, 0.9], [0.95, 1.3], [0.8, 1.62], [0.5, 1.8], [0.001, 1.86]], 30);

export function build(t) {
  const m = new Laid(), spin = 2 * Math.PI * 0.3, near = (a) => Math.max(0, Math.cos(a)) ** 6;
  // The lamp inside makes one side of the dome shine.
  const deep = [0.4, 0.002, 0.006], hot = [1, 0.2, 0.06];
  m.part('base', () => { turned(m, [[1.24, 0], [1.28, 0.05], [1.28, 0.22], [1.2, 0.3], [1.08, 0.33], [1.06, 0.42]], { n: 64, mat: M.black, tag: 'base' }); });
  m.part('dome', () => mesh(m, dome.map(([r, y]) => Array.from({ length: 72 }, (_, j) => { const a = (j / 72) * 2 * Math.PI; return [r * Math.cos(a), y, r * Math.sin(a)]; })), { mat: { color: '#d11422', gloss: 0.9, glow: 0.06, skin: ([x, y, z]) => { const k = near(Math.atan2(z, x) - spin * -1) * Math.max(0, 1 - Math.abs(y - 1.1) / 0.8); return deep.map((d, i) => d + (hot[i] - d) * k); } }, over: 'base', tag: 'dome' }));
  m.part('rays', () => { for (let i = 0; i < 7; i++) { const a = (Math.PI * (i + 0.0)) / 6; m.rod([1.32 * Math.cos(a), 1.02 + 1.2 * Math.sin(a), 0], [1.78 * Math.cos(a), 1.02 + 1.62 * Math.sin(a), 0], 0.06, { color: '#ff4a35', glow: 1.3, gloss: 0 }, { noShadow: true, ...(t === undefined ? {} : { blink: i % 2 }) }); } });
  return m;
}
export const motion = { seconds: 1, frames: 4, build: () => build(0.3) };
