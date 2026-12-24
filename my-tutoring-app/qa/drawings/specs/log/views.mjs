/** The parts and the inside of the log. */
import { line } from '../../kit/plants.mjs';
import { tube } from '../../kit/shapes.mjs';
import { circle, turnY } from '../../kit/solids.mjs';
import { build } from './model.mjs';

function inside(m) {
  m.move(turnY(24), () => {
    m.part('old', () => line(m, [[-1.66, 0.62, 0], [0, 0.62, 0], [1.66, 0.62, 0]], 0.2, { n: 28 }));
    m.part('tubes', () => { for (let i = 0; i < 18; i++) { const a = (i / 18) * 2 * Math.PI; line(m, [[-1.66, 0.62 + 0.43 * Math.cos(a), 0.43 * Math.sin(a)], [1.66, 0.62 + 0.43 * Math.cos(a), 0.43 * Math.sin(a)]], 0.026); } });
    m.part('branch', () => line(m, [[0.42, 0.7, 0.14], [0.48, 1.0, 0.42], [0.5, 1.26, 0.67]], (t) => 0.05 + 0.055 * t));
  });
}

export const views = {
  topics: ["log"],
  whole: { says: "A log is a piece of a tree." },
  parts: {
    says: "The rings show how old the tree was.",
    build: () => {
      const m = build(), dark = { color: '#4a4a4a', gloss: 0.1 };
      m.move(turnY(24), () => m.part('end', () => { for (const r of [0.07, 0.15, 0.23, 0.31, 0.39, 0.47]) tube(m, circle(r, 48).map(([y, z]) => [-1.706, 0.62 + y, z]), 0.011, dark, { n: 6, loop: true, up: [1, 0, 0], over: ['end', 'rim', 'bark'], noShadow: true }); }));
      return m;
    },
    shows: [
      { name: 'Bark', hue: 'amber', of: ['bark', (s) => s.tag === 'rim'], tells: "It is rough, to keep the tree safe." },
      { name: 'Rings', hue: 'cyan', of: ['end'], tells: "The tree grew one each year." },
      { name: 'Branch stub', hue: 'pink', of: ['knot'], tells: "A branch grew here." },
    ],
  },
  inside: {
    says: "The outside wood carried water. The old wood in the middle made the tree strong.",
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Old wood', hue: 'amber', of: ['old'], tells: "It is hard and holds the tree up." },
      { name: 'Water tubes', hue: 'blue', of: ['tubes'], tells: "They carried water to the leaves." },
      { name: 'Branch start', hue: 'pink', of: ['branch'], tells: "The branch began in the middle." },
    ],
  },
};
