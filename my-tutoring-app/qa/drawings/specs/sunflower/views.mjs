/** The parts and the inside of the sunflower. */
import { ball, line, roots } from '../../kit/plants.mjs';
import { at, turnX } from '../../kit/solids.mjs';
import { build } from './model.mjs';

function inside(m) {
  m.move(at(0, 2.55, 0).multiply(turnX(-8)), () => m.part('seeds', () => { for (let i = 0; i < 90; i++) { const r = 0.49 * Math.sqrt((i + 0.5) / 90), a = i * 2.39996; m.move(at(r * Math.cos(a), r * Math.sin(a), 0.05, (a * 180) / Math.PI), () => ball(m, [0, 0, 0], [0.042, 0.022, 0.06], { n: 10, rows: 6 })); } }));
  m.part('tubes', () => { for (const d of [-0.03, 0.03]) line(m, [[d, -0.05, 0.05], [0.05 + d, 1.1, 0.05], [0.02 + d, 2.05, 0.02]], 0.017); line(m, [[0.02, 0.62, 0.05], [-0.35, 1.03, 0.08], [-0.95, 0.9, 0.1]], (t) => 0.02 - 0.01 * t); line(m, [[0.05, 1.0, 0.05], [0.4, 1.4, 0.08], [0.93, 1.25, 0.1]], (t) => 0.02 - 0.01 * t); });
  roots(m, [0, 0.02, 0], { n: 8, wide: 0.62, deep: 0.62, r: 0.04 });
}

export const views = {
  topics: ["sunflower"],
  whole: { says: "A sunflower can grow taller than a grown-up." },
  parts: {
    says: "Yellow petals go round a big brown middle.",
    build: build,
    shows: [
      { name: 'Petals', hue: 'amber', of: ['petals'], tells: "They call the bees." },
      { name: 'Middle', hue: 'purple', of: ['middle'], tells: "It is hundreds of tiny flowers." },
      { name: 'Leaves', hue: 'cyan', of: ['leaves'], tells: "They make food from sunlight." },
      { name: 'Stem', hue: 'blue', of: ['stem'], tells: "It is strong and tall." },
    ],
  },
  inside: {
    says: "Every tiny flower in the middle makes one seed.",
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Seeds', hue: 'amber', of: ['seeds'], tells: "You and the birds can eat them." },
      { name: 'Water tubes', hue: 'blue', of: ['tubes'], tells: "They carry water up to the flower." },
      { name: 'Roots', hue: 'purple', of: ['roots'], tells: "They drink water from the soil." },
    ],
  },
};
