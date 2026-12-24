/** A steel cooking pot of soup with two handles. Decimetres. */
import { Model, at } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube, vessel } from '../../kit/shapes.mjs';

export const view = { from: [-1.6, 4.6, 8], to: [0, 0.75, 0], fov: 23, size: 1000 };
const steel = { color: '#b4bcc8', metal: 1, gloss: 0.62 }, black = paint('#1b202b', 0.4);

export function build() {
  const m = new Model();
  m.part('handles', () => { for (const s of [-1, 1]) tube(m, smooth([[s * 1.14, 1.12, 0.3], [s * 1.4, 1.14, 0.29], [s * 1.52, 1.15, 0.12], [s * 1.52, 1.15, -0.12], [s * 1.4, 1.14, -0.29], [s * 1.14, 1.12, -0.3]], 26), 0.075, black, { up: [0, 1, 0], tag: 'handle' }); });
  m.part('pot', () => vessel(m, {
    out: smooth([[0.001, 0], [1.05, 0], [1.14, 0.03], [1.18, 0.12], [1.185, 0.5], [1.185, 1.3], [1.2, 1.37], [1.25, 1.4], [1.24, 1.43], [1.16, 1.42]], 46),
    inn: smooth([[1.12, 0.8], [1.13, 1.1], [1.155, 1.42]], 12), mat: paint('#136a78', 0.8), inside: { color: '#9aa2ae', metal: 1, gloss: 0.5 }, over: 'soup', tag: 'inside', n: 72 }));
  m.part('soup', () => m.lathe({ line: [[1.125, 1.08], [0.001, 1.082]], n: 64, mat: paint('#b8430c', 0.6), over: 'inside', tag: 'soup' }));
  m.part('vegetables', () => {
    for (const [x, z] of [[0.42, 0.3], [-0.5, -0.1], [0.1, -0.55], [-0.12, 0.62]]) m.move(at(x, 0, z), () => m.lathe({ line: [[0.17, 1.085], [0.18, 1.115], [0.15, 1.135], [0.001, 1.137]], n: 24, mat: paint('#e0780f', 0.5), on: 'soup' }));
  });
  return m;
}

export const views = {
  topics: ['cooking pot', 'cooking pots', 'soup pot', 'pot of soup'],
  whole: { says: 'A pot cooks soup on the stove.' },
  parts: {
    says: 'The metal gets hot and cooks the soup. The handles stay cooler.',
    shows: [
      { name: 'Handles', hue: 'pink', of: ['handles'], tells: 'They are for lifting the pot.', at: [1.44, 1.17, 0.27] },
      { name: 'Soup', hue: 'amber', of: ['soup', 'vegetables'], tells: 'It bubbles when it is hot.', at: [0.18, 1.21, 0.05] },
      { name: 'Pot', hue: 'blue', of: ['pot'], tells: 'It is metal and lets heat through.', at: [0.01, 0.27, 0.32] },
    ],
  },
};
