/** A ripe banana. Decimetres. */
import { Model, at, circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { decal, linear, mesh, mix, smooth } from '../../kit/shapes.mjs';

export const view = { from: [-0.6, 3.6, 7.6], to: [0, 0.62, 0], fov: 24, size: 1000 };
const skinC = linear('#d9a406'), green = linear('#a8a01c'), brown = linear('#3b2712');

export function build() {
  const m = new Model(), N = 60, S = 70, pts = [], rad = [];
  // The middle line is part of a circle; the fruit is thickest a little past the middle and has a stalk at one end.
  for (let i = 0; i <= S; i++) { const t = i / S, a = (205 + 128 * t) * (Math.PI / 180); pts.push([1.62 * Math.cos(a) + 0.02, 1.62 * Math.sin(a) + 1.98, 0.25 * Math.sin(Math.PI * t)]); }
  const R = smooth([[0.06], [0.07], [0.2], [0.33], [0.37], [0.385], [0.375], [0.33], [0.22], [0.1], [0.085], [0.085], [0.095]], S).map(q => q[0]); rad.push(...R);
  const a0 = pts[0], a1 = pts[S], far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  const grid = pts.map((p, i) => { const q = pts[Math.min(S, i + 1)], o = pts[Math.max(0, i - 1)], L = Math.hypot(q[0] - o[0], q[1] - o[1]), n = [-(q[1] - o[1]) / L, (q[0] - o[0]) / L];
    return Array.from({ length: N }, (_, j) => { const w = (j / N) * 2 * Math.PI, r = rad[i] * (1 + 0.055 * Math.cos(5 * w + 0.6)) * (i === 0 || i === S ? 0.02 : 1); return [p[0] + n[0] * r * Math.cos(w), p[1] + n[1] * r * Math.cos(w), p[2] + r * Math.sin(w)]; }); });
  m.part('banana', () => {
    mesh(m, grid, { mat: { color: '#d9a406', gloss: 0.38, skin: (p) => { const e = far(p, a0), s = far(p, a1); return mix(mix(mix(skinC, green, 0.75 - (s - 0.25) * 1.3), brown, (0.2 - e) * 9), brown, (0.1 - s) * 14); } }, tag: 'banana' });
    // A few sugar spots.
    [[30, 0.9, 0.05], [38, 1.3, 0.035], [45, 0.6, 0.04], [24, 1.5, 0.03], [52, 1.2, 0.035], [34, 1.9, 0.028]].forEach(([i, w, r]) => decal(m, circle(r, 14).map(([x, y]) => [x * 1.6, y]), [0, 0], (u, v) => { const k = i + (u * S) / 3.6, f = Math.floor(k), g = grid[f], h = grid[f + 1], q = ((w + v / 0.38) / (2 * Math.PI)) * N, j = Math.floor(q), z = k - f, y = q - j, mixp = (a, b, t) => a.map((c, d) => c + (b[d] - c) * t), c = mixp(mixp(g[j % N], g[(j + 1) % N], y), mixp(h[j % N], h[(j + 1) % N], y), z), o = pts[f]; return c.map((e, d) => e + (e - o[d]) * 0.012); }, paint('#7a5210', 0.2), { over: 'banana', noShadow: true }));
  });
  return m;
}
export { views } from './views.mjs';
