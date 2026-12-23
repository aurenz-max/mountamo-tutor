/** A red yo-yo on its string. Centimetres times three. */
import { Model, at, circle, rad, turnX } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, turned } from '../../kit/shapes.mjs';

export const view = { from: [-6.0, 2.5, 6.0], to: [0.05, 1.7, 0], fov: 25, size: 760 }, ground = false;
const red = paint('#c4141e', 0.75), yellow = paint('#dca407', 0.6), steel = { color: '#aab4c0', metal: 1, gloss: 0.7 }, string = paint('#d8d3c4', 0.05);

export function build(t = 0) {
  const m = new Model(), drop = 0.5 - 0.5 * Math.cos(2 * Math.PI * t), y = 0.92 + 1.05 * (1 - drop), spin = 720 * (1 - drop), R = 0.86;
  m.part('string', () => { m.hose({ pts: circle(0.13, 26).map(([a, b]) => [a, 3.62 + b, 0]).concat([[0.13, 3.62, 0]]), r: 0.03, mat: string }); m.rod([0, y, 0], [0, 3.49, 0], 0.03, string, { over: 'back', tag: 'string', n: 10 }); });
  // Two round halves on one short axle; the string runs down between them.
  const half = (s, over) => m.move(at(0, y, 0).multiply(turnX(90 * s)), () => { const tag = s > 0 ? 'front' : 'back'; turned(m, smooth([[0.001, 0.07], [R * 0.6, 0.08], [R, 0.2], [R * 1.0, 0.27], [R * 0.93, 0.38], [R * 0.75, 0.44], [0.001, 0.45]], 34), { n: 72, mat: red, over, tag }); if (s > 0) { const disc = (r, h, mat, tg, ov) => m.keep({ faces: [{ kind: 'cap', holes: [], n: m.dir([0, 1, 0]), p: r.map(([a, b]) => m.point([a, h, b])).reverse() }], mat, over: ov, tag: tg, noShadow: true }); disc(circle(0.6, 60), 0.455, yellow, 'ring', [tag]); const star = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 2 * Math.PI + rad(spin), r = i % 2 ? 0.22 : 0.5; return [r * Math.cos(a), r * Math.sin(a)]; }); disc(star, 0.459, red, 'star', ['ring', tag]); m.lathe({ line: [[0.09, 0.44], [0.09, 0.48], [0.05, 0.51]], n: 24, mat: steel, over: ['star', 'ring', tag] }); } });
  m.part('back', () => half(-1, []));
  m.part('axle', () => m.move(at(0, y, 0).multiply(turnX(90)), () => m.lathe({ line: [[0.5, -0.07], [0.5, 0.07]], n: 24, mat: string, over: ['back', 'string'], tag: 'axle' })));
  m.part('front', () => half(1, ['back', 'axle', 'string']));
  return m;
}
export const motion = { seconds: 2.4, frames: 24, build };
