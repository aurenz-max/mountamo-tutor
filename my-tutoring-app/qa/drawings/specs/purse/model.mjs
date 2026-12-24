/** A red handbag with a gold clasp. Decimetres. */
import { Model, at, circle, rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, smooth, tube, cushion } from '../../kit/shapes.mjs';

export const view = { from: [-2.2, 2.6, 8.4], to: [0, 1.05, 0], fov: 23, size: 850 };
const red = { color: '#b51222', gloss: 0.5 }, dark = { color: '#8a0b18', gloss: 0.5 }, gold = paint('#d69a1c', 0.8);

export function build() {
  const m = new Model(), W = 1.12, H = 1.3, half = (y) => 1 - 0.2 * (y / H), deep = (x, y) => 0.42 * (1 - 0.55 * (y / H) ** 1.5) * (1 - Math.min(1, Math.abs(x) / (W * half(y))) ** 5) ** 0.5;
  const strap = (z) => smooth([[-0.62, 1.2, z], [-0.62, 1.6, z], [-0.4, 2.0, z], [0, 2.14, z], [0.4, 2.0, z], [0.62, 1.6, z], [0.62, 1.2, z]], 40);
  m.part('strap', () => tube(m, strap(-0.16), 0.05, dark, { n: 16, tag: 'back' }));
  m.part('bag', () => cushion(m, { x: [-W, W], y: [0, H], z: [-0.44, 0.44], sq: 5, edge: 3, mat: red, over: 'back', n: 72, rows: 32, tag: 'bag', shape: ([x, y, z]) => [x * half(y), y, z * (1 - 0.55 * (y / H) ** 1.5)] }));
  // The flap folds over the front and ends in a curve.
  const on = (u, v) => { const x = u * 0.93, y = H - 0.02 - v * (0.62 + 0.14 * Math.cos((u * Math.PI) / 2)); return [x * (0.86 + 0.1 * v), y, deep(x * 0.8, y) * 1.04 + 0.055]; };
  m.part('flap', () => { mesh(m, Array.from({ length: 33 }, (_, i) => Array.from({ length: 13 }, (_, j) => on(i / 16 - 1, j / 12))), { mat: { ...red, color: '#c41a2b' }, ring: false, over: ['bag', 'back'], tag: 'flap' }); tube(m, [...Array.from({ length: 9 }, (_, j) => on(-1, j / 9)), ...Array.from({ length: 33 }, (_, i) => on(i / 16 - 1, 1)), ...Array.from({ length: 9 }, (_, j) => on(1, 1 - (j + 1) / 9))], 0.028, dark, { n: 10, over: ['flap', 'bag', 'back'], tag: 'edge' }); });
  const o = { over: ['flap', 'edge', 'bag', 'back'] };
  m.part('clasp', () => { const p = on(0, 0.93); m.move(at(p[0], p[1], p[2] + 0.02), () => { m.ext({ pts: round(rect(-0.17, -0.13, 0.17, 0.13), 0.06), from: -0.02, to: 0.05, bevel: 0.02, mat: gold, ...o, tag: 'clasp' }); m.ball({ at: [0, 0, 0.07], r: 0.065, mat: gold, over: [...o.over, 'clasp'] }); }); });
  m.part('strap', () => { tube(m, strap(0.24), 0.05, dark, { n: 16, ...o, tag: 'front' }); for (const s of [-1, 1]) m.move(at(s * 0.62, 1.22, 0.24), () => m.hose({ pts: circle(0.09, 20).map(([x, y]) => [x, y, 0.03]).concat([[0.09, 0, 0.03]]), r: 0.022, mat: gold, over: [...o.over, 'front'] })); });
  return m;
}

export const views = {
  topics: ['purse', 'purses', 'handbag', 'handbags'],
  whole: { says: 'A purse carries small things.' },
  parts: {
    says: 'Open the clasp and lift the flap. Put your things in the bag.',
    shows: [
      { name: 'Strap', hue: 'cyan', of: ['strap'], tells: 'It is for carrying the purse.', at: [0.54, 1.68, 0.25] },
      { name: 'Flap', hue: 'purple', of: ['flap'], tells: 'It folds over the top.', at: [-0.38, 0.84, 0.25] },
      { name: 'Clasp', hue: 'amber', of: ['clasp'], tells: 'It keeps the purse shut.', at: [-0.04, 0.58, 0.47] },
      { name: 'Bag', hue: 'pink', of: ['bag'], tells: 'It holds your things.', at: [-0.66, 0.22, -0.09] },
    ],
  },
};
