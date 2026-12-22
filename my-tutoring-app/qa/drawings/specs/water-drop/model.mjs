/** A drop of water in the air. Millimetres. */
import { Model, at, circle } from '../../kit/solids.mjs';
import { decal, linear, mix, smooth, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.4, 1.2, 8], to: [0, 0.12, 0], fov: 22, size: 1000 }, ground = false;
const deep = linear('#0a5fb4'), light = linear('#4cc3f7');
const line = smooth([[0.001, -1.05], [0.5, -0.93], [0.86, -0.55], [0.94, -0.1], [0.76, 0.4], [0.44, 0.86], [0.17, 1.24], [0.001, 1.46]], 56);

export function build() {
  const m = new Model();
  const on = (a, y, k = 1.004) => { const i = Math.max(1, line.findIndex(q => q[1] >= y)), [r0, y0] = line[i - 1], [r1, y1] = line[i], r = (r0 + ((r1 - r0) * (y - y0)) / (y1 - y0)) * k; return [r * Math.sin(a), y, r * Math.cos(a)]; };
  // Light that enters at the top left comes out low on the right, so a drop is bright on the side away from the lamp.
  m.part('drop', () => turned(m, line, { mat: { color: '#0a6cc4', gloss: 0.25, glow: 0.14, skin: ([x, y]) => mix(deep, light, 0.12 + 0.75 * Math.max(0, (x * 0.7 - y * 0.75 + 0.05))) }, tag: 'drop' }));
  m.part('shine', () => {
    const o = { over: 'drop', noShadow: true }, white = { color: '#f4fbff', glow: 0.9, gloss: 0.1 };
    decal(m, smooth([[-0.78, 0.38], [-0.62, 0.52], [-0.55, 0.2], [-0.62, -0.18], [-0.78, -0.22], [-0.84, 0.08]], 40, true), [-0.7, 0.12], on, white, o);
    decal(m, circle(0.07, 20, -0.68, -0.42), [-0.68, -0.42], on, white, o);
  });
  return m;
}
