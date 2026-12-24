/** The parts and the inside of the pear. */
import { core } from '../../kit/plants.mjs';
import { at } from '../../kit/solids.mjs';
import { build } from './model.mjs';

function inside(m) {
  m.move(at(0, 0, 0, -4), () => core(m, { y: 0.72, r: 0.3, h: 0.26, top: 1.88, bottom: 0.06, wide: 0.52 }));
}

export const views = {
  topics: ["pear"],
  whole: { says: "A pear is thin at the top and round at the bottom." },
  parts: {
    says: "The stem and the leaf were joined to the tree.",
    build: build,
    shows: [
      { name: 'Skin', hue: 'amber', of: ['pear'], tells: "It keeps the juicy part safe." },
      { name: 'Stem', hue: 'orange', of: ['stalk'], tells: "It held the pear on the tree." },
      { name: 'Leaf', hue: 'cyan', of: ['leaf'], tells: "It makes food from sunlight." },
    ],
  },
  inside: {
    says: "The seeds sit low down, in the fat part of the pear.",
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Seeds', hue: 'orange', of: ['pips'], tells: "A new pear tree can grow from one." },
      { name: 'Seed rooms', hue: 'cyan', of: ['rooms'], tells: "They keep the seeds safe." },
      { name: 'Food tubes', hue: 'blue', of: ['tubes'], tells: "They fed the pear as it grew." },
      { name: 'Stem', hue: 'amber', of: ['stalk'], tells: "Water and food came in here." },
    ],
  },
};
