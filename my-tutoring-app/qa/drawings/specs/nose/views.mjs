/** The parts and the inside of the nose. */
import { Body } from '../../kit/flesh.mjs';

export const views = {
  topics: ["nose", "noses", "smell", "smelling"],
  whole: { says: "A nose breathes in air and smells things." },
  parts: {
    says: "Two holes let the air in and out.",
    shows: [
      { name: 'Nostrils', hue: 'blue', of: ['nostril', (n, p) => p[1] < -0.12 && Math.min(...[-1, 1].map(s => Math.hypot((p[0] - s * 0.225) / 0.125, (p[2] - 0.29) / 0.21))) < 0.97], tells: "Air goes in and out here." },
      { name: 'Tip', hue: 'pink', of: [(n, p) => p[2] > 0.42 && p[1] < 0.24], tells: "It is soft, so it bends." },
      { name: 'Sides', hue: 'orange', of: [(n, p) => Math.abs(p[0]) > 0.3 && p[1] < 0.12], tells: "They get wide when you sniff." },
      { name: 'Top of the nose', hue: 'amber', of: ['nose'], tells: "It is hard. Feel the bone!" },
    ],
  },
  inside: {
    says: "Air goes up two tunnels. A spot at the top does the smelling.",
    build: () => {
      const b = new Body(), tube = (name, st, k = 0.03) => b.tube(name, st, { k, axis: [1, 0, 0] });
      for (const s of [1, -1]) { b.tube('air', [[s * 0.225, -0.4, 0.3, 0.085, 0.085], [s * 0.225, -0.22, 0.24, 0.1, 0.1], [s * 0.17, 0.1, 0.02, 0.1, 0.085], [s * 0.13, 0.5, -0.16, 0.1, 0.075], [s * 0.1, 0.86, -0.28, 0.07, 0.06]], { k: 0.01, axis: [1, 0, 0], steps: 7 }); tube('smell', [[s * 0.085, 0.94, -0.26, 0.06, 0.06], [s * 0.085, 1.08, -0.3, 0.055, 0.055]]); tube('bendy', [[s * 0.085, 0.42, 0.24, 0.05, 0.05], [s * 0.12, 0.1, 0.4, 0.06, 0.06], [s * 0.11, -0.16, 0.6, 0.07, 0.065], [s * 0.24, -0.17, 0.5, 0.05, 0.04]]); }
      tube('nose bone', [[0, 1.22, -0.12, 0.08, 0.11], [0, 0.88, 0.02, 0.07, 0.11], [0, 0.6, 0.12, 0.055, 0.13], [0, 0.52, 0.15, 0.03, 0.12]]);
      return b;
    },
    shows: [
      { name: 'Smelling spot', hue: 'purple', of: ['smell'], tells: "It smells food and flowers." },
      { name: 'Nose bone', hue: 'amber', of: ['nose bone'], tells: "It is hard, at the top." },
      { name: 'Bendy part', hue: 'cyan', of: ['bendy'], tells: "It is softer than bone." },
      { name: 'Air tunnels', hue: 'blue', of: ['air'], tells: "They warm the air you breathe." },
    ],
  },
};
