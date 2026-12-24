/** A red toolbox with tools in it. Decimetres. */
import { Model, at } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, turned } from '../../kit/shapes.mjs';

export const view = { from: [-2.8, 3.6, 8.0], to: [0.05, 0.92, 0], fov: 25, size: 900 };
const red = paint('#bf1620', 0.55), steel = { color: '#a8b2bf', metal: 1, gloss: 0.7 }, wood = paint('#b07a3c', 0.2), grey = paint('#8d98a6', 0.6), blue = paint('#1763b8', 0.6), yellow = paint('#dca407', 0.6);

export function build() {
  const m = new Model(), W = 1.5, D = 0.62, H = 0.92, T = 0.05;
  m.part('back', () => m.box({ x: [-W, W], y: [0, H], z: [-D, -D + T], bevel: 0.015, mat: red, tag: 'back' }));
  m.part('floor', () => m.box({ x: [-W, W], y: [0, 0.4], z: [-D, D], mat: paint('#5a0a10', 0.1), over: 'back', tag: 'floor' }));
  const end = (s, over, tag) => m.ext({ pts: [[-D, 0], [D, 0], [D, H], [0.2, 1.72], [-0.2, 1.72], [-D, H]].map(([z, y]) => [-z, y]).reverse(), axis: 'x', from: s > 0 ? W - T : -W, to: s > 0 ? W : -W + T, bevel: 0.015, mat: red, over, tag });
  m.part('ends', () => end(1, ['back', 'floor'], 'right'));
  const o = { over: ['back', 'floor', 'right'] };
  // The handles and heads stand up out of the box.
  m.part('saw', () => m.move(at(0.72, 0.35, -0.34, -16), () => { m.ext({ pts: [[-0.2, 0], [0.24, 0], [0.12, 1.25], [-0.06, 1.25]], from: -0.012, to: 0.012, mat: grey, ...o, tag: 'saw' }); }));
  m.part('hammer', () => m.move(at(-0.6, -0.08, -0.12, 12), () => { m.rod([0, 0, 0], [0, 1.3, 0], 0.075, wood, { ...o, tag: 'haft', n: 24 }); m.move(at(0, 1.36, 0).multiply(at(0, 0, 0, 90)), () => m.lathe({ line: [[0.1, 0.02], [0.1, 0.14], [0.14, 0.2], [0.14, 0.36], [0.12, 0.38]], n: 32, mat: grey, over: [...o.over, 'haft'], tag: 'head' })); m.box({ x: [-0.13, 0.13], y: [1.22, 1.5], z: [-0.12, 0.12], bevel: 0.03, mat: grey, over: [...o.over, 'haft', 'head'], tag: 'head' }); m.ext({ pts: [[0.1, 1.26], [0.32, 1.3], [0.52, 1.18], [0.4, 1.4], [0.1, 1.47]], from: -0.09, to: 0.09, bevel: 0.02, mat: grey, over: [...o.over, 'haft', 'head'] }); }));
  m.part('driver', () => m.move(at(0.18, 0.4, 0.1, -10), () => { m.rod([0, 0, 0], [0, 0.6, 0], 0.035, steel, { ...o, tag: 'rod' }); turned(m, smooth([[0.06, 0.55], [0.13, 0.62], [0.14, 0.95], [0.12, 1.1], [0.05, 1.15], [0.001, 1.15]], 20), { n: 48, k: (a, y) => 1 - (y > 0.62 && y < 1.08 ? 0.1 * Math.max(0, Math.cos(6 * a)) : 0), mat: yellow, over: [...o.over, 'rod', 'haft', 'saw'], tag: 'grip' }); }));
  m.part('spanner', () => m.move(at(-0.12, 0.35, 0.28, 16), () => m.ext({ pts: [[-0.08, 0], [0.08, 0], [0.08, 0.72], [0.2, 0.86], [0.21, 1.05], [0.1, 1.14], [0.1, 0.94], [-0.1, 0.94], [-0.1, 1.14], [-0.21, 1.05], [-0.2, 0.86], [-0.08, 0.72]], from: -0.03, to: 0.03, bevel: 0.012, mat: blue, over: [...o.over, 'haft', 'grip', 'rod'], tag: 'spanner' })));
  const all = { over: ['back', 'floor', 'right', 'saw', 'haft', 'head', 'rod', 'grip', 'spanner'] };
  m.part('ends', () => end(-1, all.over, 'left'));
  m.part('front', () => { m.box({ x: [-W, W], y: [0, H], z: [D - T, D], bevel: 0.015, mat: red, over: [...all.over, 'left'], tag: 'front' }); for (const s of [-1, 1]) { m.box({ x: [s * 0.85 - 0.12, s * 0.85 + 0.12], y: [0.52, 0.8], z: [D, D + 0.05], r: 0.03, bevel: 0.015, mat: grey, over: 'front', tag: 'latch' }); m.box({ x: [s * 0.85 - 0.07, s * 0.85 + 0.07], y: [0.5, 0.64], z: [D + 0.05, D + 0.09], r: 0.02, bevel: 0.012, mat: grey, over: ['latch', 'front'] }); } });
  m.part('bar', () => m.rod([-W - 0.02, 1.58, 0], [W + 0.02, 1.58, 0], 0.075, wood, { over: [...all.over, 'front', 'left'], n: 28 }));
  return m;
}

export const views = {
  topics: ['toolbox', 'tool box', 'toolboxes', 'hand tools'],
  whole: { says: 'A toolbox keeps tools together.' },
  parts: {
    says: 'Every tool does one job. Pick the one you need.',
    shows: [
      { name: 'Hammer', hue: 'orange', of: ['hammer'], tells: 'It knocks nails in.', at: [-0.87, 1.22, -0.18] },
      { name: 'Wrench', hue: 'blue', of: ['spanner'], tells: 'It turns nuts and bolts.', at: [-0.34, 1.13, 0.27] },
      { name: 'Screwdriver', hue: 'amber', of: ['driver'], tells: 'It turns screws.', at: [0.34, 1.18, 0.06] },
      { name: 'Saw', hue: 'cyan', of: ['saw'], tells: 'It cuts wood.', at: [0.85, 0.78, -0.31] },
      { name: 'Handle', hue: 'pink', of: ['bar'], tells: 'It is for carrying the box.', at: [-1.32, 1.47, -0.43] },
      { name: 'Box', hue: 'purple', of: ['front', 'back', 'ends', 'floor'], tells: 'It keeps the tools together.', at: [-1.07, 0.28, 0.02] },
    ],
  },
};
