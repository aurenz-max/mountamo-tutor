/** Three sweets in twisted wrappers. Centimetres. */
import { Model, at, dot, sub, turnY } from '../../kit/solids.mjs';
import { linear, mesh, mix, smooth, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.2, 4.8, 7.0], to: [0.02, 0.28, 0.02], fov: 24, size: 700 };

export function build() {
  const m = new Model(), sweet = (x, z, turn, a, b, id, over) => m.move(at(x, 0.4, z).multiply(turnY(turn)).multiply(at(0, 0, 0, 90)), () => {
    // The stripes wind round the sweet, measured from its own middle.
    const A = linear(a), B = linear(b), o = m.point([0, 0, 0]), ax = m.dir([0, 1, 0]), u = m.dir([1, 0, 0]), v = m.dir([0, 0, 1]);
    const striped = { color: a, gloss: 0.8, skin: (p) => { const d = sub(p, o); return mix(A, B, Math.sin(Math.atan2(dot(d, v), dot(d, u)) * 4 + dot(d, ax) * 5) * 6 + 0.5); } };
    // The ends of the wrapper fan out in pleats.
    const fan = (s) => mesh(m, Array.from({ length: 7 }, (_, i) => { const q = i / 6, r = 0.09 + 0.36 * q ** 1.3; return Array.from({ length: 54 }, (_, j) => { const w = (j / 54) * 2 * Math.PI, e = 1 + 0.22 * q * Math.sin(7 * w); return [Math.max(-0.38, r * e * Math.cos(w) * 0.8), s * (0.52 + 0.42 * q + 0.05 * q * Math.cos(7 * w)), r * e * Math.sin(w)]; }); }), { mat: { color: a, gloss: 0.7 }, both: true, over, tag: id });
    m.part('ends', () => { fan(1); fan(-1); });
    m.part('sweet', () => turned(m, smooth([[0.08, -0.54], [0.12, -0.5], [0.3, -0.42], [0.39, -0.22], [0.4, 0], [0.39, 0.22], [0.3, 0.42], [0.12, 0.5], [0.08, 0.54]], 28), { n: 56, mat: striped, over: [...over, id], tag: `${id}s` }));
  });
  sweet(-0.62, -0.62, 24, '#c4141e', '#e8e4dc', 'a', []);
  sweet(0.85, -0.18, -32, '#1f74c8', '#e8e4dc', 'b', ['a', 'as']);
  sweet(-0.35, 0.72, -6, '#d99a06', '#c4141e', 'c', ['a', 'as', 'b', 'bs']);
  return m;
}
