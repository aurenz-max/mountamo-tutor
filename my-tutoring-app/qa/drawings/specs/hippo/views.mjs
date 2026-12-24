/** The parts and the inside of the hippo. */
import { backLine, bag, beads, bone, bones, chain, depthGain, evenly, heart, named, outside, ribs, skull, spots } from '../../kit/insides.mjs';
import { Body } from '../../kit/flesh.mjs';

export const views = {
  topics: ["hippo", "hippopotamus"],
  whole: { says: "A hippo spends the day in the water." },
  parts: {
    says: "Eyes, ears and nose sit on top, so they stay out of the water.",
    shows: outside({ eyes: { name: 'Eye', hue: 'pink', of: ['eye', 'lid'], tells: 'It looks out over the water.' }, nose: null, ear: { tells: 'It flicks the water out.' }, head: { of: ['head', 'dark', 'hair'], tells: 'It has a huge mouth.' }, feet: { name: 'Toenails', of: [/nail/], tells: 'There are four on each foot.' }, tail: null, legs: { tells: 'They are short and thick.' } }),
  },
  inside: {
    says: "Long teeth hide inside a very big mouth.",
    build: (body) => {
      const b = new Body(), T = named(body, 'body')[0], at = spots(T);
      beads(b, 'backbone', backLine(T, 0.62, [0.02, 0.97]).map(p => [p[0], p[1], p[2]]), 16, { r: 0.034 });
      chain(b, 'neck bones', evenly([[-0.76, 1.03, 0], [-0.9, 1.0, 0], [-1.03, 1.0, 0]], 5), 0.034);
      ribs(b, T, { r: 0.017, n: 11 });
      for (const n of ['LF', 'LH', 'RF', 'RH']) { const P = named(body, `${n} leg`).map(t => t.pts), all = P.flat().filter(p => p[1] < 0.62).sort((a, c) => c[1] - a[1]), top = all[0], low = all.at(-1), mid = all[Math.floor(all.length / 2)], z = top[2]; chain(b, 'leg bones', [[top[0], 0.74, z * 0.9], [mid[0] + (n[1] === 'F' ? 0.05 : -0.05), 0.4, z], [low[0] + 0.02, 0.13, low[2]]], 0.045); for (const t of named(body, `${n} nail`)) bone(b, 'leg bones', [low[0] + 0.02, 0.12, low[2]], t.pts[0], 0.018); }
      skull(b, body, ['head'], { fit: 0.74 });
      const E = body.eyes[0].at, m = body.tubes.filter(t => t.name === 'dark' && t.pts.length > 10)[0].pts, tip = m[Math.round(m.length * 0.72)], q = m[Math.round(m.length * 0.42)];
      for (const s of [1, -1]) { b.tube('big teeth', [[tip[0] + 0.03, tip[1] - 0.05, s * 0.13, 0.026, 0.024], [tip[0], tip[1] + 0.03, s * 0.135, 0.022, 0.02], [tip[0] + 0.02, tip[1] + 0.11, s * 0.13, 0.008, 0.008]], { k: 0.004 }); b.tube('big teeth', [[q[0] - 0.02, q[1] + 0.05, s * 0.13, 0.02, 0.018], [q[0] - 0.03, q[1] - 0.04, s * 0.135, 0.008, 0.008]], { k: 0.004 }); }
      const h = at(0.25, -0.25, 0.2); heart(b, h.at, 0.13); const g = [0.45, 0.58, 0.7].map(t => at(t, -0.15)); bag(b, 'tummy', g.map((v, i) => [...v.at, v.r * [0.3, 0.5, 0.35][i], v.w * [0.4, 0.6, 0.4][i]]));
      b.gain = depthGain(); return b;
    },
    shows: bones({ tail: null, teeth: { name: 'Teeth', hue: 'blue', of: ['big teeth'], tells: 'They are longer than your arm.' }, tummy: { tells: 'It is full of grass.' }, legs: { tells: 'They are short and thick.' } }),
  },
};
