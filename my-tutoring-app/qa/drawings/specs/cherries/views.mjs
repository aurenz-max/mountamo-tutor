/** The parts and the inside of the cherries. */
import { stone } from '../../kit/plants.mjs';
import { at } from '../../kit/solids.mjs';
import { build } from './model.mjs';

function inside(m) {
  for (const [x, z, tilt] of [[0.72, -0.2, 8], [-0.68, 0.18, -8]]) m.move(at(x, 0.62, z, tilt), () => stone(m, [0, 0, 0], [0.3, 0.33, 0.28]));
}

export const views = {
  topics: ["cherry", "cherries"],
  whole: { says: "Cherries often grow in pairs." },
  parts: {
    says: "Two long stems join at the top.",
    build: build,
    shows: [
      { name: 'Cherry', hue: 'pink', of: ['cherries'], tells: "It is sweet and juicy." },
      { name: 'Stem', hue: 'amber', of: ['stalks'], tells: "It held the cherry on the tree." },
      { name: 'Leaf', hue: 'cyan', of: ['leaf'], tells: "It makes food from sunlight." },
    ],
  },
  inside: {
    says: "Each cherry has one hard stone. The seed is safe inside it.",
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Stone', hue: 'amber', of: ['stone'], tells: "It is hard. Do not bite it!" },
      { name: 'Seed', hue: 'orange', of: ['seed'], tells: "A new tree can grow from it." },
      { name: 'Stem', hue: 'blue', of: ['stalks'], tells: "It carried water to the cherry." },
    ],
  },
};
