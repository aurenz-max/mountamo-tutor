/** A loaf of white bread with two slices cut from it. Decimetres. */
import { Model, at, circle, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mesh, mix, smooth } from '../../kit/shapes.mjs';

export const view = { from: [-1.2, 3.6, 7.6], to: [0.1, 0.62, 0], fov: 26, size: 1000 };
const crust = linear('#8f4c14'), side = linear('#bd7a30');
const half = [[0, 0], [0.55, 0], [0.62, 0.06], [0.62, 0.62], [0.72, 0.78], [0.75, 0.95], [0.66, 1.13], [0.4, 1.26], [0, 1.31]];
const outline = smooth([...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])], 96, true), inner = (k) => outline.map(([x, y]) => [x * k, 0.63 + (y - 0.63) * k]);

export function build() {
  const m = new Model(), baked = { color: '#8f4c14', gloss: 0.32, skin: (p) => mix(side, crust, (p[1] - 0.45) * 1.6) };
  const slice = (z, tag, over) => {
    m.ext({ pts: outline, from: z, to: z + 0.2, bevel: 0.02, mat: paint('#a9632a', 0.2), tag, over, crease: 40 });
    m.paint({ p: inner(0.93).map(([x, y]) => [x, y, z + 0.2]), n: [0, 0, 1], mat: paint('#ecd9b0', 0.04) });
    for (let i = 0; i < 46; i++) { const a = i * 2.39996, r = 0.54 * Math.sqrt((i + 0.5) / 46), q = 0.012 + 0.012 * ((i * 7) % 5) / 4; m.paint({ p: circle(q, 8, r * Math.cos(a), 0.64 + r * Math.sin(a) * 0.95).map(([x, y]) => [x * 1, y, z + 0.2]), n: [0, 0, 1], mat: paint('#c9ac78', 0.02), opacity: 0.7 }); }
  };
  m.move(at(0.35, 0, -0.35).multiply(turnY(-52)), () => {
    m.part('loaf', () => mesh(m, [[-1.55, 0.02], [-1.54, 0.55], [-1.5, 0.8], [-1.4, 0.94], [-1.25, 1], ...Array.from({ length: 20 }, (_, i) => [-1.1 + i * 0.09, 1])].map(([z, k]) => outline.map(([x, y]) => [x * k * (1 + 0.015 * Math.sin(z * 9)), (k < 1 ? 0.55 + (y - 0.55) * k : y) + (y > 0.9 ? 0.02 * Math.sin(z * 7) : 0), z])), { mat: baked, tag: 'loaf' }));
    m.part('slices', () => { slice(0.62, 'one', 'loaf'); m.move(at(0, 0, 0.3), () => slice(0.62, 'two', ['loaf', 'one'])); m.move(at(-0.02, 0, 0.68), () => slice(0.62, 'three', ['loaf', 'one', 'two'])); });
  });
  return m;
}

/** The soft middle of the front slice, as a piece of its own. */
function withCrumb() {
  const m = build();
  m.move(at(0.35, 0, -0.35).multiply(turnY(-52)), () => m.move(at(-0.02, 0, 0.68), () => m.part('crumb', () => m.ext({ pts: inner(0.93), from: 0.82, to: 0.824, mat: paint('#ecd9b0', 0.04), over: ['one', 'two', 'three', 'loaf'], noShadow: true }))));
  return m;
}

export const views = {
  topics: ['loaf of bread', 'loaves of bread', 'slice of bread', 'bake bread', 'baking bread', 'bread rises', 'bread is made'],
  whole: { says: 'Bread is baked from flour, water and yeast.' },
  parts: {
    says: 'Yeast makes bubbles in the dough, so the bread puffs up. The outside gets hottest and turns into crust.',
    build: withCrumb,
    shows: [
      { name: 'Loaf', hue: 'orange', of: ['loaf'], tells: 'It is the whole bread.', at: [1.12, 0.79, -0.63] },
      { name: 'Soft middle', hue: 'amber', of: ['crumb'], tells: 'It is full of tiny bubbles.', at: [-0.78, 0.72, 0.55] },
      { name: 'Crust', hue: 'purple', of: ['slices'], tells: 'It is the brown outside.', at: [-0.01, 0.85, 0.3] },
    ],
  },
};
