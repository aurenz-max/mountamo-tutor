/** A wooden painter's palette with six blobs of paint and a brush lying across it. Decimetres. */
import { Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mix, smooth, tube, turned } from '../../kit/shapes.mjs';
import { at } from '../../kit/solids.mjs';

export const view = { from: [-1.0, 7.2, 5.6], to: [0, 0.05, 0.0], fov: 23, size: 1000 };
const light = linear('#c98f4e'), dark = linear('#a86f35'), metal = { color: '#b9c0ca', metal: 1, gloss: 0.7 };
const wood = { color: '#c98f4e', gloss: 0.5, skin: (p) => mix(light, dark, 0.5 + 0.5 * Math.sin(p[2] * 16 + 1.4 * Math.sin(p[0] * 2.2))) };
const BLOBS = [['#c81e1e', -1.12, 0.12], ['#ea7a0c', -0.92, 0.66], ['#f2c20c', -0.34, 0.95], ['#1f9d3a', 0.32, 0.92], ['#1c5fc4', 0.9, 0.62], ['#7a2fb8', 1.2, 0.08]];

export function build() {
  const m = new Model();
  // Seen from above: an oval with a bite out of the near side for the hand, and a hole for the thumb. y of the outline is away from the child.
  const out = smooth([[-1.5, 0.1], [-1.25, 0.85], [-0.45, 1.25], [0.45, 1.22], [1.3, 0.85], [1.6, 0.05], [1.35, -0.72], [0.75, -1.02], [0.28, -0.78], [-0.1, -0.62], [-0.5, -0.95], [-1.1, -0.8]], 90, true);
  const hole = Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * 2 * Math.PI; return [0.72 + 0.2 * Math.cos(a), -0.42 + 0.15 * Math.sin(a)]; });
  m.part('board', () => m.ext({ pts: out, holes: [hole], axis: 'y', from: 0, to: 0.12, bevel: 0.03, mat: wood, tag: 'board' }));
  m.part('paint', () => BLOBS.forEach(([color, x, y], i) => m.move(at(x, 0.12, -y), () => turned(m, [[0.25, 0.0], [0.27, 0.04], [0.23, 0.1], [0.13, 0.15], [0.05, 0.19], [0, 0.2]], { n: 40, k: (a) => 1 + 0.07 * Math.sin(3 * a + i) + 0.05 * Math.sin(4 * a + 2 * i), over: 'board', mat: { color, gloss: 0.85 } }))));
  m.part('brush', () => {
    const p = (k) => [-1.0 + 2.5 * k, 0.24 + 0.05 * k, 0.42 - 0.62 * k];
    tube(m, [0.3, 0.45, 0.7, 1].map(p), (t) => 0.06 - 0.03 * t, paint('#1d4ea0', 0.7), { up: [0, 1, 0], over: 'board' });
    tube(m, [0.17, 0.24, 0.3].map(p), 0.066, metal, { up: [0, 1, 0], over: 'board' });
    tube(m, smooth([0.0, 0.06, 0.12, 0.17].map(p), 14), (t) => 0.012 + 0.075 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.5 + 0.0), { color: '#c81e1e', gloss: 0.5 }, { up: [0, 1, 0], over: 'board' });
  });
  return m;
}

export const views = {
  topics: ['paint palette', 'mixing paint', 'mix paint', 'paint set'],
  whole: { says: 'A palette holds an artist\u2019s paints.' },
  parts: {
    says: 'Put your thumb in the hole to hold the board. Dip the brush in the paint.',
    shows: [
      { name: 'Brush', hue: 'pink', of: ['brush'], tells: 'It has soft hairs that hold paint.', at: [-0.66, 0.16, 0.27] },
      { name: 'Paints', hue: 'cyan', of: ['paint'], tells: 'They can mix to make new colors.', at: [-1.12, -0.1, -0.34] },
      { name: 'Board', hue: 'amber', of: ['board'], tells: 'It has a hole for your thumb.', at: [-0.07, 0.31, -0.24] },
    ],
  },
};
