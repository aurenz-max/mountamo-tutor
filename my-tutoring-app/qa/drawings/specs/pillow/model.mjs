/** A soft pillow. Decimetres divided by two. */
import { Model, turnY } from '../../kit/solids.mjs';
import { mesh, tube } from '../../kit/shapes.mjs';

export const view = { from: [-1.2, 4.0, 7.4], to: [0, 0.6, 0], fov: 24, size: 760 };
export function build() {
  const m = new Model(), W = 1.7, D = 1.12;
  // A pillow is flat at its seam and full in the middle, and its corners stick out.
  const at2 = (u, v, s) => { const e = (1 - Math.abs(u) ** 3.2) * (1 - Math.abs(v) ** 3.2), pin = 1 - 0.07 * (1 - u * u) * v * v, pin2 = 1 - 0.07 * (1 - v * v) * u * u, wr = 0.035 * Math.sin(9 * Math.atan2(v, u)) * Math.hypot(u, v) ** 3 * e ** 0.3; return [W * u * pin2, 0.6 + s * (0.62 * Math.max(0, e) ** 0.48 + wr * (s > 0 ? 1 : 0)), D * v * pin]; };
  const sheet = (s, o) => mesh(m, Array.from({ length: 45 }, (_, i) => Array.from({ length: 33 }, (_, j) => at2(Math.sin(((i / 22 - 1) * Math.PI) / 2), Math.sin(((j / 16 - 1) * Math.PI) / 2), s))), { mat: { color: '#c3d2e6', gloss: 0.06 }, ring: false, ...o });
  m.move(turnY(12), () => { m.part('pillow', () => { sheet(-1, { tag: 'under' }); sheet(1, { over: 'under', tag: 'top' }); });
    m.part('seam', () => tube(m, [...Array.from({ length: 30 }, (_, i) => at2(-1 + i / 15, 1, 0)), ...Array.from({ length: 22 }, (_, i) => at2(1, 1 - i / 11, 0)), ...Array.from({ length: 30 }, (_, i) => at2(1 - i / 15, -1, 0)), ...Array.from({ length: 22 }, (_, i) => at2(-1, -1 + i / 11, 0))], 0.035, { color: '#5b93cf', gloss: 0.1 }, { n: 10, loop: true, up: [0, 1, 0], over: 'under' })); });
  return m;
}
