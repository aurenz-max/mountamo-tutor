/** The parts and the inside of the lemon. */
import { wedges } from '../../kit/plants.mjs';
import { at, turnX } from '../../kit/solids.mjs';
import { build, view } from './model.mjs';

function inside(m) {
  m.move(at(0, 0.74, 0, 76).multiply(turnX(14)), () => wedges(m, view, { n: 9, R: (y) => 0.62 * Math.sqrt(Math.max(0, 1 - ((y + 0.02) / 0.88) ** 2)), from: -0.88, to: 0.84 }));
}

export const views = {
  topics: ["lemon", "lemonade"],
  whole: { says: "A lemon is sour." },
  parts: {
    says: "The yellow peel has tiny bumps. They hold oil that smells nice.",
    build: build,
    shows: [
      { name: 'Peel', hue: 'amber', of: ['lemon'], tells: "It keeps the juice in." },
      { name: 'Stem', hue: 'orange', of: ['stalk'], tells: "It held the lemon on the tree." },
      { name: 'Leaf', hue: 'cyan', of: ['leaf'], tells: "It makes food from sunlight." },
    ],
  },
  inside: {
    says: "A lemon is made of juicy pieces that fit round the middle.",
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Juicy pieces', hue: 'amber', of: ['pieces'], tells: "They are full of sour juice." },
      { name: 'Seeds', hue: 'cyan', of: ['pips'], tells: "A new tree can grow from one." },
    ],
  },
};
