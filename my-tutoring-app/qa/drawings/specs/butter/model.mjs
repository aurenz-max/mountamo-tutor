/** Butter on a dish. Centimetres divided by three. */
import { Model, at, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, tube } from '../../kit/shapes.mjs';

export const view = { from: [-1.9, 3.4, 7.8], to: [0, 0.4, 0.05], fov: 24, size: 900 };
const butter = paint('#e3b93a', 0.35), dish = { color: '#d5dbe3', gloss: 0.75 }, rim = { color: '#1f66b8', gloss: 0.7 };

export function build() {
  const m = new Model(), ring = (k, y, up = 0) => Array.from({ length: 84 }, (_, j) => { const a = (j / 84) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), e = 2 / 4; return [2.0 * k * Math.sign(c) * Math.abs(c) ** e, y + up, 1.12 * k * Math.sign(s) * Math.abs(s) ** e]; });
  m.part('dish', () => { mesh(m, [[0.001, 0.1], [0.55, 0.1], [0.82, 0.12], [0.99, 0.26], [1.0, 0.29], [1.02, 0.27], [0.86, 0.06], [0.7, 0]].reverse().map(([k, y]) => ring(k, y)), { mat: dish, tag: 'dish' }); tube(m, ring(1.0, 0.285), 0.035, rim, { n: 10, loop: true, up: [0, 1, 0], over: 'dish', tag: 'rim' }); });
  const o = ['dish', 'rim'];
  m.part('butter', () => { m.box({ x: [-0.45, 1.35], y: [0.1, 0.92], z: [-0.48, 0.48], r: 0.05, bevel: 0.04, mat: butter, over: o, tag: 'block' }); m.move(at(-0.66, 0.1, 0, 10), () => m.box({ x: [-0.08, 0.08], y: [0, 0.82], z: [-0.48, 0.48], r: 0.03, bevel: 0.025, mat: butter, over: [...o, 'block'], tag: 's1' })); m.move(at(-0.98, 0.12, 0.06, 52).multiply(turnY(4)), () => m.box({ x: [-0.08, 0.08], y: [0, 0.8], z: [-0.48, 0.48], r: 0.03, bevel: 0.025, mat: butter, over: [...o, 'block', 's1'], tag: 's2' })); });
  return m;
}
