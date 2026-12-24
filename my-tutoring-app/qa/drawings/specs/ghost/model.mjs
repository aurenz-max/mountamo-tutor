/** A friendly ghost. */
import { circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, mesh, decal, tube } from '../../kit/shapes.mjs';
import { Laid, facing, arc, ellipse } from '../../kit/laid.mjs';

export const view = facing(1.6, { up: 0.5, side: 0.8 }), ground = false;

export function build() {
  const m = new Laid(), white = { color: '#e4e9f2', gloss: 0.15, glow: 0.05 }, N = 90, S = smooth([[1.32, 0, 1], [1.22, 0.5, 0.75], [1.1, 1.2, 0.35], [1.05, 1.9, 0.05], [0.98, 2.5, 0], [0.75, 3.0, 0], [0.4, 3.26, 0], [0.001, 3.34, 0]], 44);
  m.part('arms', () => { for (const s of [-1, 1]) tube(m, smooth([[s * 0.8, 1.7, 0.1], [s * 1.35, 1.85, 0.25], [s * 1.75, 2.3, 0.35]], 14), (t) => 0.32 - 0.12 * t, white, { n: 24 }); });
  m.part('body', () => mesh(m, S.map(([r, y, w]) => Array.from({ length: N }, (_, j) => { const a = (j / N) * 2 * Math.PI, k = r * (1 + 0.1 * w * Math.sin(7 * a)); return [k * Math.cos(a) + 0.15 * (1 - y / 3) ** 2, y + 0.16 * w * Math.sin(7 * a + 1.2), 0.85 * k * Math.sin(a)]; })), { mat: white }));
  const R = (y) => { const k = S.findIndex(q => q[1] >= y); return S[k][0]; }, on = (u, v) => [u, v, 0.85 * R(v) * Math.sqrt(Math.max(0, 1 - (u / R(v)) ** 2)) + 0.015], ink = paint('#1b2230', 0.6);
  m.part('face', () => { for (const s of [-1, 1]) { decal(m, ellipse(s * 0.33, 2.42, 0.14, 0.21, 26), [s * 0.33, 2.42], on, ink, { noShadow: true }); decal(m, circle(0.05, 14, s * 0.33 - 0.04, 2.5), [s * 0.33 - 0.04, 2.5], (u, v) => { const p = on(u, v); p[2] += 0.02; return p; }, { color: '#ffffff', glow: 0.5, gloss: 0 }, { noShadow: true }); decal(m, ellipse(s * 0.6, 2.08, 0.14, 0.08, 20), [s * 0.6, 2.08], on, paint('#e79aa8', 0.1), { noShadow: true }); } const mouth = [...arc(0, 2.06, 0.27, 180, 360, 16, 0.3), [0.27, 2.06]]; decal(m, mouth, [0, 1.95], on, paint('#5a1c2c', 0.4), { noShadow: true }); });
  return m;
}
