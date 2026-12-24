/** The parts and the inside of the cactus. */
import { LIT, line, roots } from '../../kit/plants.mjs';
import { tube } from '../../kit/shapes.mjs';
import { circle } from '../../kit/solids.mjs';
import { build } from './model.mjs';

function inside(m) {
  m.part('water', () => { for (let i = 0; i < 15; i++) { const y = 0.95 + 0.115 * i, r = 0.29 * Math.min(1, Math.sqrt(Math.max(0.1, (2.72 - y) / 0.28))); tube(m, circle(r, 32).map(([x, z]) => [x, y, z]), 0.036, LIT, { n: 10, loop: true, up: [0, 1, 0] }); } for (const l of [[[-0.36, 1.36, 0], [-0.66, 1.38, 0], [-0.86, 1.6, 0], [-0.88, 2.05, 0]], [[0.36, 1.68, 0], [0.6, 1.7, 0], [0.8, 1.9, 0], [0.82, 2.25, 0]]]) line(m, l, 0.085); });
  m.part('wood', () => { for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * Math.PI + 0.3; line(m, [[0.1 * Math.cos(a), 0.85, 0.1 * Math.sin(a) + 0.3], [0.12 * Math.cos(a), 1.7, 0.12 * Math.sin(a) + 0.3], [0.05 * Math.cos(a), 2.55, 0.05 * Math.sin(a) + 0.2]], 0.022); } });
  roots(m, [0, 0.82, 0], { n: 8, wide: 0.5, deep: 0.68, r: 0.034 });
}

export const views = {
  topics: ["cactus", "cacti", "cactuses"],
  whole: { says: "A cactus lives where it hardly ever rains." },
  parts: {
    says: "Sharp spines keep hungry animals away.",
    build: build,
    shows: [
      { name: 'Flower', hue: 'pink', of: ['flower'], tells: "It opens to call the bees." },
      { name: 'Spines', hue: 'amber', of: [(s) => /^(main|left|right)s$/.test(s.tag ?? '')], tells: "They are sharp, to keep it safe." },
      { name: 'Arms', hue: 'blue', of: [(s) => /^(left|right)$/.test(s.tag ?? '')], tells: "They are stems too." },
      { name: 'Stem', hue: 'cyan', of: [(s) => s.tag === 'main'], tells: "It is thick and full of water." },
      { name: 'Pot', hue: 'slate', of: ['pot', 'rim', 'soil'], tells: "It holds the soil." },
    ],
  },
  inside: {
    says: "The thick stem is a water store. It fills up when it rains.",
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Woody tubes', hue: 'amber', of: ['wood'], tells: "They hold it up and carry water." },
      { name: 'Water store', hue: 'blue', of: ['water'], tells: "It keeps water for dry days." },
      { name: 'Roots', hue: 'purple', of: ['roots'], tells: "They drink up the rain fast." },
    ],
  },
};
