/** A speedboat going left, its nose up out of the water. */
import { at, circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { smooth, mesh, tube } from '../../kit/shapes.mjs';
import { Laid, ellipse } from '../../kit/laid.mjs';

export const view = { from: [-5, 4.6, 12.5], to: [0.1, 0.72, 0], fov: 24, size: 1000 };

/** It skims along: the nose bounces, and the spray and the wake run back past it. */
export function build(t = 0) {
  const w = 2 * Math.PI * t, bob = (k, p) => Math.sin(k * w + p) - Math.sin(p);
  const m = new Laid(), W = 0.78, red = paint('#d0222c', 0.75), white = paint('#e6ebf1', 0.6), sea = paint('#1c78b8', 0.8), foam = { color: '#eaf4fa', gloss: 0.1, glow: 0.45 };
  m.part('water', () => { m.ext({ pts: ellipse(0.35, 0, 3.4, 1.65, 80), axis: 'y', from: 0, to: 0.08, bevel: 0.03, mat: sea, crease: 60 }); });
  m.part('wake', () => { for (const [z0, z1, r] of [[-0.55, -1.15, 0.045], [0.55, 1.15, 0.06], [-0.2, -0.45, 0.04], [0.2, 0.5, 0.045]]) m.hose({ pts: Array.from({ length: 15 }, (_, i) => { const u = i / 14; return [1.9 + 1.5 * u, 0.1, (z0 + (z1 - z0) * u) * (1 - 0.35 * u * u) + 0.04 * u * bob(3, z0 * 5 - 9 * u)]; }), r, mat: foam, noShadow: true }); });
  m.move(at(0.4, 0.12 + 0.03 * bob(2, 0.6), 0, -7 - 1.6 * bob(2, 0)), () => {
    const plan = (k, tip) => [[2.0, -W * k], [2.0, W * k], [-0.3, W * k], [-1.4, W * k * 0.66], [tip, 0], [-1.4, -W * k * 0.66], [-0.3, -W * k]], ring = (y, k, tip) => smooth(plan(k, tip), 70, true).map(([x, z]) => [x, y, z]), top = (p) => ({ kind: 'cap', holes: [], n: m.dir([0, 1, 0]), p: p.map(q => m.point(q)) });
    m.part('motor', () => { m.box({ x: [2.05, 2.5], y: [0.35, 1.05], z: [-0.24, 0.24], r: 0.12, bevel: 0.06, mat: paint('#2b3446', 0.6) }); m.box({ x: [2.15, 2.35], y: [-0.2, 0.4], z: [-0.09, 0.09], bevel: 0.03, mat: M.steel }); });
    m.part('hull', () => { mesh(m, [ring(-0.1, 0.72, -1.9), ring(0.2, 0.92, -2.15), ring(0.42, 1, -2.3)], { mat: white, both: true }); mesh(m, [ring(0.42, 1, -2.3), ring(0.78, 1.04, -2.55)], { mat: red, both: true }); m.keep({ faces: [top(ring(0.78, 1.04, -2.55))], mat: white }); });
    m.part('seats', () => { m.keep({ faces: [top(round(rect(-0.15, -0.58, 1.75, 0.58), 0.12).map(([x, z]) => [x, 0.795, -z]))], mat: paint('#6b4a34', 0.2), noShadow: true }); for (const [x, w] of [[1.35, 0.52], [0.62, 0.52]]) for (const z of [-0.3, 0.3]) { m.box({ x: [x - 0.38, x], y: [0.78, 0.98], z: [z - 0.24, z + 0.24], r: 0.06, bevel: 0.05, mat: paint('#e9edf2', 0.4) }); m.move(at(x, 0.8, z, -12), () => m.box({ x: [-0.04, 0.12], y: [0, w], z: [-0.24, 0.24], r: 0.06, bevel: 0.05, mat: paint('#1d3f78', 0.4) })); } tube(m, circle(0.15, 24).map(([a, c]) => [0.1 + c * 0.35, 1.08 + c * 0.9, 0.3 + a]), 0.025, M.black, { n: 10, loop: true, up: [1, 0, 0] }); });
    m.part('windshield', () => { mesh(m, Array.from({ length: 21 }, (_, i) => { const a = (i / 20 - 0.5) * Math.PI * 0.98, x = 0.1 - 0.5 * Math.cos(a), z = 0.64 * Math.sin(a); return [[x, 0.79, z], [x + 0.32, 1.3, z * 0.88]]; }), { mat: { color: '#62b2d8', gloss: 0.95 }, ring: false }); tube(m, Array.from({ length: 21 }, (_, i) => { const a = (i / 20 - 0.5) * Math.PI * 0.98; return [0.42 - 0.5 * Math.cos(a), 1.3, 0.56 * Math.sin(a)]; }), 0.03, M.chrome, { n: 10, up: [0, 1, 0] }); });
  });
  m.part('spray', () => { mesh(m, Array.from({ length: 31 }, (_, i) => { const u = i / 30, x = -1.15 + 3.9 * u, h = 0.42 * Math.sin(Math.PI * (0.08 + 0.9 * u ** 0.6)) * (1 + 0.22 * Math.sin(u * 40 - 4 * w)); return [[x, 0.09, 0.62 + 0.42 * u ** 0.5], [x + 0.12, 0.09 + h * 0.75, 0.82 + 0.45 * u ** 0.5], [x + 0.3, 0.09 + h * 0.6, 1.0 + 0.4 * u ** 0.5], [x + 0.2, 0.09, 1.02 + 0.32 * u ** 0.5]]; }), { mat: foam, ring: false }); });
  return m;
}
export const motion = { seconds: 3, frames: 36, build };
