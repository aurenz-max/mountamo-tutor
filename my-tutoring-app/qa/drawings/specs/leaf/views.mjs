/** The parts and the inside of the leaf. */
import { LIT, ball } from '../../kit/plants.mjs';
import { tube } from '../../kit/shapes.mjs';
import { add, circle } from '../../kit/solids.mjs';
import { build } from './model.mjs';

function inside(m) {
  const tiles = m.solids.find(s => s.tag === 'leaf').faces[0].quads, spots = Array.from({ length: 110 }, (_, i) => tiles[Math.floor(((i * 0.618034) % 1) * (tiles.length - 1))]).map(({ p, n }) => { const c = p.reduce((s, q) => add(s, q, 0.25), [0, 0, 0]); return add(c, n, n[2] > 0 ? 0.03 : -0.03); });
  m.part('makers', () => spots.forEach((c, i) => i % 5 && ball(m, c, [0.036, 0.036, 0.02], { n: 10, rows: 6 })));
  m.part('holes', () => spots.forEach((c, i) => i % 5 || tube(m, circle(1, 18).map(([x, y]) => [c[0] + 0.04 * x, c[1] + 0.062 * y, c[2]]), 0.014, LIT, { n: 8, loop: true })));
}

export const views = {
  topics: ["leaf", "leaves"],
  whole: { says: "A leaf makes food for the plant." },
  parts: {
    says: "The lines in a leaf are called veins.",
    build: build,
    shows: [
      { name: 'Blade', hue: 'blue', of: ['leaf'], tells: "It is flat, to catch the sunlight." },
      { name: 'Veins', hue: 'amber', of: ['veins'], tells: "They carry water and food." },
      { name: 'Stem', hue: 'pink', of: ['stalk'], tells: "It joins the leaf to the plant." },
    ],
  },
  inside: {
    says: "A leaf makes food from sunlight, water and air.",
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Water tubes', hue: 'blue', of: ['veins', 'stalk'], tells: "They bring water to the leaf." },
      { name: 'Food makers', hue: 'amber', of: ['makers'], tells: "They use sunlight to make sugar." },
      { name: 'Air holes', hue: 'pink', of: ['holes'], tells: "They are tiny. Air goes in here." },
    ],
  },
};
