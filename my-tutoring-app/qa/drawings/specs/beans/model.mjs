/** A white bowl of red kidney beans. Decimetres. */
import { Model, at, circle, turnX, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { oval, smooth, tube, turned, vessel } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';

export const view = { from: [-1.0, 5.2, 7.2], to: [0, 0.55, 0], fov: 22, size: 700 };
const white = paint('#d5dbe3', 0.6), shade = paint('#8f9bb0', 0.3), reds = ['#8e1a1c', '#a3242a', '#7a1416', '#96201c'];

export function build() {
  const m = new Model(), rnd = dice(7);
  vessel(m, { out: smooth([[0.001, 0], [0.5, 0], [0.54, 0.06], [0.62, 0.12], [1.0, 0.38], [1.24, 0.68], [1.32, 0.92]], 30), inn: smooth([[1.26, 0.92], [1.18, 0.72], [1.08, 0.62]], 10), mat: white, inside: shade, n: 72, tag: 'inside', part: 'bowl' });
  m.solids.at(-1).tag = 'bowl'; m.solids.at(-1).over = ['inside', 'heap'];
  m.part('rim', () => tube(m, circle(1.29, 72).map(([x, z]) => [x, 0.92, z]), 0.035, white, { n: 10, loop: true, up: [0, 1, 0], over: ['inside', 'bowl', 'heap'], tag: 'rim' }));
  m.part('beans', () => turned(m, smooth([[1.13, 0.68], [0.9, 0.82], [0.5, 1.0], [0.001, 1.08]], 10), { n: 40, mat: paint('#5a1012', 0.1), over: 'inside', tag: 'heap' }));
  // The beans lie in a heap, highest in the middle, and each one is bent like a kidney.
  const spots = [];
  for (let i = 0; i < 58; i++) { const r = 1.06 * Math.sqrt((i + 0.5) / 58), a = i * 2.39996; spots.push([r * Math.cos(a) + (rnd() - 0.5) * 0.08, 0.86 + 0.32 * (1 - (r / 1.1) ** 2) + 0.05 * rnd(), r * Math.sin(a) + (rnd() - 0.5) * 0.08]); }
  spots.sort((a, b) => a[2] - b[2]);
  m.part('beans', () => spots.forEach((p, i) => m.move(at(...p).multiply(turnY(rnd() * 360)).multiply(turnX(-25 + rnd() * 50)), () => oval(m, [0, 0, 0], [0.245, 0.12, 0.14], { color: reds[i % 4], gloss: 0.75 }, { n: 16, rows: 10, over: ['inside', 'rim', 'bowl', 'heap'], tag: 'bean', shape: ([x, y, z]) => [x, y, z - 1.3 * x * x + 0.03 - 0.4 * Math.max(0, z) *  Math.exp(-((x / 0.07) ** 2))] }))));
  return m;
}
