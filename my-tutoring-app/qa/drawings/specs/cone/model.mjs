/** A glass cone on its round base. */
import { circle, Model } from '../../kit/solids.mjs';
import { crystal, paint } from '../../kit/materials.mjs';
export const view = { from: [-2.6, 2.9, 6.4], to: [0, .6, 0], fov: 22, size: 1000 };
export function build() {
  const m = new Model();
  m.part('cone', () => m.lathe({ line: [[0.55, 0], [0.55, 0.012], [0, 1.25]], n: 72, mat: crystal('#f59e0b') }));
  return m;
}

/** The point, the curved side and the flat circle, each a piece of its own. */
function pieces() {
  const m = new Model(), mat = paint('#aeb9c8', 0.5);
  m.part('edge', () => m.lathe({ line: [[0.55, 0], [0.565, 0.012], [0.55, 0.024]], n: 72, mat, tag: 'edge' }));
  m.part('disc', () => m.keep({ faces: [{ kind: 'cap', holes: [], n: [0, 1, 0], p: circle(0.545, 72).map(([x, z]) => [x, 0.012, z]).reverse() }], mat, over: 'edge', tag: 'disc', noShadow: true }));
  m.part('side', () => m.lathe({ line: [[0.545, 0.02], [0, 1.25]], n: 72, mat, over: ['edge', 'disc'], tag: 'side' }));
  m.part('point', () => m.ball({ at: [0, 1.245, 0], r: 0.04, mat, over: ['side', 'disc', 'edge'], noShadow: true }));
  return m;
}

export const views = {
  topics: ['a cone', 'cones', 'parts of a cone'],
  whole: { says: 'A cone has a point at the top and a circle at the bottom.' },
  parts: {
    says: 'Put your finger on the point. Run it down the curved side to the round edge.',
    build: pieces,
    shows: [
      { name: 'Point', hue: 'pink', of: ['point'], tells: 'It is the very top.', at: [0, 1.24, 0] },
      { name: 'Curved side', hue: 'blue', of: ['side'], tells: 'It goes all the way round.', at: [-0.03, 0.29, 0.07] },
      { name: 'Edge', hue: 'amber', of: ['edge'], tells: 'It is a circle at the bottom.', at: [-0.49, -0.08, -0.17] },
    ],
  },
  inside: {
    says: 'The cone stands on a flat circle. That is the only flat part.',
    build: pieces,
    shows: [
      { name: 'Point', hue: 'pink', of: ['point'], tells: 'It is right above the middle.', at: [0, 1.24, 0] },
      { name: 'Flat circle', hue: 'cyan', of: ['disc', 'edge'], tells: 'It is the bottom, so the cone stands.', at: [0.03, 0, 0.02] },
    ],
  },
};
