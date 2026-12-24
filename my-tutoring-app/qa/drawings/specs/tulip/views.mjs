/** The parts and the inside of the tulip. */
import { LIT, flowerMiddle, line, roots } from '../../kit/plants.mjs';
import { smooth, turned } from '../../kit/shapes.mjs';
import { build } from './model.mjs';

function inside(m) {
  flowerMiddle(m, [0, 2.36, 0.05], { n: 6, high: 0.36, wide: 0.24, size: 0.05, egg: [0.1, 0.26, 0.1] });
  m.part('tubes', () => { for (const d of [-0.028, 0.028]) line(m, [[d, 0.05, 0.05], [0.03 + d, 1, 0.07], [d, 2.08, 0.05]], 0.016); });
  m.part('bulb', () => turned(m, smooth([[0.001, -0.72], [0.2, -0.68], [0.36, -0.46], [0.33, -0.24], [0.14, -0.04], [0.06, 0.08], [0.001, 0.1]], 30), { n: 40, k: (a) => 1 + 0.025 * Math.cos(6 * a), mat: LIT }));
  roots(m, [0, -0.68, 0], { n: 9, wide: 0.42, deep: 0.5, r: 0.026 });
}

export const views = {
  topics: ["tulip"],
  whole: { says: "A tulip comes up in spring." },
  parts: {
    says: "Six petals make a cup.",
    build: build,
    shows: [
      { name: 'Petals', hue: 'pink', of: ['petals'], tells: "They close up at night." },
      { name: 'Leaves', hue: 'cyan', of: ['leaves'], tells: "They make food from sunlight." },
      { name: 'Stem', hue: 'blue', of: ['stem'], tells: "It holds the flower up." },
    ],
  },
  inside: {
    says: "A tulip grows from a bulb under the ground. The bulb is full of food.",
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Pollen', hue: 'amber', of: ['pollen'], tells: "Bees carry this yellow dust." },
      { name: 'Seed maker', hue: 'pink', of: ['seeds'], tells: "The new seeds grow in here." },
      { name: 'Water tubes', hue: 'blue', of: ['tubes'], tells: "They carry water up to the flower." },
      { name: 'Bulb', hue: 'orange', of: ['bulb'], tells: "It feeds the plant in spring." },
      { name: 'Roots', hue: 'purple', of: ['roots'], tells: "They drink water from the soil." },
    ],
  },
};
