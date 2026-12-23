/** A wedge of cheese with holes. Decimetres. */
import { Model, add, circle, unit } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';

export const view = { from: [-2.4, 3.6, 7.6], to: [0, 0.5, 0], fov: 23, size: 900 };
const body = paint('#dca010', 0.3), rim = paint('#b8720a', 0.3), hole = paint('#8f5a06', 0.15), glow = paint('#efc246', 0.2);

export function build() {
  const m = new Model(), H = 0.95, tip = [1.55, 0.35], a = [-1.15, 0.75], b = [-0.75, -0.95], arc = Array.from({ length: 13 }, (_, i) => { const u = i / 12; return [a[0] + (b[0] - a[0]) * u - 0.24 * Math.sin(Math.PI * u), a[1] + (b[1] - a[1]) * u]; });
  const pts = [tip, ...[...arc].reverse()].map(([x, z]) => [x, -z]);
  m.part('cheese', () => m.ext({ pts, axis: 'y', from: 0, to: H, bevel: 0.025, mat: body, tag: 'cheese' }));
  // Holes: a dark hollow with a lit lower lip, on the long front side and on top.
  const front = unit([tip[0] - a[0], 0, tip[1] - a[1]]), n = unit([-front[2], 0, front[0]]);
  const pit = (on, nn, x, y, r) => { const ring = (k, dx, dy) => circle(r * k, 26, x + dx, y + dy).map(([u, v]) => on(u, v)); m.paint({ p: ring(1, 0, 0), n: nn, mat: glow }); m.paint({ p: ring(0.93, 0, r * 0.06), n: nn, mat: hole }); m.paint({ p: ring(0.66, r * 0.05, r * 0.2), n: nn, mat: paint('#5f3a03', 0.1), opacity: 0.8 }); };
  m.part('holes', () => {
    const F = (u, v) => add([a[0], v, a[1]], front, u), T = (u, v) => [u, H, v];
    for (const [u, v, r] of [[0.45, 0.62, 0.17], [0.95, 0.3, 0.13], [1.4, 0.66, 0.11], [1.72, 0.28, 0.14], [0.35, 0.2, 0.09], [2.2, 0.55, 0.09], [1.2, 0.78, 0.05], [2.05, 0.22, 0.05]]) pit(F, n[2] > 0 ? n : n.map(q => -q), u, v, r);
    for (const [x, z, r] of [[-0.75, 0.25, 0.16], [-0.2, -0.05, 0.12], [0.35, 0.28, 0.1], [-0.7, -0.42, 0.1], [0.85, 0.3, 0.06], [-0.2, 0.42, 0.06]]) { const ring = (k, dz) => circle(r * k, 26, x, z + dz).map(([u, v]) => T(u, v)).reverse(); m.paint({ p: ring(1, 0), n: [0, 1, 0], mat: glow }); m.paint({ p: ring(0.93, -r * 0.06), n: [0, 1, 0], mat: hole }); m.paint({ p: ring(0.66, -r * 0.2), n: [0, 1, 0], mat: paint('#5f3a03', 0.1), opacity: 0.8 }); }
    m.paint({ p: arc.map(([x, z]) => [x + 0.03, H, z]), n: [0, 1, 0], mat: rim, width: 0.05 });
  });
  return m;
}
