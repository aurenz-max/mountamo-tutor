/** The parts and the inside of the pumpkin. */
import { ball, dice, line } from '../../kit/plants.mjs';
import { at, turnY } from '../../kit/solids.mjs';
import { build } from './model.mjs';

function inside(m) {
  const rnd = dice(4), spots = Array.from({ length: 34 }, (_, i) => { const a = i * 2.39996 + 0.3 * rnd(), h = rnd() - 0.5; return [a, [(0.62 - 0.35 * h * h) * Math.cos(a), 0.84 + 0.8 * h, (0.62 - 0.35 * h * h) * Math.sin(a)]]; });
  m.part('strings', () => spots.forEach(([a, p], i) => line(m, [[0.12 * Math.cos(a + 1), i % 2 ? 1.36 : 0.26, 0.12 * Math.sin(a + 1)], [p[0] * 0.5, p[1] + (i % 2 ? 0.16 : -0.14), p[2] * 0.5], p], 0.017, { n: 7 })));
  m.part('seeds', () => spots.forEach(([a, p]) => m.move(at(...p).multiply(turnY((-a * 180) / Math.PI)), () => ball(m, [0.02, 0, 0], [0.036, 0.12, 0.072], { n: 14, rows: 8 }))));
}

export const views = {
  topics: ["pumpkin"],
  whole: { says: "A pumpkin grows on the ground, on a long vine." },
  parts: {
    says: "The skin has deep lines from top to bottom.",
    build: build,
    shows: [
      { name: 'Skin', hue: 'orange', of: ['pumpkin'], tells: "It is thick and hard." },
      { name: 'Stem', hue: 'cyan', of: ['stalk'], tells: "It joined the pumpkin to the vine." },
      { name: 'Vine', hue: 'blue', of: ['vine'], tells: "It curls round things to hold on." },
    ],
  },
  inside: {
    says: "A pumpkin is hollow. Its seeds hang in stringy bits.",
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Seeds', hue: 'amber', of: ['seeds'], tells: "A pumpkin has about five hundred." },
      { name: 'Stringy bits', hue: 'pink', of: ['strings'], tells: "They hold the seeds." },
    ],
  },
};
