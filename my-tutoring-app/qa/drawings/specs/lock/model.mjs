/** A brass padlock. Centimetres divided by two. */
import { Model, at, rad, rect, round, turnX } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube } from '../../kit/shapes.mjs';

export const view = { from: [-1.9, 2.2, 8.6], to: [0, 1.1, 0], fov: 21, size: 800 };
const brass = paint('#cf9a20', 0.85), dark = paint('#9a6c0c', 0.7), steel = paint('#a5b0bd', 0.9), black = paint('#1c1a18', 0.1);

export function build() {
  const m = new Model(), W = 0.95, D = 0.36, H = 1.35;
  m.part('shackle', () => tube(m, smooth([[-0.56, 1.0, 0], [-0.56, 1.75, 0], [-0.42, 2.1, 0], [0, 2.27, 0], [0.42, 2.1, 0], [0.56, 1.75, 0], [0.56, 1.0, 0]], 50), 0.135, steel, { n: 26, tag: 'shackle' }));
  m.part('body', () => { m.ext({ pts: round(rect(-W, 0, W, H), 0.2), from: -D, to: D, bevel: 0.08, mat: brass, over: 'shackle', tag: 'body' }); for (const s of [-1, 1]) m.move(at(s * 0.56, H, 0), () => m.lathe({ line: [[0.2, -0.01], [0.2, 0.05], [0.14, 0.07]], n: 32, mat: dark, over: ['body'], tag: 'collar' })); });
  m.part('shackle', () => { for (const s of [-1, 1]) m.rod([s * 0.56, H + 0.04, 0], [s * 0.56, 1.72, 0], 0.135, steel, { over: ['body', 'collar', 'shackle'], n: 32 }); });
  m.part('plate', () => { m.move(at(0, 0.66, D).multiply(turnX(90)), () => m.lathe({ line: [[0.42, 0], [0.42, 0.03], [0.38, 0.05]], n: 48, mat: dark, over: ['body'], tag: 'plate' })); const hole = [...Array.from({ length: 21 }, (_, i) => { const a = rad(-60 + i * 15); return [0.11 * Math.cos(a), 0.75 + 0.11 * Math.sin(a)]; }), [-0.09, 0.42], [0.09, 0.42]]; m.keep({ faces: [{ kind: 'cap', holes: [], n: [0, 0, 1], p: hole.map(([x, y]) => [x, y, D + 0.055]) }], mat: black, over: ['plate', 'body'], noShadow: true }); });
  return m;
}
