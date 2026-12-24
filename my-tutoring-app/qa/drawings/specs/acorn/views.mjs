/** The parts and the inside of the acorn. */
import { ball, line } from '../../kit/plants.mjs';
import { at, turnX } from '../../kit/solids.mjs';
import { build } from './model.mjs';

function inside(m) {
  m.move(at(0.1, 0.72, 0, 62).multiply(turnX(-24)), () => {
    m.part('food', () => { for (const s of [-1, 1]) ball(m, [s * 0.27, -0.42, 0], [0.24, 0.72, 0.46], { n: 32, rows: 18 }); });
    m.part('baby', () => { line(m, [[0, -1.36, 0.1], [0, -1.12, 0.1], [0, -0.92, 0.1]], (t) => 0.035 + 0.045 * t); for (const s of [-1, 1]) line(m, [[0, -0.94, 0.12], [s * 0.05, -0.82, 0.14], [s * 0.1, -0.74, 0.14]], (t) => 0.045 * (1 - 0.6 * t)); });
  });
}

export const views = {
  topics: ["acorn", "oak tree grows"],
  whole: { says: "An acorn is the seed of an oak tree." },
  parts: {
    says: "A smooth nut sits in a bumpy cup.",
    build: build,
    shows: [
      { name: 'Nut', hue: 'amber', of: ['nut'], tells: "It has the seed inside." },
      { name: 'Cup', hue: 'blue', of: ['cup'], tells: "It held the nut on the tree." },
    ],
  },
  inside: {
    says: "A tiny oak tree is waiting inside, with food to help it start.",
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Baby tree', hue: 'cyan', of: ['baby'], tells: "It will grow into an oak." },
      { name: 'Seed food', hue: 'amber', of: ['food'], tells: "It feeds the baby tree." },
    ],
  },
};
