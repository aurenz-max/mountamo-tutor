/** The parts and the inside of the broccoli. */
import { line } from '../../kit/plants.mjs';
import { build } from './model.mjs';

function inside(m) {
  m.part('tubes', () => { for (const [x, y, z] of [[0, 1.75, 0.1], [-0.72, 1.6, 0], [0.74, 1.58, 0], [-1.0, 1.4, 0.2], [1.02, 1.38, 0.22], [-0.45, 1.6, 0.42], [0.45, 1.58, 0.45]]) {
    const fork = [x * 0.62, 0.95 + 0.2 * (y - 1), z * 0.7]; line(m, [[x * 0.16, 0.04, z * 0.3], [x * 0.2, 0.5, z * 0.35], fork, [x, y, z]], (t) => 0.034 - 0.016 * t);
    for (const [dx, dy, dz] of [[-0.26, 0.2, 0.1], [0.26, 0.2, 0.1], [0, 0.34, 0.2]]) line(m, [fork, [x + dx * 0.35, y - 0.1, z + dz * 0.4], [x + dx, y + dy, z + dz]], (t) => 0.02 - 0.01 * t, { n: 8 });
  } });
}

export const views = {
  topics: ["broccoli"],
  whole: { says: "Broccoli looks like a tiny tree." },
  parts: {
    says: "The green top is made of flower buds that have not opened.",
    build: build,
    shows: [
      { name: 'Flower buds', hue: 'cyan', of: ['head'], tells: "You eat them before they open." },
      { name: 'Stem', hue: 'amber', of: ['stalk'], tells: "It holds the top up." },
    ],
  },
  inside: {
    says: "Water goes up the stem. The tubes split again and again.",
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Water tubes', hue: 'blue', of: ['tubes'], tells: "They carry water to every bud." },
    ],
  },
};
