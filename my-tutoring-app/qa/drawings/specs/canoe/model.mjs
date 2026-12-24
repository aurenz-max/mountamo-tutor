/** A canoe. Metres; it faces left. */
import { at, round, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, tube } from '../../kit/shapes.mjs';
import { Laid, ellipse } from '../../kit/laid.mjs';

export const view = { from: [-4, 5.2, 9], to: [0, 0.4, 0], fov: 24, size: 1000 };

export function build() {
  const m = new Laid(), red = paint('#c4281e', 0.6), wood = paint('#c08a48', 0.4), I = 48, J = 10, sheer = (u) => 0.62 + 0.42 * Math.abs(u) ** 3.2, W = (u) => 0.62 * Math.max(0.0, 1 - Math.abs(u) ** 2.4) ** 0.8;
  const side = (s, k = 1) => Array.from({ length: I + 1 }, (_, i) => { const u = -1 + (2 * i) / I, L = 2.7 - 0.0, end = 0.14 * Math.abs(u) ** 6; return Array.from({ length: J + 1 }, (_, j) => { const a = (j / J) * (Math.PI / 2), y = 0.05 + (sheer(u) - 0.05) * (1 - Math.cos(a)) ** 0.9; return [u * (L + end * Math.sin(a) * 1.5), y + (1 - k) * 0.4, s * k * W(u) * Math.sin(a) ** 0.55]; }); });
  m.part('water', () => m.ext({ pts: ellipse(0, 0, 3.3, 1.35, 60), axis: 'y', from: -0.02, to: 0.05, bevel: 0.02, mat: { color: '#1b6fa8', gloss: 0.9 }, crease: 60 }));
  m.part('hull', () => { mesh(m, side(-1), { mat: red, ring: false }); mesh(m, side(-1, 0.96), { mat: wood, ring: false }); });
  m.part('hull', () => mesh(m, side(1, 0.96), { mat: paint('#94632c', 0.2), ring: false }));
  m.part('seats', () => { for (const [x, w] of [[-1.35, 0.42], [1.35, 0.42]]) m.box({ x: [x - 0.18, x + 0.18], y: [0.5, 0.56], z: [-w, w], bevel: 0.015, mat: wood }); m.rod([0, 0.6, -0.6], [0, 0.6, 0.6], 0.035, wood, { n: 12 }); });
  m.part('hull', () => mesh(m, side(1), { mat: red, ring: false }));
  m.part('rim', () => { for (const s of [-1, 1]) tube(m, side(s).map(r => r[J]), 0.035, wood, { n: 10 }); });
  m.part('paddle', () => { m.rod([-1.1, 0.72, 0.55], [1.0, 0.86, -0.5], 0.035, wood, { n: 12 }); m.move(at(1.0, 0.86, -0.5).multiply(turnY(27)), () => m.ext({ pts: round([[-0.05, -0.05], [0.25, -0.17], [0.8, -0.17], [0.8, 0.17], [0.25, 0.17], [-0.05, 0.05]], 0.08), axis: 'y', from: -0.02, to: 0.02, bevel: 0.01, mat: paint('#e8b63a', 0.4) })); });
  return m;
}
