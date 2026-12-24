/** A claw hammer lying on a table: steel head, ash handle, rubber grip. Metres times ten. */
import * as THREE from 'three';
import { Model, at, circle, round, turnX, turnY } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';

export const view = { from: [-2.2, 5.4, 6.2], to: [0.1, 0.1, 0], fov: 30, size: 1000 };
const wood = paint('#b98046', 0.4), grain = paint('#8a5a2c', 0.3), grip = paint('#1d4ed8', 0.3);

export function build() {
  const m = new Model();
  // Lying on its side: the drawing plane of the hammer is the table.
  m.move(at(0, 0.3, 0).multiply(turnY(-118)).multiply(turnX(-66)), () => {
    m.part('handle', () => {
      m.ext({ pts: round([[-1.05, -0.1], [0.4, -0.085], [1.0, -0.11], [1.0, 0.11], [0.4, 0.085], [-1.05, 0.1]], [0.05, 1, 0.05, 0.05, 1, 0.05]), from: -0.08, to: 0.08, bevel: 0.035, mat: wood });
      for (const y of [-0.04, 0.0, 0.035]) m.paint({ p: [[-1.0, y, 0.08], [-0.3, y * 0.8 + 0.008, 0.08], [0.4, y * 0.7, 0.08], [0.95, y, 0.08]], n: [0, 0, 1], mat: grain, width: 0.008, opacity: 0.55 });
    });
    m.part('grip', () => {
      m.ext({ pts: round([[1.0, -0.125], [1.7, -0.115], [2.05, -0.15], [2.12, 0], [2.05, 0.15], [1.7, 0.115], [1.0, 0.125]], [0.06, 1, 0.08, 0.2, 0.08, 1, 0.06]), from: -0.105, to: 0.105, bevel: 0.05, mat: grip });
      for (let i = 0; i < 7; i++) m.paint({ p: [[1.14 + i * 0.1, -0.06, 0.105], [1.14 + i * 0.1, 0.06, 0.105]], n: [0, 0, 1], mat: M.black, width: 0.022, opacity: 0.6 });
    });
    m.part('head', () => {
      // Face and neck below, claw above, in the hammer's own upright. The claw is split down its middle to grip a nail.
      m.ext({ pts: round([[-1.36, -0.2], [-1.04, -0.2], [-1.02, 0.2], [-1.09, 0.4], [-1.37, 0.4], [-1.38, 0.2]], [0.05, 0.05, 0.2, 0.02, 0.02, 0.2]), from: -0.135, to: 0.135, bevel: 0.03, mat: M.steel, over: 'claw' });
      for (const [a, b] of [[-0.13, -0.045], [0.045, 0.13]]) m.ext({ pts: round([[-1.36, 0.3], [-1.07, 0.3], [-1.03, 0.58], [-0.86, 0.76], [-0.89, 0.8], [-1.13, 0.72], [-1.3, 0.54]], [0, 0, 0.4, 0.01, 0.01, 0.4, 0.4]), from: a, to: b, bevel: 0.02, mat: M.steel, tag: 'claw' });
      m.move(at(-1.2, -0.2, 0).multiply(new THREE.Matrix4().makeRotationX(Math.PI)), () => m.lathe({ line: [[0.13, 0], [0.115, 0.1], [0.12, 0.2], [0.17, 0.25], [0.175, 0.34], [0.16, 0.365]], n: 48, mat: M.steel }));
    });
  });
  return m;
}

export const views = {
  topics: ['a hammer', 'hammers'],
  whole: { says: 'A hammer knocks nails into wood.' },
  parts: {
    says: 'Hit the nail with the face. Pull a nail out with the claw.',
    shows: [
      { name: 'Face', hue: 'pink', of: [(s) => s.part === 'head' && s.round], tells: 'It hits the nail.', at: [0.18, 0.12, -1.25] },
      { name: 'Claw', hue: 'purple', of: [(s) => s.tag === 'claw'], tells: 'It pulls nails out.', at: [0.99, 0.57, -0.66] },
      { name: 'Head', hue: 'blue', of: ['head'], tells: 'It is heavy steel.', at: [0.76, 0.37, -0.99] },
      { name: 'Handle', hue: 'amber', of: ['handle'], tells: 'It is long, so you hit harder.', at: [-0.23, -0.02, 0.31] },
      { name: 'Grip', hue: 'cyan', of: ['grip'], tells: 'It stops your hand slipping.', at: [-0.87, 0.13, 1.57] },
    ],
  },
};
