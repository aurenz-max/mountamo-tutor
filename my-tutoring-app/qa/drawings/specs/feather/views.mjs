/** The parts and the inside of the feather. */
import { carve } from '../../kit/plants.mjs';
import { build } from './model.mjs';

export const views = {
  topics: ["feather"],
  whole: { says: "A feather keeps a bird warm and helps it fly." },
  parts: {
    says: "The hard middle is hollow, so a feather is very light.",
    build: () => carve(build(), 'barbs', ([x, y]) => (y * Math.cos(0.4) - x * Math.sin(0.4) < -0.62 ? 'fluff' : 'barbs')),
    shows: [
      { name: 'Quill', hue: 'amber', of: ['quill'], tells: "It is hard, light and hollow." },
      { name: 'Fluffy part', hue: 'pink', of: ['fluff'], tells: "It keeps the bird warm." },
      { name: 'Flat part', hue: 'blue', of: ['barbs'], tells: "It pushes the air." },
    ],
  },
};
