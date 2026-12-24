/** The parts and the inside of the fly. */
import { insect, soft } from '../../kit/insides.mjs';

export const views = {
  topics: ["housefly", "house fly", "fly insect"],
  whole: { says: "A fly tastes its food with its feet." },
  parts: {
    says: "Big red eyes, clear wings and six legs.",
    shows: [
      { name: 'Eyes', hue: 'pink', of: ['eye'], tells: "They see all around." },
      { name: 'Wings', hue: 'blue', of: ['wing', 'vein'], tells: "They beat very fast." },
      { name: 'Middle', hue: 'purple', of: ['thorax'], tells: "The legs and wings join here." },
      { name: 'Back part', hue: 'orange', of: ['rear'], tells: "It holds the tummy." },
      { name: 'Mouth', hue: 'amber', of: [(n, p) => n === 'limb' && p[0] < -0.42 && p[0] > -0.55 && p[1] < 0.3 && Math.abs(p[2]) < 0.055], tells: "It is soft like a sponge." },
      { name: 'Legs', hue: 'cyan', of: ['limb'], tells: "They can walk on the ceiling." },
    ],
  },
  inside: {
    says: "A fly has no bones. Strong muscles beat its wings two hundred times a second.",
    build: () => insect({ brain: [-0.38, 0.43, 0.05], mouth: [-0.47, 0.16], food: [[-0.44, 0.3], [-0.28, 0.35], [0.05, 0.33], [0.24, 0.33]], tummy: [[0.24, 0.33, 0.04], [0.37, 0.32, 0.1], [0.55, 0.27, 0.05]], heart: [[0.17, 0.45], [0.34, 0.47], [0.55, 0.4], [0.68, 0.28]], cord: [[-0.3, 0.32], [-0.1, 0.27], [0.1, 0.27], [0.28, 0.2], [0.45, 0.17]], muscle: [-0.07, 0.44, 0.19], r: 0.018 }),
    shows: soft({ heart: { tells: 'It is a long tube.' }, muscle: { tells: 'They flap the wings very fast.' } }),
  },
};
