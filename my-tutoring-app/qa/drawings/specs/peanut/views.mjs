/** The parts and the inside of the peanut. */
import { ball } from '../../kit/plants.mjs';
import { at, turnX, turnY } from '../../kit/solids.mjs';
import { build } from './model.mjs';

function inside(m) {
  m.move(at(-0.15, 0.5, -0.65).multiply(turnY(14)), () => { for (const s of [-1, 1]) { m.part('nuts', () => ball(m, [s * 0.62, 0.02, 0], [0.5, 0.32, 0.32], { n: 32, rows: 16 })); m.part('baby', () => ball(m, [s * 0.36, 0.08, 0.31], [0.1, 0.055, 0.05])); } });
  m.move(at(0.2, 0.46, 0.85).multiply(turnY(-8)).multiply(turnX(14)), () => m.part('baby', () => { for (const s of [-1, 1]) ball(m, [s * 0.36, 0.17, 0.2], [0.1, 0.055, 0.05]); }));
}

export const views = {
  topics: ["peanut"],
  whole: { says: "Peanuts grow under the ground." },
  parts: {
    says: "One shell is open. Two nuts sit inside.",
    build: build,
    shows: [
      { name: 'Shell', hue: 'amber', of: ['shell', 'half'], tells: "It is thin and easy to crack." },
      { name: 'Nuts', hue: 'pink', of: ['nuts'], tells: "They are seeds you can eat." },
    ],
  },
  inside: {
    says: "Each nut is a seed. A tiny baby plant hides at one end.",
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Nuts', hue: 'amber', of: ['nuts'], tells: "They are full of food." },
      { name: 'Baby plant', hue: 'cyan', of: ['baby'], tells: "It can grow into a new plant." },
    ],
  },
};
