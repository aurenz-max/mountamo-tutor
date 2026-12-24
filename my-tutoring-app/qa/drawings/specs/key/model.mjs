/** An old brass door key lying on a table. Decimetres times three. */
import { Model, at, circle, round, turnX, turnY } from '../../kit/solids.mjs';
import { mesh, smooth, tube } from '../../kit/shapes.mjs';

export const view = { from: [-1.4, 6.4, 5.6], to: [0, 0.1, 0], fov: 24, size: 1000 };
const brass = { color: '#d8a344', metal: 0.85, gloss: 0.66 };

export function build() {
  const m = new Model();
  m.move(at(0, 0.16, 0).multiply(turnY(28)).multiply(turnX(-90)), () => {
    m.part('bit', () => {
      m.ext({ pts: round([[0.86, -0.1], [1.34, -0.1], [1.34, -0.62], [1.2, -0.62], [1.2, -0.44], [1.1, -0.44], [1.1, -0.62], [0.96, -0.62], [0.96, -0.36], [0.86, -0.36]], 0.02, 2), from: -0.06, to: 0.06, bevel: 0.02, mat: brass, tag: 'bit', over: 'shank' });
    });
    m.part('shank', () => {
      // Turned in one piece: a rounded tip, a plain bar and beads near the bow.
      const line = smooth([[0.001, 1.56], [0.09, 1.54], [0.115, 1.46], [0.115, 0.82], [0.17, 0.78], [0.17, 0.72], [0.115, 0.68], [0.115, -0.2], [0.17, -0.25], [0.18, -0.31], [0.12, -0.37], [0.21, -0.44], [0.22, -0.53], [0.13, -0.62], [0.1, -0.8]], 70);
      mesh(m, line.map(([r, x]) => Array.from({ length: 28 }, (_, j) => { const a = (j / 28) * 2 * Math.PI; return [x, Math.max(1e-4, r) * Math.cos(a), Math.max(1e-4, r) * Math.sin(a)]; })), { mat: brass, over: 'bow', tag: 'shank' });
    });
    m.part('bow', () => {
      // Three rings, like a clover, are what a hand turns.
      for (const [x, y] of [[-1.28, 0], [-0.88, 0.37], [-0.88, -0.37]]) tube(m, circle(0.33, 40).map(([a, b]) => [x + a, y + b, 0]), 0.1, brass, { loop: true, n: 18, tag: 'bow' });
    });
  });
  return m;
}

export const views = {
  topics: ['door key', 'keys work', 'key works', 'keys open', 'key opens'],
  whole: { says: 'A key opens the one lock it fits.' },
  parts: {
    says: 'Turn the bow, and the teeth turn inside the lock.',
    shows: [
      { name: 'Bow', hue: 'amber', of: ['bow'], tells: 'It is the end you hold and turn.', at: [-0.84, 0.16, 0.48] },
      { name: 'Shaft', hue: 'blue', of: ['shank'], tells: 'It reaches into the lock.', at: [-0.38, -0.1, 0.01] },
      { name: 'Teeth', hue: 'pink', of: ['bit'], tells: 'They must match the lock.', at: [1.11, 0.22, -0.22] },
    ],
  },
};
