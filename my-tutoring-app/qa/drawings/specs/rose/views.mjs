/** The parts and the inside of the rose. */
import { flowerMiddle, line } from '../../kit/plants.mjs';
import { build } from './model.mjs';

function inside(m) {
  flowerMiddle(m, [0, 0.72, 0], { n: 11, high: 0.72, wide: 0.26, size: 0.055, egg: [0.17, 0.2, 0.17] });
  m.part('tubes', () => { for (const d of [-0.026, 0.026]) line(m, [[0.15 + d, -1.72, 0.04], [0.05 + d, -0.9, 0.04], [-0.03 + d, 0, 0.04], [d, 0.52, 0.04]], 0.015); line(m, [[0.02, -0.72, 0.05], [-0.3, -0.42, 0.08], [-1.0, -0.2, 0.14]], (t) => 0.017 - 0.009 * t); line(m, [[0, -0.3, 0.05], [0.3, -0.02, 0.08], [0.92, 0.2, 0.14]], (t) => 0.017 - 0.009 * t); });
}

export const views = {
  topics: ["rose"],
  whole: { says: "A rose has soft petals and a sweet smell." },
  parts: {
    says: "Petals on top. Sharp thorns on the stem.",
    build: build,
    shows: [
      { name: 'Petals', hue: 'pink', of: ['flower'], tells: "They call the bees." },
      { name: 'Thorns', hue: 'amber', of: [(s) => s.tag === 'thorn'], tells: "They are sharp, to keep it safe." },
      { name: 'Green cup', hue: 'purple', of: ['cup'], tells: "It wrapped the bud before it opened." },
      { name: 'Leaves', hue: 'cyan', of: ['leaves'], tells: "They make food from sunlight." },
      { name: 'Stem', hue: 'blue', of: ['stalk'], tells: "It holds the flower up." },
    ],
  },
  inside: {
    says: "Deep in the petals is yellow dust called pollen. Seeds grow just below it.",
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Pollen', hue: 'amber', of: ['pollen'], tells: "Bees carry this yellow dust." },
      { name: 'Seed maker', hue: 'purple', of: ['seeds'], tells: "The new seeds grow in here." },
      { name: 'Water tubes', hue: 'blue', of: ['tubes'], tells: "They carry water up to the flower." },
    ],
  },
};
