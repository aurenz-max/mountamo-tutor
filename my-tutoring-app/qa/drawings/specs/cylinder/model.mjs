/** A glass cylinder standing on its end. */
import { Model, circle } from '../../kit/solids.mjs';
import { crystal, paint } from '../../kit/materials.mjs';
import { tube } from '../../kit/shapes.mjs';
export const view = { from: [-2.6, 2.9, 6.4], to: [0, .6, 0], fov: 22, size: 1000 };
export function build() {
  const m = new Model();
  m.part('cylinder', () => m.ext({ pts: circle(0.45, 72), axis: 'y', from: 0, to: 1.2, bevel: 0.022, mat: crystal('#6366f1') }));
  return m;
}

/** The two flat circles, their edges and the curved side, each a piece of its own. */
function pieces() {
  const m = new Model(), mat = paint('#aeb9c8', 0.5), R = 0.45, H = 1.2, disc = (y, part, over) => m.part(part, () => m.keep({ faces: [{ kind: 'cap', holes: [], n: [0, 1, 0], p: circle(R, 72).map(([x, z]) => [x, y, z]).reverse() }], mat, over, tag: part, noShadow: true }));
  disc(0.004, 'low');
  m.part('side', () => m.lathe({ line: [[R, 0], [R, H]], n: 72, mat, over: 'low', tag: 'side' }));
  disc(H, 'high', ['side', 'low']);
  m.part('edges', () => { for (const y of [0.01, H]) tube(m, circle(R, 72).map(([x, z]) => [x, y, z]), 0.016, mat, { n: 10, loop: true, up: [0, 1, 0], over: ['side', 'low', 'high'], noShadow: true }); });
  return m;
}

export const views = {
  topics: ['a cylinder', 'cylinders', 'parts of a cylinder'],
  whole: { says: 'A cylinder is round like a can.' },
  parts: {
    says: 'The top is a flat circle. The side curves all the way round, so a cylinder can roll.',
    build: pieces,
    shows: [
      { name: 'Flat circle', hue: 'cyan', of: ['high'], tells: 'It is flat, so things can stack.', at: [0.06, 1.19, 0.03] },
      { name: 'Curved side', hue: 'blue', of: ['side'], tells: 'It is smooth and rolls.', at: [0.05, 0.64, 0.01] },
      { name: 'Edge', hue: 'amber', of: ['edges'], tells: 'It is where flat meets curved.', at: [0.08, 1.04, -0.13] },
    ],
  },
  inside: {
    says: 'There are two flat circles, one on top and one on the bottom. They are the same size.',
    build: pieces,
    shows: [
      { name: 'Top circle', hue: 'cyan', of: ['high'], tells: 'It is flat and round.', at: [0.06, 1.19, 0.03] },
      { name: 'Bottom circle', hue: 'pink', of: ['low'], tells: 'It is the same size as the top.', at: [0.05, -0.01, 0.03] },
    ],
  },
};
