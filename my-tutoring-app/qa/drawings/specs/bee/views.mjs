/** The parts and the inside of the bee. */
import { insect, soft, lump } from '../../kit/insides.mjs';

export const views = {
  topics: ["bee", "bees", "honeybee", "honeybees"],
  whole: { says: "A honeybee visits flowers to make honey." },
  parts: {
    says: "Two wings on each side. Yellow pollen on its back legs.",
    shows: [
      { name: 'Feelers', hue: 'pink', of: ['leg'], tells: "They smell the flowers." },
      { name: 'Eyes', hue: 'purple', of: ['eye'], tells: "They see colors we cannot." },
      { name: 'Wings', hue: 'blue', of: ['wing', 'vein'], tells: "They buzz when they beat." },
      { name: 'Pollen', hue: 'amber', of: ['pollen'], tells: "It is powder from flowers." },
      { name: 'Legs', hue: 'cyan', of: ['limb'], tells: "They carry the pollen home." },
      { name: 'Back part', hue: 'orange', of: ['abdomen'], tells: "It has stripes and a sting." },
    ],
  },
  inside: {
    says: "A bee has two tummies. One is only for carrying sweet flower juice home.",
    build: () => {
      const b = insect({ brain: [-0.28, 0.03, 0.045], mouth: [-0.35, -0.16], food: [[-0.27, -0.09], [0.0, -0.07], [0.2, -0.05], [0.3, -0.07]], tummy: [[0.5, -0.11, 0.05], [0.6, -0.15, 0.085], [0.74, -0.22, 0.045]], heart: [[0.24, 0.05], [0.45, 0.045], [0.65, -0.055], [0.82, -0.2]], muscle: [0.02, 0.03, 0.17], r: 0.018 });
      lump(b, 'honey', [[0.27, -0.06, 0.045], [0.35, -0.08, 0.095], [0.44, -0.1, 0.05]]); lump(b, 'sting', [[0.76, -0.27, 0.03], [0.83, -0.3, 0.034], [0.9, -0.335, 0.014], [1.0, -0.39, 0.004]]); return b;
    },
    shows: soft({ brain: { hue: 'cyan' }, nerve: null, honey: { name: 'Honey tummy', hue: 'amber', of: ['honey'], tells: 'It carries sweet flower juice.' }, tummy: { name: 'Food tummy' }, sting: { name: 'Sting', hue: 'purple', of: ['sting'], tells: 'It keeps the hive safe.' } }),
  },
};
