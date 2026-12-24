/** The parts and the inside of the seal. */
import { backLine, bag, beads, boneIn, bones, chain, depthGain, evenly, heart, named, outside, ribs, skull, spots } from '../../kit/insides.mjs';
import { Body } from '../../kit/flesh.mjs';

export const views = {
  topics: ["seal", "seals"],
  whole: { says: "A seal swims fast and rests on the beach." },
  parts: {
    says: "Flippers push through the water. Whiskers feel for fish.",
    shows: outside({ ear: null, nose: { name: 'Whiskers', of: ['whisker', 'pad', 'nose'], tells: 'They feel fish in dark water.' }, head: { of: ['head', 'chin', 'nostril'] }, feet: { name: 'Front flipper', of: ['flipper', 'claw'], tells: 'It steers in the water.' }, tail: { name: 'Back flippers', of: ['fan'], tells: 'They push the seal along.' }, legs: null }),
  },
  inside: {
    says: "Inside each flipper are finger bones. Thick fat keeps the seal warm.",
    build: (body) => {
      const b = new Body(), T = named(body, 'body')[0], h = named(body, 'head')[0].pts[0], at = spots(T), back = backLine(T, 0.55, [0.0, 0.98]).map(p => [p[0], p[1], p[2], 0]);
      beads(b, 'backbone', back.map((p, i) => [p[0], p[1], p[2], 0.026 - 0.013 * i / back.length]), 20, {}); chain(b, 'neck bones', evenly([back[0], [h[0] + 0.05, h[1] - 0.05, 0]], 4), 0.022);
      ribs(b, T, { r: 0.012, n: 11, span: [0.1, 0.56], fit: 0.76 });
      boneIn(b, body, ['flipper'], { fit: 0.6, least: 0.008 });
      for (const t of named(body, 'body').filter(q => q.pts[0][2])) chain(b, 'leg bones', [[-0.3, 0.27, t.pts[0][2] * 0.7], t.pts[0].slice(0, 3), t.pts.at(-1).slice(0, 3)], 0.022);
      const e = back.at(-1); for (const s of [1, -1]) for (let i = 0; i < 5; i++) { const q = (i - 2) / 2; chain(b, 'leg bones', evenly([[e[0] - 0.01, e[1] - 0.02, s * 0.03], [0.93, 0.115 + 0.045 * q, s * 0.045], [1.07 - 0.03 * q * q, 0.145 + 0.1 * q, s * 0.06]], 4), 0.0075); }
      skull(b, body, ['head', 'pad', 'chin'], { fit: 0.78 });
      // Fat lies under the skin all round. Only the strip along the belly is drawn, so the rest shows.
      b.tube('fat', [0.16, 0.35, 0.55, 0.72, 0.86].map((t, i) => { const v = at(t, -0.86); return [...v.at, v.r * 0.1, v.w * 0.5]; }), { k: 0.01 });
      heart(b, at(0.26, -0.25, 0.2).at, 0.085); bag(b, 'tummy', [0.4, 0.5, 0.62].map((t, i) => { const v = at(t, -0.15); return [...v.at, v.r * [0.26, 0.42, 0.26][i], v.w * [0.26, 0.45, 0.26][i]]; }));
      b.gain = depthGain(); return b;
    },
    shows: bones({ heart: { tells: 'It slows down for a long dive.' }, tail: { name: 'Fat', hue: 'blue', of: ['fat'], tells: 'It keeps the seal warm.' }, legs: { name: 'Flipper bones', of: ['leg bones'], tells: 'They look like finger bones.' } }),
  },
};
