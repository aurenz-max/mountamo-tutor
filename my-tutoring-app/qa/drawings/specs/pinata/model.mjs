/** A donkey piñata covered in rows of cut paper, on a rope. It swings. Decimetres. */
import { at } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, oval, smooth, tube } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-3.2, 1.2, 10.5], to: [-0.1, 0.55, 0], fov: 24, size: 950 }, ground = false;
const C = ['#e0307a', '#f2c12c', '#1ca0b4', '#7b3fc0', '#f07a1c', '#35a852'].map(c => paint(c, 0.05)), black = paint('#141821', 0.5), white = paint('#f1f1ee', 0.2);

export function build(t) {
  const m = new Laid(), s = t === undefined ? 0 : 8 * Math.sin(2 * Math.PI * t);
  // Rows of fringed paper from (x0) to (x1) round a body: each row's edge hangs in little cuts.
  const fringe = (path, r, first) => { const n = path.length - 1; for (let i = 0; i < n; i++) { const a = path[i], b = path[i + 1], ra = r(i / n), rb = r((i + 1) / n), d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d), u = [d[0] / l, d[1] / l], v = [-u[1], u[0]], J = 40; mesh(m, [0, 0.5, 1, 1.35].map((q, k) => Array.from({ length: J }, (_, j) => { const w = (j / J) * 6.28318, k2 = ra + (rb - ra) * Math.min(1, q) + (k === 3 ? 0.03 + (j % 2 ? 0.05 : 0) : 0), e = k === 3 && j % 2 ? 0.8 : q; return [a[0] + d[0] * e + v[0] * k2 * Math.cos(w), a[1] + d[1] * e + v[1] * k2 * Math.cos(w), k2 * 0.86 * Math.sin(w) + (a[2] ?? 0)]; })), { mat: C[(i + first) % 6], both: true }); } };
  m.move(at(0, 3.1, 0, s), () => m.move(at(0, -3.1, 0), () => {
    const leg = (x, z, f) => { fringe([[x, -0.05, z], [x, -0.33, z], [x, -0.61, z], [x, -0.89, z], [x, -1.17, z]], () => 0.24, f); m.ext({ pts: Array.from({ length: 24 }, (_, i) => [x + 0.26 * Math.cos(i / 24 * 6.283), -z + 0.24 * Math.sin(i / 24 * 6.283)]), axis: 'y', from: -1.36, to: -1.2, bevel: 0.03, mat: black }); };
    m.part('rope', () => m.hose({ pts: [[0, 3.1, 0], [0, 1.2, 0]], r: 0.04, mat: paint('#c9a66b', 0.05) }));
    m.part('legs', () => { leg(-0.72, -0.36, 2); leg(0.82, -0.36, 5); });
    m.part('tail', () => { fringe([[1.15, 0.75, 0], [1.4, 0.55, 0], [1.52, 0.25, 0], [1.56, -0.05, 0]], (u) => 0.1 + 0.05 * u, 1); });
    m.part('body', () => fringe([[-1.12, 0.5, 0], [-0.82, 0.5, 0], [-0.52, 0.5, 0], [-0.22, 0.5, 0], [0.08, 0.5, 0], [0.38, 0.5, 0], [0.68, 0.5, 0], [0.98, 0.5, 0], [1.22, 0.5, 0]], (u) => 0.72 * Math.sqrt(Math.max(0.12, 1 - Math.abs(2 * u - 1) ** 3.4)), 0));
    m.part('legs', () => { leg(-0.72, 0.42, 4); leg(0.82, 0.42, 1); });
    m.part('ears', () => { mesh(m, Array.from({ length: 9 }, (_, i) => { const u = i / 8, w = 0.14 * Math.sin(Math.PI * (0.18 + 0.78 * u)); return Array.from({ length: 12 }, (_, j) => { const a = (j / 12) * 6.283; return [-1.22 + 0.12 * u + w * Math.cos(a), 1.72 + 0.72 * u, -0.22 + w * 0.5 * Math.sin(a)]; }); }), { mat: C[3] }); });
    m.part('neck', () => fringe([[-1.62, 1.95, 0], [-1.42, 1.62, 0], [-1.2, 1.3, 0], [-1.0, 0.98, 0], [-0.8, 0.66, 0]].slice(1), (u) => 0.36 + 0.16 * u, 3));
    m.part('head', () => { fringe([[-1.0, 1.72, 0], [-1.26, 1.62, 0], [-1.52, 1.5, 0], [-1.78, 1.36, 0], [-2.04, 1.22, 0]], (u) => 0.42 - 0.13 * u, 4); oval(m, [-2.12, 1.18, 0], [0.24, 0.27, 0.27], white, { n: 32, rows: 16 }); for (const [x, y, z, r] of [[-2.22, 1.26, 0.2, 0.035], [-2.0, 1.08, 0.24, 0.0]]) if (r) m.ball({ at: [x, y, z], r, mat: black }); oval(m, [-1.5, 1.66, 0.33], [0.12, 0.13, 0.05], white, { n: 24, rows: 12 }); m.ball({ at: [-1.52, 1.65, 0.37], r: 0.06, mat: black }); });
    m.part('ears', () => { mesh(m, Array.from({ length: 9 }, (_, i) => { const u = i / 8, w = 0.15 * Math.sin(Math.PI * (0.18 + 0.78 * u)); return Array.from({ length: 12 }, (_, j) => { const a = (j / 12) * 6.283; return [-1.1 + 0.16 * u + w * Math.cos(a), 1.76 + 0.74 * u, 0.22 + w * 0.5 * Math.sin(a)]; }); }), { mat: C[0] }); });
  }));
  return m;
}
export const motion = { seconds: 2.6, frames: 20, build, slip: 4 };
