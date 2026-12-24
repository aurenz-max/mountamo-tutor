/** A green couch with two cushions. Metres times two. */
import { Model, at, turnX } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { cushion } from '../../kit/shapes.mjs';
import { coil } from '../../kit/insides.mjs';

export const view = { from: [-2.6, 3.0, 8.6], to: [0, 0.82, 0], fov: 26, size: 950 };
const green = { color: '#2d7a62', gloss: 0.1 }, seat = { color: '#348b70', gloss: 0.1 }, wood = paint('#6b3e1c', 0.4), gold = { color: '#d79a1c', gloss: 0.12 }, coral = { color: '#cf4a34', gloss: 0.12 };

export function build() {
  const m = new Model(), W = 1.95;
  m.part('legs', () => { for (const x of [-1.75, 1.75]) for (const z of [-0.6, 0.62]) m.move(at(x, 0, z), () => m.lathe({ line: [[0.05, 0], [0.08, 0.26]], n: 18, mat: wood, tag: 'leg' })); });
  const pad = (x, y, z, mat, tag, over, sq = 7, edge = 5) => cushion(m, { x, y, z, sq, edge, mat, tag, over, n: 52, rows: 20 });
  m.part('back', () => pad([-W, W], [0.24, 1.72], [-0.86, -0.42], green, 'back', ['leg']));
  m.part('base', () => pad([-W, W], [0.2, 0.62], [-0.8, 0.8], green, 'base', ['back', 'leg']));
  m.part('backs', () => { pad([-1.6, 0], [0.78, 1.66], [-0.52, -0.16], seat, 'b1', ['back', 'base'], 5, 3); pad([0, 1.6], [0.78, 1.66], [-0.52, -0.16], seat, 'b2', ['back', 'base', 'b1'], 5, 3); });
  m.part('arms', () => pad([1.56, 2.06], [0.22, 1.14], [-0.84, 0.84], green, 'armr', ['back', 'base', 'b2', 'leg'], 5, 4));
  m.part('seats', () => { pad([-1.6, 0], [0.56, 0.88], [-0.4, 0.86], seat, 's1', ['back', 'base', 'b1', 'b2'], 6, 3.4); pad([0, 1.6], [0.56, 0.88], [-0.4, 0.86], seat, 's2', ['back', 'base', 'b1', 'b2', 's1', 'armr'], 6, 3.4); });
  const o = ['back', 'base', 'b1', 'b2', 's1', 's2', 'armr'];
  m.part('cushions', () => { m.move(at(-1.12, 1.17, 0.12, 6).multiply(turnX(-18)), () => pad([-0.38, 0.38], [-0.36, 0.36], [-0.14, 0.14], gold, 'p1', o, 2.3, 5)); m.move(at(1.1, 1.17, 0.12, -8).multiply(turnX(-18)), () => pad([-0.38, 0.38], [-0.36, 0.36], [-0.14, 0.14], coral, 'p2', o, 2.3, 5)); });
  m.part('arms', () => pad([-2.06, -1.56], [0.22, 1.14], [-0.84, 0.84], green, 'arml', [...o, 'p1', 'leg'], 5, 4));
  return m;
}

/** The wooden frame, the springs under the seats and the foam on top of them. */
function inside(m) {
  const steel = paint('#c3ccd8', 0.7), beam = (a, b) => m.box({ x: [Math.min(a[0], b[0]) - 0.045, Math.max(a[0], b[0]) + 0.045], y: [Math.min(a[1], b[1]) - 0.045, Math.max(a[1], b[1]) + 0.045], z: [Math.min(a[2], b[2]) - 0.045, Math.max(a[2], b[2]) + 0.045], bevel: 0.012, mat: wood, tag: a[2] < -0.3 && b[2] < -0.3 ? 'far' : 'near' });
  m.part('frame', () => { for (const x of [-1.8, 0, 1.8]) beam([x, 0.3, -0.64], [x, 1.6, -0.64]); beam([-1.8, 1.6, -0.64], [1.8, 1.6, -0.64]); beam([-1.8, 0.3, -0.64], [1.8, 0.3, -0.64]); });
  m.part('springs', () => { for (let k = 0; k < 4; k++) for (let i = 0; i < 12; i++) { const x = -1.5 + i * 0.272, z = -0.35 + k * 0.32; coil(m, [x, 0.32, z], [x, 0.6, z], 0.085, 3.5, 0.016, steel, { over: 'far', plain: true, tag: 'coil' }); } });
  m.part('foam', () => { for (const s of [0, 1]) m.box({ x: [-1.54 + s * 1.57, -0.03 + s * 1.57], y: [0.64, 0.82], z: [-0.34, 0.8], r: 0.05, bevel: 0.04, mat: seat, over: ['far', 'coil'], tag: 'foam' }); });
  m.part('frame', () => { beam([-1.8, 0.3, 0.72], [1.8, 0.3, 0.72]); for (const x of [-1.8, 1.8]) { beam([x, 0.3, 0.72], [x, 1.02, 0.72]); beam([x, 0.3, -0.55], [x, 0.3, 0.63]); beam([x, 1.02, -0.55], [x, 1.02, 0.63]); } });
}

export const views = {
  topics: ['couch', 'couches', 'sofa'],
  whole: { says: 'A couch is a soft seat for a few people.' },
  parts: {
    says: 'Sit on the seats. Lean on the back. Rest your arms.',
    shows: [
      { name: 'Back', hue: 'blue', of: ['back', 'backs'], tells: 'It is for leaning on.', at: [0.06, 1.25, -0.45] },
      { name: 'Cushions', hue: 'pink', of: ['cushions'], tells: 'They are soft to hug.', at: [-1.08, 1.1, -0.19] },
      { name: 'Seats', hue: 'cyan', of: ['seats'], tells: 'They are where you sit.', at: [-0.55, 0.66, 0.08] },
      { name: 'Arms', hue: 'purple', of: ['arms'], tells: 'They hold up your elbows.', at: [-1.75, 0.53, -0.49] },
      { name: 'Legs', hue: 'orange', of: ['legs'], tells: 'They keep it off the floor.', at: [-1.64, -0.24, -0.39] },
    ],
  },
  inside: {
    says: 'A wooden frame makes it strong. Springs and foam make it soft.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Wood frame', hue: 'orange', of: ['frame'], tells: 'It holds everybody up.', at: [-1.73, 0.26, -0.47] },
      { name: 'Foam', hue: 'cyan', of: ['foam'], tells: 'It is soft and squashy.', at: [-1.19, 0.62, -0.1] },
      { name: 'Springs', hue: 'purple', of: ['springs'], tells: 'They bounce back up.', at: [-1.39, 0.23, -0.23] },
    ],
  },
};
