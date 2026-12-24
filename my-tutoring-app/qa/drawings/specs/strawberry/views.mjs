/** The parts and the inside of the strawberry. */
import { LIT, line } from '../../kit/plants.mjs';
import { smooth, turned } from '../../kit/shapes.mjs';
import { at, add, dot, sub, turnX } from '../../kit/solids.mjs';
import { build } from './model.mjs';

function inside(m) {
  const seeds = m.solids.filter(s => s.part === 'seeds').map(s => s.hose.pts[0]);
  m.move(at(0.05, 0.93, 0, 38).multiply(turnX(-18)), () => m.part('middle', () => turned(m, smooth([[0.001, -0.62], [0.13, -0.5], [0.23, -0.1], [0.22, 0.3], [0.12, 0.62], [0.001, 0.7]], 24), { n: 28, mat: LIT })));
  const axis = (k) => { const p = []; m.move(at(0.05, 0.93, 0, 38).multiply(turnX(-18)), () => p.push(...m.point([0, k, 0]))); return p; }, low = axis(-0.5), high = axis(0.5);
  m.part('tubes', () => seeds.forEach((s, i) => { if (i % 2) return; const k = Math.max(0, Math.min(1, dot(sub(s, low), sub(high, low)) / dot(sub(high, low), sub(high, low)))), c = add(low, sub(high, low), 0.55 * k + 0.3); line(m, [add(c, sub(s, c), 0.24), add(add(c, sub(s, c), 0.62), sub(high, low), 0.05), add(c, sub(s, c), 0.97)], 0.012, { n: 8 }); }));
}

export const views = {
  topics: ["strawberry", "strawberries"],
  whole: { says: "A strawberry wears its seeds on the outside." },
  parts: {
    says: "Look for the seeds, the leaves and the stem.",
    build: build,
    shows: [
      { name: 'Seeds', hue: 'amber', of: ['seeds'], tells: "There are about two hundred." },
      { name: 'Berry', hue: 'pink', of: ['berry'], tells: "It is sweet and juicy." },
      { name: 'Leaves', hue: 'cyan', of: ['leaves'], tells: "They look like a little hat." },
      { name: 'Stem', hue: 'blue', of: ['stalk'], tells: "It held the berry on the plant." },
    ],
  },
  inside: {
    says: "Thin tubes go from the middle to every seed.",
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Middle', hue: 'pink', of: ['middle'], tells: "It is soft and pale." },
      { name: 'Food tubes', hue: 'blue', of: ['tubes'], tells: "They fed every seed." },
      { name: 'Seeds', hue: 'amber', of: ['seeds'], tells: "Each one can grow a new plant." },
    ],
  },
};
