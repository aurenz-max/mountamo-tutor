/** An electric desk fan with blue blades that spin behind a wire guard. Decimetres. */
import { Model, at, circle, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { smooth, mesh, tube } from '../../kit/shapes.mjs';

export const view = { from: [-3.2, 3.0, 9], to: [0, 1.75, 0.1], fov: 26, size: 1000 };
const white = paint('#d5dbe4', 0.6), blade = paint('#2f8fd8', 0.65), wire = { color: '#c9d1dc', metal: 1, gloss: 0.8 }, C = 2.35, R = 1.25;

export function build(t = 0) {
  const m = new Model(), ring = (r, z, n = 48) => circle(r, n).map(([x, y]) => [x, C + y, z]), hoop = (r, z, w, o) => tube(m, ring(r, z), w, wire, { loop: true, n: 8, ...o });
  m.part('base', () => {
    m.lathe({ line: smooth([[0.95, 0], [0.97, 0.06], [0.9, 0.13], [0.6, 0.2], [0.3, 0.26], [0.16, 0.36]], 18), n: 56, mat: white, tag: 'base' });
    m.rod([0, 0.3, -0.12], [0, C - 0.25, -0.12], 0.095, M.chrome, { n: 24, over: 'base', tag: 'pole' });
    for (const [i, c] of ['#1f6fd6', '#94a3b8', '#94a3b8'].entries()) m.rod([-0.3 + i * 0.3, 0.13, 0.62], [-0.3 + i * 0.3, 0.24, 0.66], 0.075, paint(c, 0.6), { n: 20, bevel: 0.02, over: 'base' });
  });
  m.part('motor', () => { m.rod([0, C, -0.85], [0, C, -0.12], 0.36, white, { n: 36, bevel: 0.1, over: 'pole', tag: 'motor' }); });
  const spokes = (z0, z1, tag, over) => { for (let i = 0; i < 28; i++) { const a = (i / 28) * 2 * Math.PI, p = (r, z) => [r * Math.cos(a), C + r * Math.sin(a), z]; m.hose({ pts: [p(0.24, z1), p(0.7, z1), p(1.08, z0 + (z1 - z0) * 0.72), p(R, z0)], r: 0.014, mat: wire, over, tag, noShadow: true }); } };
  m.part('guard', () => { spokes(0.06, -0.22, 'back', 'motor'); });
  m.part('blades', () => m.move(at(0, C, 0, -120 * t), () => {
    for (let i = 0; i < 3; i++) m.move(at(0, 0, 0, i * 120), () => m.ext({ pts: round([[0.1, -0.12], [0.5, -0.36], [1.0, -0.42], [1.13, -0.02], [0.92, 0.36], [0.45, 0.24], [0.1, 0.12]], [0, 0.3, 0.3, 0.3, 0.3, 0.3, 0]), from: 0.08, to: 0.12, bevel: 0.012, mat: blade, over: 'back', tag: 'blade', loop: 9 }));
  }));
  m.part('guard', () => {
    m.rod([0, C, 0.13], [0, C, 0.26], 0.2, paint('#1c4f8f', 0.7), { n: 32, bevel: 0.05, over: 'blade' });
    spokes(0.1, 0.42, 'front', 'blade');
    hoop(R, 0.08, 0.04, { over: 'blade' }); hoop(0.75, 0.42, 0.014, { over: 'front' });
    m.rod([0, C, 0.4], [0, C, 0.47], 0.27, white, { n: 36, bevel: 0.03, over: 'front' });
  });
  return m;
}
export const motion = { seconds: 9, frames: 9, build: (t) => build(t * 9) };
