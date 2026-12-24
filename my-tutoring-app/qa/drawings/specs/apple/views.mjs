/** The parts and the inside of the apple. */
import { core } from '../../kit/plants.mjs';
import { build } from './model.mjs';

function inside(m) {
  core(m, { y: 0.42, r: 0.17, h: 0.13, top: 0.7, bottom: 0.05, wide: 0.29 });
}

export const views = {
  topics: ["apple"],
  whole: { says: "An apple grows on a tree." },
  parts: {
    says: "The skin keeps the apple fresh. The stem held it on the tree.",
    build: build,
    shows: [
      { name: 'Skin', hue: 'pink', of: ['apple'], tells: "It keeps the juicy part safe." },
      { name: 'Stem', hue: 'amber', of: ['stem'], tells: "It held the apple on the tree." },
    ],
  },
  inside: {
    says: "In the middle is a star with five little rooms. The seeds are in the rooms.",
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Seeds', hue: 'orange', of: ['pips'], tells: "A new apple tree can grow from one." },
      { name: 'Seed rooms', hue: 'cyan', of: ['rooms'], tells: "There are five, like a star." },
      { name: 'Food tubes', hue: 'blue', of: ['tubes'], tells: "They fed the apple as it grew." },
      { name: 'Stem', hue: 'amber', of: ['stem'], tells: "Water and food came in here." },
    ],
  },
};
