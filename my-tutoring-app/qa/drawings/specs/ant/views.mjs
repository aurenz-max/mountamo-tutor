/** The parts and the inside of the ant. */
import { insect, soft, lump } from '../../kit/insides.mjs';

export const views = {
  topics: ["ant", "ants"],
  whole: { says: "An ant is tiny, but it is very strong." },
  parts: {
    says: "An ant has three body parts and six legs.",
    shows: [
      { name: 'Feelers', hue: 'pink', of: [(n, p) => n === 'limb' && p[0] < -0.57 && p[1] > 0.2], tells: "They smell and touch." },
      { name: 'Jaws', hue: 'orange', of: ['jaw'], tells: "They bite, dig and carry." },
      { name: 'Head', hue: 'amber', of: ['head'], tells: "It has the eyes and mouth." },
      { name: 'Middle', hue: 'purple', of: ['chest'], tells: "All six legs join on here." },
      { name: 'Back part', hue: 'blue', of: ['rear', 'waist'], tells: "It holds the tummy." },
      { name: 'Legs', hue: 'cyan', of: ['limb'], tells: "There are six of them." },
    ],
  },
  inside: {
    says: "An ant has no bones. It keeps food in one tummy to share with its family.",
    build: () => {
      const b = insect({ brain: [-0.5, 0.36, 0.05], mouth: [-0.65, 0.25], food: [[-0.45, 0.28], [-0.2, 0.31], [0.1, 0.27], [0.18, 0.3], [0.3, 0.33]], tummy: [[0.57, 0.32, 0.05], [0.64, 0.3, 0.085], [0.73, 0.27, 0.04]], heart: [[0.27, 0.42], [0.5, 0.485], [0.76, 0.36]], cord: [[-0.42, 0.25], [-0.15, 0.25], [0.1, 0.235], [0.3, 0.235], [0.6, 0.19]], r: 0.02 });
      lump(b, 'share', [[0.31, 0.335, 0.05], [0.41, 0.35, 0.11], [0.52, 0.33, 0.055]]); return b;
    },
    shows: soft({ muscle: null, share: { name: 'Sharing tummy', hue: 'purple', of: ['share'], tells: 'It holds food for other ants.' }, tummy: { name: 'Own tummy', tells: 'It breaks up the food it eats.' } }),
  },
};
