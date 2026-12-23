/** A blue prize ribbon. Centimetres divided by three. */
import { Model, at, turnX } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, smooth, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.1, 1.2, 9], to: [0, -0.3, 0], fov: 21, size: 800 }, ground = false;
const blue = { color: '#1458b0', gloss: 0.35 }, pale = { color: '#2b78d0', gloss: 0.35 }, gold = paint('#d89c18', 0.8);

export function build() {
  const m = new Model(), Y = 0.42;
  m.part('tails', () => { for (const [s, z, tag] of [[1, -0.14, 'tail'], [-1, -0.1, 'tail2']]) mesh(m, Array.from({ length: 25 }, (_, i) => { const u = i / 24; return Array.from({ length: 9 }, (_, j) => { const v = j / 4 - 1, w = 0.27 + 0.05 * u, notch = u > 0.96 ? 0.2 * (1 - Math.abs(v)) : 0; return [s * (0.2 + 0.36 * u) + v * w, Y - 0.35 - 1.72 * u + notch + v * s * 0.06, z + 0.06 * Math.sin(u * 7 + s)]; }); }), { mat: s > 0 ? blue : pale, ring: false, over: s > 0 ? [] : 'tail', tag }); });
  // Pleats fold round the middle in two layers.
  const frill = (r0, r1, z, n, mat, tag, over) => mesh(m, Array.from({ length: 9 }, (_, i) => { const u = i / 8, r = r0 + (r1 - r0) * u; return Array.from({ length: n * 8 }, (_, j) => { const a = (j / (n * 8)) * 2 * Math.PI, f = Math.sin(a * n); return [r * (1 + 0.012 * f * u) * Math.cos(a), Y + r * (1 + 0.012 * f * u) * Math.sin(a), z + 0.075 * u * f - 0.1 * u * u]; }); }), { mat, both: true, over, tag });
  m.part('frill', () => { frill(0.45, 1.12, 0, 22, blue, 'big', ['tail', 'tail2']); frill(0.4, 0.86, 0.12, 18, pale, 'small', ['big', 'tail', 'tail2']); });
  const o = { over: ['big', 'small', 'tail', 'tail2'] };
  m.part('button', () => m.move(at(0, Y, 0.16).multiply(turnX(90)), () => { turned(m, smooth([[0.56, 0], [0.58, 0.05], [0.54, 0.1], [0.5, 0.1]], 10), { n: 64, mat: gold, ...o, tag: 'rim' }); turned(m, [[0.51, 0.08], [0.3, 0.1], [0.001, 0.11]], { n: 60, mat: paint('#dfe4ec', 0.4), over: [...o.over, 'rim'], tag: 'disc' }); }));
  m.part('star', () => m.ext({ pts: Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 2 * Math.PI + Math.PI / 2, r = i % 2 ? 0.15 : 0.37; return [r * Math.cos(a), Y + r * Math.sin(a)]; }), from: 0.26, to: 0.31, bevel: 0.02, mat: gold, over: [...o.over, 'rim', 'disc'] }));
  return m;
}
