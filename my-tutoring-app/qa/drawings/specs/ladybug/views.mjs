/** The parts and the inside of the ladybug. */
import { insect, soft } from '../../kit/insides.mjs';

export const views = {
  topics: ["ladybug", "ladybugs", "ladybird"],
  whole: { says: "A ladybug is a small beetle with spots." },
  parts: {
    says: "The red shell is a pair of hard wing covers.",
    shows: [
      { name: 'Feelers', hue: 'pink', of: [(n, p) => n === 'limb' && p[0] < -0.6 && p[1] > 0.14], tells: "They smell and touch." },
      { name: 'Head', hue: 'amber', of: ['head'], tells: "It eats tiny green bugs." },
      { name: 'Collar', hue: 'purple', of: ['collar'], tells: "It covers the neck." },
      { name: 'Shell', hue: 'blue', of: ['shell', 'under'], tells: "It covers the soft wings." },
      { name: 'Legs', hue: 'orange', of: ['limb'], tells: "There are six of them." },
    ],
  },
  inside: {
    says: "Long wings are folded up under the shell. The shell opens and they pop out to fly.",
    build: () => {
      const b = insect({ brain: [-0.53, 0.19, 0.035], mouth: [-0.62, 0.14], food: [[-0.45, 0.17], [-0.28, 0.19], [-0.16, 0.2]], tummy: [[-0.17, 0.2, 0.06, 0.1], [0.02, 0.2, 0.12, 0.23], [0.24, 0.19, 0.09, 0.15]], heart: [[-0.26, 0.4], [0.0, 0.47], [0.25, 0.41], [0.38, 0.31]], cord: [[-0.45, 0.13], [-0.2, 0.09], [0.1, 0.08], [0.32, 0.1]], r: 0.019 });
      // Each wing lies along the back, with its tip tucked under.
      const top = (x, z) => 0.25 + 0.215 * Math.sqrt(Math.max(0, 1 - (z / 0.4) ** 2 - ((x - 0.03) / 0.52) ** 2));
      for (const s of [1, -1]) b.sheet('wings', Array.from({ length: 24 }, (_, i) => { const u = i / 23, x = -0.25 + 0.64 * u, wide = 0.2 * Math.sin(Math.PI * (0.16 + 0.76 * u)) ** 0.7; return Array.from({ length: 9 }, (_, j) => { const z = 0.045 + wide * (j / 8); return [x, top(x, z), s * z]; }); }));
      return b;
    },
    shows: soft({ wings: { name: 'Folded wings', hue: 'blue', of: ['wings'], tells: 'They open out to fly.' }, muscle: null, heart: { tells: 'It is a long tube.' }, tummy: { tells: 'It is full of tiny bugs.' } }),
  },
};
