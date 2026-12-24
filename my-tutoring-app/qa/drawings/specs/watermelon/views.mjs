/** The parts and the inside of the watermelon. */
import { build } from './model.mjs';

export const views = {
  topics: ["watermelon"],
  whole: { says: "A watermelon is nearly all water." },
  parts: {
    says: "This is one slice. The seeds sit in the pink part.",
    build: build,
    shows: [
      { name: 'Seeds', hue: 'amber', of: ['seeds'], tells: "A new vine can grow from one." },
      { name: 'Juicy part', hue: 'pink', of: [(s, q) => !!q && /^#(c4182a|d98a86)$/.test(q.mat.color)], tells: "It is sweet and full of water.", at: [0, 0.75, 0.34] },
      { name: 'White part', hue: 'slate', of: [(s, q) => !!q], tells: "It is crunchy and not sweet.", at: [-0.93, 0.44, 0.34] },
      { name: 'Rind', hue: 'cyan', of: [(s, q) => !q && /^(rind|slice)$/.test(s.part)], tells: "It is hard, to keep the water in.", at: [0.98, 0.35, 0.34] },
    ],
  },
};
