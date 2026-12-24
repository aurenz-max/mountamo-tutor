/** The parts and the inside of the octopus. */
import { insect, soft, heart, lump, named, pipe } from '../../kit/insides.mjs';

export const views = {
  topics: ["octopus", "octopuses"],
  whole: { says: "An octopus is soft and clever." },
  parts: {
    says: "Eight arms with round suckers that hold on.",
    shows: [
      { name: 'Eyes', hue: 'cyan', of: ['eye'], tells: "They see very well." },
      { name: 'Soft bag', hue: 'amber', of: ['bag'], tells: "All its insides are in here." },
      { name: 'Suckers', hue: 'pink', of: ['sucker'], tells: "They hold on and taste." },
      { name: 'Arms', hue: 'blue', of: ['arm', 'web'], tells: "There are eight of them." },
    ],
  },
  inside: {
    says: "An octopus has three hearts and no bones at all.",
    build: (body) => {
      const b = insect({ brain: [-0.13, 0.5, 0.055], mouth: [-0.1, 0.22], food: [[-0.09, 0.4], [-0.02, 0.55], [0.08, 0.66]], tummy: [[0.08, 0.68, 0.05], [0.17, 0.78, 0.085], [0.26, 0.88, 0.05]], r: 0.022 });
      heart(b, [0.03, 0.8, 0.09], 0.065); for (const s of [1, -1]) { heart(b, [0.16, 0.6, s * 0.13], 0.045); for (let i = 0; i < 8; i++) { const q = i / 7, c = [0.2 + 0.13 * q, 0.68 + 0.24 * q, s * (0.15 - 0.05 * q)], l = 0.05 * (1 - 0.7 * q); lump(b, 'gills', [[c[0] - l * 0.4, c[1] + l * 0.4, c[2], 0.012, 0.012], [c[0] + l, c[1] - l * 0.55, c[2], 0.012, 0.012]], 0.002); } }
      lump(b, 'ink', [[-0.03, 0.44, 0.1, 0.01, 0.01], [0.04, 0.53, 0.09, 0.022, 0.022], [0.09, 0.6, 0.05, 0.04, 0.04]]);
      lump(b, 'beak', [[-0.13, 0.17, 0, 0.05, 0.05], [-0.13, 0.12, 0, 0.034, 0.03], [-0.16, 0.08, 0, 0.008, 0.01]]);
      for (const t of named(body, 'arm')) pipe(b, 'arm nerve', [[-0.13, 0.42, 0], ...t.pts.filter((_, i) => i % 5 === 0).slice(0, -1)], (u) => 0.021 * (1 - 0.75 * u));
      return b;
    },
    shows: soft({ muscle: { name: 'Arm nerves', of: ['arm nerve'], tells: 'They help each arm feel.' }, nerve: null, heart: { name: 'Three hearts', tells: 'They pump blue blood around.' }, gills: { name: 'Gills', hue: 'cyan', of: ['gills'], tells: 'They breathe under the water.' }, ink: { name: 'Ink bag', hue: 'purple', of: ['ink'], tells: 'It squirts a dark cloud to hide.' }, beak: { name: 'Beak', hue: 'slate', of: ['beak'], tells: 'It is the only hard part.' }, brain: { tells: 'It is big and clever.' } }),
  },
};
