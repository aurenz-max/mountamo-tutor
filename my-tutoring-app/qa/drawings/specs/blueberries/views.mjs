/** The parts and the inside of the blueberries. */
import { ball, middlesOf } from '../../kit/plants.mjs';
import { build } from './model.mjs';

function inside(m) {
  m.part('seeds', () => { for (const [x, y, z] of middlesOf(m, /^b\d+$/)) for (let i = 0; i < 9; i++) { const a = i * 2.39996, h = 0.75 - (1.5 * i) / 8, r = 0.2 * Math.sqrt(1 - h * h * 0.8); ball(m, [x + r * Math.cos(a), y + 0.19 * h, z + r * Math.sin(a)], [0.026, 0.045, 0.026], { n: 10, rows: 6 }); } });
}

export const views = {
  topics: ["blueberry", "blueberries"],
  whole: { says: "Blueberries are small, round and sweet." },
  parts: {
    says: "Every berry has a little crown on top.",
    build: build,
    shows: [
      { name: 'Crown', hue: 'pink', of: [(s) => /^c\d/.test(s.tag ?? '')], tells: "The flower was here before." },
      { name: 'Berry', hue: 'blue', of: ['berries'], tells: "It is sweet to eat." },
      { name: 'Leaf', hue: 'cyan', of: ['leaves'], tells: "It makes food from sunlight." },
    ],
  },
  inside: {
    says: "A blueberry is full of tiny seeds. They are so small that you eat them.",
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Tiny seeds', hue: 'amber', of: ['seeds'], tells: "A new bush can grow from one." },
    ],
  },
};
