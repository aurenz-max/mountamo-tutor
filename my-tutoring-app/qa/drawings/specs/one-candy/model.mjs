/** One sweet in a twisted wrapper. */
import { at, sub, dot } from '../../kit/solids.mjs';
import { smooth, mesh, turned, linear, mix } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 1.6, side: 0.9 }), ground = false;

export function build() {
  const m = new Laid(), A = linear('#cc1f4a'), B = linear('#f0e6e4');
  m.move(at(0, 0, 0, 62), () => {
    const o = m.point([0, 0, 0]), ax = m.dir([0, 1, 0]), u = m.dir([1, 0, 0]), v = m.dir([0, 0, 1]), S = 2.1, striped = { color: '#cc1f4a', gloss: 0.8, skin: (p) => { const d = sub(p, o); return mix(A, B, Math.sin(Math.atan2(dot(d, v), dot(d, u)) * 4 + dot(d, ax) * 2.4) * 6 + 0.5); } };
    const fan = (s) => mesh(m, Array.from({ length: 9 }, (_, i) => { const q = i / 8, r = 0.17 + 0.62 * q ** 1.2; return Array.from({ length: 72 }, (_, j) => { const w = (j / 72) * 2 * Math.PI, e = 1 + 0.2 * q * Math.sin(9 * w); return [r * e * Math.cos(w) * 0.95, s * (1.05 + 0.85 * q + 0.08 * q * Math.cos(9 * w)), r * e * Math.sin(w) * 0.6]; }); }), { mat: { color: '#d62a55', gloss: 0.6 }, both: true });
    m.part('ends', () => { fan(1); fan(-1); });
    m.part('sweet', () => turned(m, smooth([[0.15, -1.12], [0.25, -1.05], [0.62, -0.86], [0.82, -0.45], [0.84, 0], [0.82, 0.45], [0.62, 0.86], [0.25, 1.05], [0.15, 1.12]], 40), { n: 72, mat: striped }));
  });
  return m;
}
