/** The parts and the inside of the orange. */
import { ball, wedges } from '../../kit/plants.mjs';
import { at, turnX, turnY } from '../../kit/solids.mjs';
import { build, view } from './model.mjs';

function inside(m) {
  m.move(at(-0.55, 0.82, -0.25, 16), () => wedges(m, view, { n: 10, R: (y) => 0.74 * Math.sqrt(Math.max(0, 1 - (y / 0.72) ** 2)), from: -0.7, to: 0.7 }));
  m.move(at(0.82, 0.7, 0.62).multiply(turnY(-16)).multiply(turnX(-26)), () => m.part('pieces', () => { for (let k = 0; k < 10; k++) m.move(at(0, 0, 0, 36 * k + 18), () => ball(m, [0.38, 0, -0.03], [0.27, 0.1, 0.05], { shape: ([x, y, z]) => [x, y * (0.35 + 1.6 * x), z] })); }));
}

export const views = {
  topics: ["oranges", "orange tree", "orange juice", "an orange grows"],
  whole: { says: "An orange is full of juice." },
  parts: {
    says: "One orange is cut in half, so you can see the pieces.",
    build: build,
    shows: [
      { name: 'Peel', hue: 'amber', of: [(s, q) => !q && (s.part === 'orange' || s.tag === 'cup')], tells: "It is thick, to keep the juice in." },
      { name: 'White part', hue: 'slate', of: [(s, q) => !q && s.tag === 'face'], tells: "It is soft and spongy.", at: [1.03, 1.07, 0.78] },
      { name: 'Juicy pieces', hue: 'orange', of: [(s, q) => !!q && s.tag === 'face'], tells: "They are full of juice.", at: [1.1, 0.86, 0.68] },
      { name: 'Stem end', hue: 'cyan', of: ['stalk'], tells: "It was joined to the tree." },
    ],
  },
  inside: {
    says: "Every orange is made of juicy pieces that fit round the middle.",
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Juicy pieces', hue: 'orange', of: ['pieces'], tells: "They fit together like a ball." },
      { name: 'Seeds', hue: 'cyan', of: ['pips'], tells: "A new tree can grow from one." },
    ],
  },
};
