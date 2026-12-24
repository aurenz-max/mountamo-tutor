/** The parts and the inside of the grapes. */
import { ball, line, middlesOf } from '../../kit/plants.mjs';
import { build } from './model.mjs';

function inside(m) {
  for (const c of middlesOf(m, /^g\d+$/)) {
    m.part('stems', () => line(m, [[0, c[1] + 0.34, 0], [c[0] * 0.4, c[1] + 0.3, c[2] * 0.4], [c[0] * 0.82, c[1] + 0.22, c[2] * 0.82]], 0.024));
    m.part('seeds', () => { for (const s of [-1, 1]) ball(m, [c[0] + s * 0.055, c[1] - 0.04, c[2]], [0.038, 0.08, 0.038], { n: 12, rows: 8 }); });
  }
  m.part('stems', () => line(m, [[0, 0.95, 0], [0, 0, 0], [0, -0.95, 0]], (t) => 0.05 - 0.03 * t));
}

export const views = {
  topics: ["grape"],
  whole: { says: "Grapes grow in a bunch on a vine." },
  parts: {
    says: "Many grapes hang from one stem.",
    build: build,
    shows: [
      { name: 'Grapes', hue: 'purple', of: ['grapes'], tells: "Each one is a small fruit." },
      { name: 'Stem', hue: 'amber', of: ['stalk'], tells: "It held the bunch on the vine." },
      { name: 'Leaf', hue: 'cyan', of: ['leaf'], tells: "It makes food from sunlight." },
    ],
  },
  inside: {
    says: "Every grape has its own little stem. Some grapes have seeds.",
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Little stems', hue: 'amber', of: ['stalk', 'stems'], tells: "They bring water to each grape." },
      { name: 'Seeds', hue: 'orange', of: ['seeds'], tells: "A new vine can grow from one." },
    ],
  },
};
