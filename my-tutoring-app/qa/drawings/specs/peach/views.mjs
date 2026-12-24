/** The parts and the inside of the peach. */
import { stone } from '../../kit/plants.mjs';
import { turned } from '../../kit/shapes.mjs';
import { at, turnX, turnY } from '../../kit/solids.mjs';
import { build } from './model.mjs';

function inside(m) {
  m.move(at(-0.45, 0, -0.25), () => stone(m, [0, 0.86, 0], [0.36, 0.47, 0.3]));
  // The cut half is turned toward the child.
  m.move(at(1.12, 0.74, 0.62).multiply(turnY(-16)).multiply(turnX(-26)), () => stone(m, [0, -0.03, 0.02], [0.24, 0.33, 0.16]));
}

export const views = {
  topics: ["peach", "peaches"],
  whole: { says: "A peach has soft, fuzzy skin." },
  parts: {
    says: "One peach is cut open, so you can see the middle.",
    build: build,
    shows: [
      { name: 'Skin', hue: 'pink', of: ['peach', (s) => s.tag === 'half' || s.tag === 'c1'], tells: "It feels like soft fuzz." },
      { name: 'Juicy part', hue: 'amber', of: [(s) => /^c[23]$/.test(s.tag ?? '')], tells: "It is sweet to eat.", at: [1.15, 0.27, 0.88] },
      { name: 'Stone', hue: 'purple', of: [(s) => s.part === 'half'], tells: "It is hard. The seed is inside." },
      { name: 'Leaf', hue: 'cyan', of: ['leaf'], tells: "It makes food from sunlight." },
    ],
  },
  inside: {
    says: "The stone is a hard case. A seed is hidden inside it.",
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Stone', hue: 'amber', of: ['stone'], tells: "It is hard, to keep the seed safe." },
      { name: 'Seed', hue: 'orange', of: ['seed'], tells: "A new tree can grow from it." },
    ],
  },
};
