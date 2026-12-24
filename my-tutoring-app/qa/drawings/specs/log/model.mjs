/** A cut log with bark and growth rings. Decimetres. */
import { Model, turnY } from '../../kit/solids.mjs';
import { linear, mesh, mix } from '../../kit/shapes.mjs';

export const view = { from: [-3.6, 2.8, 6.8], to: [0, 0.6, 0], fov: 25, size: 1000 };
const bark = linear('#5a3d26'), deep = linear('#22150c'), pale = linear('#c89a62'), ring = linear('#8f6032');

export function build() {
  const m = new Model(), N = 110, L = 1.7, wob = (a) => 1 + 0.03 * Math.sin(3 * a + 1) + 0.02 * Math.sin(5 * a);
  const rough = (a, x) => 0.03 * Math.abs(Math.sin(a * 13 + 0.7 * Math.sin(x * 3) + 0.5 * Math.sin(x * 7 + a * 2))) ** 0.6;
  const skin = (r, x, a) => [x, 0.62 + r * wob(a) * Math.cos(a), r * wob(a) * Math.sin(a)];
  m.move(turnY(24), () => {
    m.part('bark', () => mesh(m, Array.from({ length: 41 }, (_, i) => { const x = -L + (2 * L * i) / 40; return Array.from({ length: N }, (_, j) => { const a = (j / N) * 2 * Math.PI; return skin(0.57 + rough(a, x), x, a); }); }), { mat: { color: '#5a3d26', gloss: 0.08 }, tag: 'bark' }));
    // The groove between two ridges is dark.
    m.solids.at(-1).mat = { color: '#5a3d26', gloss: 0.08, skin: (p) => { const q = new Array(3); const c = Math.cos((24 * Math.PI) / 180), s = Math.sin((24 * Math.PI) / 180); q[0] = p[0] * c - p[2] * s; q[2] = p[0] * s + p[2] * c; const a = Math.atan2(q[2], p[1] - 0.62), k = Math.abs(Math.sin(a * 13 + 0.7 * Math.sin(q[0] * 3) + 0.5 * Math.sin(q[0] * 7 + a * 2))); return mix(deep, bark, 0.15 + k * 1.3); } };
    m.part('end', () => {
      const flat = (r0, r1, n, x, mat, tag, over) => mesh(m, Array.from({ length: n + 1 }, (_, i) => { const r = r0 + ((r1 - r0) * i) / n; return Array.from({ length: 72 }, (_, j) => skin(Math.max(1e-3, r), x, (j / 72) * 2 * Math.PI)); }), { mat, both: true, tag, over });
      flat(0.5, 0.6, 3, -L, { color: '#3d2817', gloss: 0.05 }, 'rim', 'bark');
      flat(0.001, 0.555, 60, -L - 0.004, { color: '#c89a62', gloss: 0.15, skin: (p) => { const c = Math.cos((24 * Math.PI) / 180), s = Math.sin((24 * Math.PI) / 180), z = p[0] * s + p[2] * c, y = p[1] - 0.62, r = Math.hypot(y, z) / wob(Math.atan2(z, y)), h = 0.5 + 0.5 * Math.sin(r * 68); return mix(pale, ring, h ** 3 * 0.8 + (r < 0.05 ? 0.5 : 0)); } }, 'end', ['bark', 'rim']);
    });
    m.part('knot', () => mesh(m, Array.from({ length: 7 }, (_, i) => Array.from({ length: 24 }, (_, j) => { const a = (j / 24) * 2 * Math.PI, r = 0.17 - 0.012 * i; return [0.5 + r * Math.cos(a) * 1.05, 0.95 + 0.055 * i + 0.1 * Math.sin(a) * -0.7, 0.36 + 0.055 * i + r * Math.sin(a) * 0.72]; })), { mat: { color: '#5a3d26', gloss: 0.08 }, over: 'bark', tag: 'knot' }));
    m.part('knot', () => mesh(m, Array.from({ length: 13 }, (_, i) => Array.from({ length: 24 }, (_, j) => { const a = (j / 24) * 2 * Math.PI, r = Math.max(1e-3, (0.098 * i) / 12); return [0.5 + r * Math.cos(a) * 1.05, 1.28 - r * 0.7 * Math.sin(a), 0.69 + r * Math.sin(a) * 0.72]; })), { mat: { color: '#c89a62', gloss: 0.15 }, both: true, over: 'knot' }));
  });
  return m;
}
export { views } from './views.mjs';
