/** A green couch with two cushions. Metres times two. */
import { Model, at, turnX } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { cushion } from '../../kit/shapes.mjs';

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
