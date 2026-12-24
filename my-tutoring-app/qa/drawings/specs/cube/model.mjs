/** A glass cube, one unit each way. */
import { Model, rect, turnY } from '../../kit/solids.mjs';
import { crystal, paint } from '../../kit/materials.mjs';
export const view = { from: [-2.6, 2.9, 6.4], to: [0, .5, 0], fov: 22, size: 1000 };
export function build() {
  const m = new Model();
  m.part('cube', () => m.move(turnY(12), () => m.ext({ pts: rect(-0.5, 0, 0.5, 1), from: -0.5, to: 0.5, bevel: 0, mat: crystal('#0ea5e9') })));
  return m;
}

/** The six faces, twelve edges and eight corners, each a piece of its own. */
function pieces() {
  const m = new Model(), mat = paint('#aeb9c8', 0.5), up = (v) => v.map((q, i) => (i === 1 ? q + 0.5 : q)), signs = [-0.5, 0.5];
  // On none of the three faces the child sees: the top, the front and the left.
  const hidden = ([x, y, z]) => x !== -0.5 && y !== 1 && z !== 0.5;
  m.move(turnY(12), () => {
    m.part('faces', () => m.ext({ pts: rect(-0.5, 0, 0.5, 1), from: -0.5, to: 0.5, bevel: 0, mat, tag: 'faces' }));
    m.part('edges', () => { for (let a = 0; a < 3; a++) for (const p of signs) for (const q of signs) { const on = (e) => { const v = [0, 0, 0]; v[a] = e; v[(a + 1) % 3] = p; v[(a + 2) % 3] = q; return up(v); }; m.rod(on(-0.5), on(0.5), 0.022, mat, { n: 12, tag: 'edge', over: hidden(on(0)) ? undefined : 'faces', noShadow: true }); } });
    m.part('corners', () => { for (const x of signs) for (const y of signs) for (const z of signs) m.ball({ at: up([x, y, z]), r: 0.05, mat, over: hidden(up([x, y, z])) ? 'edge' : ['edge', 'faces'], noShadow: true }); });
  });
  return m;
}

export const views = {
  topics: ['a cube', 'parts of a cube', 'faces edges and vertices', 'faces edges and corners', 'faces of a cube'],
  whole: { says: 'A cube is a solid shape, like a block.' },
  parts: {
    says: 'A cube has flat faces. Two faces meet at an edge. Edges meet at a corner.',
    build: pieces,
    shows: [
      { name: 'Face', hue: 'blue', of: ['faces'], tells: 'It is flat and square.', at: [0.23, 0.32, 0.16] },
      { name: 'Edge', hue: 'amber', of: ['edges'], tells: 'It is a line where two faces meet.', at: [0.64, 0.91, 0.11] },
      { name: 'Corner', hue: 'pink', of: ['corners'], tells: 'It is a point where edges meet.', at: [-0.1, 0.76, -0.14] },
    ],
  },
  inside: {
    says: 'Now you can see the back too. Count them: 6 faces, 12 edges and 8 corners.',
    build: pieces,
    shows: [
      { name: '12 edges', hue: 'amber', of: ['edges'], tells: 'They are all the same length.', at: [-0.17, 0.24, 0.03] },
      { name: '8 corners', hue: 'pink', of: ['corners'], tells: 'They are where three edges meet.', at: [-0.1, 0.76, -0.14] },
    ],
  },
};
