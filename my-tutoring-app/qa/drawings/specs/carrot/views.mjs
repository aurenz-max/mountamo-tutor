/** The parts and the inside of the carrot. */
import { LIT, line } from '../../kit/plants.mjs';
import { tube } from '../../kit/shapes.mjs';
import { at, circle } from '../../kit/solids.mjs';
import { build } from './model.mjs';

function inside(m) {
  m.move(at(-0.45, 0.42, 0.25, -68), () => {
    const R = (y) => { const P = [[-1.72, 0.03], [-1.4, 0.1], [-0.85, 0.2], [-0.2, 0.31], [0.35, 0.4], [0.62, 0.36]], i = Math.min(P.length - 2, Math.max(0, P.findIndex(p => p[0] > y) - 1)), [a, b] = [P[i], P[i + 1]]; return a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0]); };
    m.part('middle', () => tube(m, Array.from({ length: 24 }, (_, i) => [0, -1.62 + (2.3 * i) / 23, 0]), (t) => 0.42 * R(-1.62 + 2.24 * t), LIT, { n: 24 }));
    m.part('store', () => { for (let i = 0; i < 12; i++) { const y = -1.25 + 0.155 * i; tube(m, circle(R(y) * 0.8, 36).map(([x, z]) => [x, y, z]), 0.02, LIT, { n: 8, loop: true, up: [0, 1, 0] }); } });
    m.part('thin', () => { for (let i = 0; i < 9; i++) { const y = -1.3 + 0.2 * i, a = i * 2.4, r = R(y), c = Math.cos(a), s = Math.sin(a); line(m, [[r * 0.4 * c, y + 0.05, r * 0.4 * s], [r * c, y, r * s], [(r + 0.22) * c, y - 0.12, (r + 0.22) * s]], (t) => 0.018 * (1 - 0.6 * t), { n: 8 }); } });
  });
}

export const views = {
  topics: ["carrot"],
  whole: { says: "A carrot is a root. It grows down into the soil." },
  parts: {
    says: "You eat the orange root. The green leaves grow up into the light.",
    build: build,
    shows: [
      { name: 'Root', hue: 'orange', of: ['root'], tells: "It stores food for the plant." },
      { name: 'Leaves', hue: 'cyan', of: ['tops'], tells: "They make food from sunlight." },
    ],
  },
  inside: {
    says: "Water goes up the middle of the carrot to the leaves.",
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Middle', hue: 'blue', of: ['middle'], tells: "It carries water up." },
      { name: 'Thin roots', hue: 'pink', of: ['thin'], tells: "They drink water from the soil." },
      { name: 'Food store', hue: 'orange', of: ['store'], tells: "The plant saves sugar here." },
    ],
  },
};
