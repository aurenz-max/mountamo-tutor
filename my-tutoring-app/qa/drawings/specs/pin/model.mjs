/** A red push pin standing on its point, leaning. Centimetres. */
import { Model, at } from '../../kit/solids.mjs';
import { smooth, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.6, 2.4, 7.6], to: [-0.1, 1.05, 0], fov: 23, size: 1000 };
const red = { color: '#c00d1c', gloss: 0.8 };

export function build() {
  const m = new Model();
  m.move(at(-0.75, 0.04, 0, -32), () => {
    m.part('point', () => turned(m, [[0.001, 0], [0.018, 0.06], [0.04, 0.16], [0.042, 0.5], [0.042, 0.98]], { n: 24, mat: { color: '#c3cad4', metal: 1, gloss: 0.8 }, tag: 'point' }));
    m.part('handle', () => turned(m, smooth([[0.001, 0.93], [0.42, 0.93], [0.52, 0.98], [0.53, 1.07], [0.42, 1.15], [0.27, 1.24], [0.23, 1.45], [0.23, 1.75], [0.28, 1.95], [0.42, 2.03], [0.5, 2.1], [0.5, 2.19], [0.42, 2.25], [0.001, 2.27]], 90), { mat: red, over: 'point' }));
  });
  return m;
}

export const views = {
  topics: ['push pin', 'push pins', 'pushpin', 'pushpins', 'thumbtack', 'thumbtacks'],
  whole: { says: 'A pin holds paper on a board.' },
  parts: {
    says: 'Push the handle. The thin point goes into the board.',
    shows: [
      { name: 'Handle', hue: 'amber', of: ['handle'], tells: 'It is wide, so pushing is easy.', at: [0.33, 1.74, -0.02] },
      { name: 'Point', hue: 'pink', of: ['point'], tells: 'It is thin and sharp.', at: [-0.61, 0.27, 0] },
    ],
  },
};
