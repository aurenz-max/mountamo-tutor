/** A string mop standing on the floor with its wooden handle leaning. Decimetres. */
import { Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';

export const view = { from: [-2, 3.6, 9], to: [0.25, 1.75, 0], fov: 25, size: 1000 };
const strings = [paint('#d9dde4', 0.1), paint('#c3cad4', 0.1), paint('#e8eaee', 0.1)], wood = paint('#b57b3f', 0.45), blue = paint('#1a62b8', 0.6);

/** `t` sways the handle and drags the strings after it. */
export function build(t = 0) {
  const m = new Model(), rnd = dice(11), w = 2 * Math.PI * t, push = 0.42 * Math.sin(w), lag = 0.3 * Math.sin(w - 0.9), foot = [push, 0.72, 0], top = [1.15 + push * 0.35, 3.75, -0.5];
  const d = top.map((v, i) => v - foot[i]), p = (k) => foot.map((v, i) => v + d[i] * k);
  const list = [];
  for (let i = 0; i < 110; i++) { const a = rnd() * 2 * Math.PI, far = 0.55 + 0.45 * rnd(); list.push([a, far, 0.9 * far + 0.12 * rnd(), rnd()]); }
  list.sort((a, b) => Math.sin(a[0]) * a[1] - Math.sin(b[0]) * b[1]);
  m.part('strings', () => list.forEach(([a, far, len, q], i) => {
    const c = Math.cos(a), s = Math.sin(a), r0 = 0.17, bend = (k) => (lag - push) * k * k * 0.8;
    m.hose({ pts: [[push + c * r0, 0.72, s * r0 * 0.7], [push + c * (0.2 + 0.32 * len) + bend(0.4), 0.55 - 0.1 * q, s * (0.15 + 0.3 * len)], [push + c * 0.72 * len + bend(0.75), 0.18 + 0.04 * q, s * 0.62 * len], [push + c * (1.06 * len) + bend(1), 0.06, s * (0.9 * len)]], r: 0.055, mat: strings[i % 3], tag: `s${i}`, over: i ? `s${i - 1}` : undefined });
  }));
  m.part('head', () => tube(m, [p(-0.02), p(0.03), p(0.06), p(0.09), p(0.12)], (k) => 0.25 - 0.13 * k * k, blue, { n: 28, over: list.map((_, i) => `s${i}`), tag: 'head' }));
  m.part('handle', () => tube(m, [p(0.1), p(0.4), p(0.7), p(1)], 0.075, wood, { n: 20, over: 'head' }));
  return m;
}
export const motion = { seconds: 2.6, frames: 24, build };

export const views = {
  topics: ['a mop', 'mops', 'mopping'],
  whole: { says: 'A mop washes the floor.' },
  parts: {
    says: 'The strings soak up water. Push the handle to wash the floor.',
    shows: [
      { name: 'Handle', hue: 'amber', of: ['handle'], tells: 'It is long, so you don\u2019t bend down.', at: [0.14, 1.01, -0.12] },
      { name: 'Head', hue: 'pink', of: ['head'], tells: 'It holds the strings together.', at: [-0.01, 0.69, 0] },
      { name: 'Strings', hue: 'cyan', of: ['strings'], tells: 'They soak up the water.', at: [-0.43, 0.07, -0.09] },
    ],
  },
};
