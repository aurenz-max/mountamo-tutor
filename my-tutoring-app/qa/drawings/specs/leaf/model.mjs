/** A green leaf. Centimetres. */
import { Model, at, turnX } from '../../kit/solids.mjs';
import { linear, mesh, mix, smooth, tube } from '../../kit/shapes.mjs';

export const view = { from: [-0.8, 3.0, 8], to: [0, 0, 0], fov: 23, size: 1000 }, ground = false;
const green = linear('#3f8a1c'), pale = linear('#6cab33'), vein = { color: '#a9cf6a', gloss: 0.2 };

export function build() {
  const m = new Model(), wide = (u) => 0.86 * Math.sin(Math.PI * u ** 0.78) ** 0.85 * (1 - 0.25 * u), rise = (x, y) => 0.32 * Math.abs(x) ** 1.3 - 0.14 * y * y + 0.03 * Math.sin(y * 11) * Math.abs(x) * 1.5;
  const on = (u, v, o = 0) => { const y = -1.3 + 2.75 * u, x = v * wide(u) * (1 + (Math.abs(v) > 0.9 ? 0.03 * Math.sin(u * 60) : 0)) + 0.12 * Math.sin(u * 3); return [x, y, rise(v * wide(u), y) + o]; };
  m.move(at(0, 0, 0, -38).multiply(turnX(-14)), () => {
    m.part('leaf', () => mesh(m, Array.from({ length: 61 }, (_, i) => Array.from({ length: 31 }, (_, j) => on(0.002 + (i / 60) * 0.996, j / 15 - 1))), { mat: { color: '#3f8a1c', gloss: 0.45, skin: ([x, y]) => mix(green, pale, 0.3 + 0.25 * Math.sin(x * 5 - y * 3)) }, ring: false, tag: 'leaf' }));
    m.part('veins', () => {
      const o = { over: 'leaf', noShadow: true };
      tube(m, Array.from({ length: 31 }, (_, i) => on((i / 30) * 0.98, 0, 0.015)), (t) => 0.035 * (1 - t) + 0.008, vein, { n: 10, ...o });
      for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const u0 = 0.1 + i * 0.115 + (s > 0 ? 0.03 : 0); tube(m, Array.from({ length: 13 }, (_, q) => { const k = q / 12; return on(Math.min(0.97, u0 + 0.17 * k ** 1.3), s * 0.86 * k, 0.012); }), (t) => 0.017 * (1 - t) + 0.004, vein, { n: 8, ...o }); }
    });
    m.part('stalk', () => tube(m, smooth([on(0.004, 0), [0.02, -1.6, -0.24], [0.13, -1.95, -0.12]], 10), (t) => 0.045 + 0.02 * t, { color: '#6d9a30', gloss: 0.3 }, { over: 'leaf' }));
  });
  return m;
}
export { views } from './views.mjs';
