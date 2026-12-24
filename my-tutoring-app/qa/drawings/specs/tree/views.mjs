/** The parts and the inside of the tree. */
import { line, roots } from '../../kit/plants.mjs';
import { build } from './model.mjs';

function inside(m) {
  m.solids = m.solids.filter(s => !/^leaf\d/.test(s.tag ?? '')); // the clumps are enough of a shell
  m.part('old', () => line(m, [[0, 0.1, 0], [0, 1.2, 0], [0, 2.3, 0]], (t) => 0.13 - 0.04 * t, { n: 24 }));
  m.part('tubes', () => { for (const [x, y, z] of [[0, 4.75, 0], [-0.75, 4.4, 0.2], [0.8, 4.4, 0.2], [-1.25, 3.6, 0.1], [1.3, 3.6, 0.1], [-1.5, 2.95, 0.4], [1.55, 2.95, 0.4], [0, 3.8, 0.9]]) {
    const s = Math.sign(x), fork = [x * 0.45, 2.55 + (y - 2.9) * 0.3, z * 0.5]; line(m, [[x * 0.13 + s * 0.12, 0.05, 0.12], [x * 0.04 + s * 0.15, 1.2, 0.14], [x * 0.08 + s * 0.1, 1.9, 0.14], fork, [x, y, z]], (t) => 0.042 - 0.02 * t);
    for (const [dx, dy] of [[-0.42, 0.25], [0.42, 0.25], [0.05, 0.5]]) line(m, [[x * 0.8, fork[1] + (y - fork[1]) * 0.75, z * 0.8], [x + dx * 0.4, y + dy * 0.4, z], [x + dx, y + dy, z + 0.1]], (t) => 0.022 - 0.012 * t, { n: 8 });
  } });
  roots(m, [0, 0.12, 0], { n: 7, wide: 2.0, deep: 1.25, r: 0.14 });
}

export const views = {
  topics: ["tree", "tree trunk", "trees drink"],
  whole: { says: "A tree is a very big plant." },
  parts: {
    says: "Leaves on top, branches to hold them, and one strong trunk.",
    build: build,
    shows: [
      { name: 'Leaves', hue: 'cyan', of: ['leaves'], tells: "They make food from sunlight." },
      { name: 'Branches', hue: 'pink', of: [(s) => s.tag === 'bough'], tells: "They hold the leaves up." },
      { name: 'Trunk', hue: 'amber', of: ['trunk'], tells: "It is strong wood." },
    ],
  },
  inside: {
    says: "Under the ground, roots spread out wide. They drink water and hold the tree up.",
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Water tubes', hue: 'blue', of: ['tubes'], tells: "They carry water up to the leaves." },
      { name: 'Old wood', hue: 'amber', of: ['old'], tells: "It makes the trunk strong." },
      { name: 'Roots', hue: 'purple', of: ['roots'], tells: "They drink water from the soil." },
    ],
  },
};
