/** A cucumber with slices cut from it. Centimetres divided by two. */
import { Model, at, circle, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mix, smooth, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.5, 3.4, 7.8], to: [-0.02, 0.42, 0.1], fov: 25, size: 950 };
const rind = linear('#1f5c22'), light = linear('#3f8436'), flesh = paint('#b9d28a', 0.4), pale = paint('#d3e4ac', 0.4), seed = paint('#eef0cc', 0.4);

export function build() {
  const m = new Model(), R = 0.5, cut = (tag, over) => { const cap = (r, h, mat, t, o) => m.keep({ faces: [{ kind: 'cap', holes: [], n: m.dir([0, 1, 0]), p: circle(r, 44).map(([x, z]) => m.point([x, h, z])).reverse() }], mat, tag: `${tag}${t}`, over: [...over, tag, ...o.map(q => `${tag}${q}`)], noShadow: true }); cap(R * 0.93, 0, flesh, 'a', []); cap(R * 0.66, 0.002, pale, 'b', ['a']); const f = []; for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) { const a = (k / 3) * 2 * Math.PI + (i % 2 ? 0.26 : -0.26) + (Math.floor(i / 2) - 1) * 0.16, r = R * (0.3 + 0.12 * Math.floor(i / 2)), c = Math.cos(a), s = Math.sin(a); f.push({ kind: 'cap', holes: [], n: m.dir([0, 1, 0]), p: circle(1, 10).map(([x, z]) => m.point([r * c + 0.05 * x * c - 0.02 * z * s, 0.004, r * s + 0.05 * x * s + 0.02 * z * c])).reverse() }); } m.keep({ faces: f, mat: seed, tag: `${tag}c`, over: [...over, tag, `${tag}a`, `${tag}b`], noShadow: true }); };
  m.move(at(0.42, R, -0.3).multiply(turnY(14)).multiply(at(0, 0, 0, 90)), () => {
    m.part('cucumber', () => { turned(m, smooth([[0.001, -1.9], [0.2, -1.86], [0.4, -1.6], [0.49, -1.1], [0.5, 0], [0.5, 1.0]], 50), { n: 60, k: (a, y) => 1 + 0.012 * Math.sin(10 * a) + 0.008 * Math.sin(a * 23 + y * 17), mat: { color: '#1f5c22', gloss: 0.5, skin: (p) => mix(rind, light, 0.35 + 0.35 * Math.sin(p[1] * 19 + p[2] * 16) + 0.15 * Math.sin(p[0] * 5)) }, tag: 'body' }); });
    m.move(at(0, 1.0, 0), () => cut('body', []));
  });
  const all = ['body', 'bodya', 'bodyb', 'bodyc'];
  m.part('slices', () => [[-1.18, 0.05, 0.35, 0, 0], [-0.7, 0.05, 1.05, 0, 40], [-1.52, 0.13, 0.98, 10, 20]].forEach(([x, y, z, tilt, turn], i) => { const tag = `s${i}`; m.move(at(x, y, z, tilt).multiply(turnY(turn)), () => { turned(m, [[R - 0.03, -0.05], [R, -0.03], [R, 0.05], [R - 0.03, 0.07]], { n: 48, mat: { color: '#2a6b2a', gloss: 0.5 }, over: all.slice(), tag }); m.move(at(0, 0.07, 0), () => cut(tag, all.slice())); }); all.push(tag, `${tag}a`, `${tag}b`, `${tag}c`); }));
  return m;
}
export { views } from './views.mjs';
