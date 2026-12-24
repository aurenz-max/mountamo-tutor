/** The parts and the inside of the mushroom. */
import { ball, dice, line } from '../../kit/plants.mjs';
import { build } from './model.mjs';

function inside(m) {
  const rnd = dice(8);
  m.part('threads', () => { for (let i = 0; i < 13; i++) { const a = (i / 13) * 2 * Math.PI, far = 0.9 + 0.5 * rnd(), c = Math.cos(a), s = Math.sin(a), low = -0.25 - 0.55 * rnd(), k = [0.4 * far * c, low * 0.55, 0.3 * far * s]; line(m, [[0.2 * c, 0.05, 0.2 * s], k, [far * c, low, far * 0.6 * s]], (t) => 0.026 - 0.016 * t, { n: 8 }); for (const q of [-0.3, 0.35]) line(m, [k, [k[0] + 0.25 * far * Math.cos(a + q), k[1] - 0.12, k[2] + 0.2 * far * s], [k[0] + 0.5 * far * Math.cos(a + 2 * q), low - 0.18 * rnd(), k[2] + 0.25 * far * s]], (t) => 0.016 - 0.009 * t, { n: 8 }); } });
  m.part('spores', () => { for (let i = 0; i < 42; i++) { const a = i * 2.39996, r = 0.5 + 0.7 * rnd(); ball(m, [r * Math.cos(a), 0.98 - 0.6 * rnd(), r * 0.8 * Math.sin(a)], 0.022, { n: 8, rows: 6 }); } });
}

export const views = {
  topics: ["mushroom"],
  whole: { says: "A mushroom is not a plant. It is a fungus." },
  parts: {
    says: "A wide cap stands on a stalk.",
    build: build,
    shows: [
      { name: 'Cap', hue: 'amber', of: ['cap'], tells: "It keeps the rain off." },
      { name: 'Gills', hue: 'pink', of: ['gills'], tells: "They are thin, like pages." },
      { name: 'Ring', hue: 'purple', of: ['ring'], tells: "It is left from when it was small." },
      { name: 'Stalk', hue: 'blue', of: ['stalk'], tells: "It holds the cap up." },
      { name: 'Grass', hue: 'slate', of: ['grass'], tells: "It grows all around." },
    ],
  },
  inside: {
    says: "Most of a mushroom is under the ground. It is made of thin threads.",
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Threads', hue: 'blue', of: ['threads'], tells: "They soak up food from the soil." },
      { name: 'Spores', hue: 'amber', of: ['spores'], tells: "They are like tiny seeds." },
      { name: 'Gills', hue: 'pink', of: ['gills'], tells: "They drop the spores." },
    ],
  },
};
