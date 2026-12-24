/** The parts and the inside of the spider. */
import { insect, soft, lump } from '../../kit/insides.mjs';

export const views = {
  topics: ["spider", "spiders"],
  whole: { says: "A spider has eight legs. It is not an insect." },
  parts: {
    says: "Two body parts, eight legs and eight eyes.",
    shows: [
      { name: 'Eyes', hue: 'cyan', of: ['eye'], tells: "Most spiders have eight." },
      { name: 'Fangs', hue: 'pink', of: ['jaw', 'fang'], tells: "They bite the bugs it eats." },
      { name: 'Front part', hue: 'amber', of: ['front'], tells: "All eight legs join on here." },
      { name: 'Back part', hue: 'orange', of: ['rear', (n, p) => n === 'leg' && p[0] > 0.68 && Math.abs(p[2]) < 0.08], tells: "It makes the silk." },
      { name: 'Legs', hue: 'blue', of: ['leg', 'joint', 'bristle'], tells: "There are eight of them." },
    ],
  },
  inside: {
    says: "Silk is made inside, near the tail. It comes out as a strong thread.",
    build: () => {
      const b = insect({ brain: [-0.2, 0.31, 0.055], mouth: [-0.38, 0.2], food: [[-0.26, 0.23], [-0.05, 0.27], [0.08, 0.29], [0.2, 0.34]], tummy: [[0.2, 0.34, 0.05], [0.34, 0.38, 0.115], [0.5, 0.36, 0.05]], heart: [[0.1, 0.4], [0.22, 0.54], [0.38, 0.585], [0.56, 0.5]], r: 0.022 });
      for (const s of [1, -1]) { lump(b, 'bite', [[-0.29, 0.34, s * 0.075, 0.026, 0.026], [-0.35, 0.32, s * 0.06, 0.03, 0.026], [-0.43, 0.2, s * 0.04, 0.009, 0.009]]); for (let i = 0; i < 4; i++) lump(b, 'air', [[0.17 + 0.026 * i, 0.2, s * 0.12, 0.034, 0.03], [0.185 + 0.026 * i, 0.255, s * 0.13, 0.008, 0.026]], 0.001); }
      for (const [x, y, z, r] of [[0.5, 0.25, 0.08, 0.045], [0.5, 0.25, -0.08, 0.045], [0.57, 0.33, 0.05, 0.038], [0.47, 0.19, 0.0, 0.038]]) lump(b, 'silk', [[x, y, z, r, r], [x + 0.08, y - 0.01, z * 0.8, r * 0.65, r * 0.65], [0.7, 0.24, z * 0.4, 0.009, 0.009], [0.78, 0.216, z * 0.4, 0.007, 0.007]]);
      return b;
    },
    shows: soft({ muscle: null, nerve: null, air: { name: 'Air pockets', hue: 'blue', of: ['air'], tells: 'They breathe in air.' }, silk: { name: 'Silk makers', hue: 'cyan', of: ['silk'], tells: 'They make thread for the web.' }, bite: { name: 'Bite juice', hue: 'purple', of: ['bite'], tells: 'It makes a bug keep still.' }, tummy: { tells: 'It soaks up bug soup.' }, brain: { tells: 'It is big for its size.' } }),
  },
};
