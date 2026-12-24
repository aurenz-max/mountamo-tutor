/** The parts and the inside of the plum. */
import { stone } from '../../kit/plants.mjs';
import { turned } from '../../kit/shapes.mjs';
import { at, turnX, turnY } from '../../kit/solids.mjs';
import { build } from './model.mjs';

function inside(m) {
  m.move(at(-0.55, 0, -0.2), () => stone(m, [0, 0.72, 0], [0.27, 0.38, 0.22]));
  // The cut half is turned toward the child.
  m.move(at(0.95, 0.66, 0.6).multiply(turnY(-16)).multiply(turnX(-26)), () => stone(m, [0, -0.03, 0.02], [0.24, 0.33, 0.16]));
}

export const views = {
  topics: ["plum", "plums"],
  whole: { says: "A plum has smooth, shiny skin." },
  parts: {
    says: "One plum is cut open, so you can see the middle.",
    build: build,
    shows: [
      { name: 'Skin', hue: 'pink', of: ['plum', (s) => s.tag === 'half' || s.tag === 'c1'], tells: "It is smooth and thin." },
      { name: 'Juicy part', hue: 'amber', of: [(s) => /^c[23]$/.test(s.tag ?? '')], tells: "It is sweet to eat.", at: [0.98, 0.19, 0.86] },
      { name: 'Stone', hue: 'purple', of: [(s) => s.part === 'half'], tells: "It is hard. The seed is inside." },
      { name: 'Leaf', hue: 'cyan', of: ['leaf'], tells: "It makes food from sunlight." },
      { name: 'Stem', hue: 'orange', of: ['stalk'], tells: "It held the plum on the tree." },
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
