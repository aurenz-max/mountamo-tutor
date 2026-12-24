/** The parts and the inside of the bug. */
import { insect, soft, lump } from '../../kit/insides.mjs';

export const views = {
  topics: ["shield bug", "stink bug", "bug", "bugs"],
  whole: { says: "This is a shield bug. Its back looks like a shield." },
  parts: {
    says: "Six legs, two feelers and a hard back.",
    shows: [
      { name: 'Feelers', hue: 'pink', of: ['feeler'], tells: "They smell and touch." },
      { name: 'Head', hue: 'amber', of: ['head'], tells: "It has a straw for a mouth." },
      { name: 'Hard back', hue: 'blue', of: ['back', 'under'], tells: "It covers the wings." },
      { name: 'Legs', hue: 'orange', of: ['limb'], tells: "There are six of them." },
    ],
  },
  inside: {
    says: "A bug has no bones. Its hard back keeps the soft inside safe.",
    build: () => {
      const b = insect({ brain: [-0.55, 0.18, 0.03], mouth: [-0.63, 0.15], food: [[-0.45, 0.19], [-0.2, 0.2], [0.02, 0.2]], tummy: [[0.03, 0.2, 0.05, 0.08], [0.15, 0.2, 0.08, 0.17], [0.32, 0.18, 0.05, 0.09]], heart: [[-0.12, 0.3], [0.15, 0.32], [0.46, 0.22]], muscle: [-0.25, 0.22, 0.14], r: 0.018 });
      for (const s of [1, -1]) lump(b, 'smell', [[-0.13, 0.17, s * 0.2, 0.02, 0.02], [-0.06, 0.17, s * 0.25, 0.045, 0.055], [0.04, 0.17, s * 0.27, 0.025, 0.03]]); return b;
    },
    shows: soft({ nerve: null, smell: { name: 'Smelly bags', hue: 'purple', of: ['smell'], tells: 'They make a stink to stay safe.' }, tummy: { tells: 'It is full of plant juice.' } }),
  },
};
