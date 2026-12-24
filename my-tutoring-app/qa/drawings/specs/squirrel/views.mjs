/** The parts and the inside of the squirrel. */
import { backLine, bag, beads, boneIn, bones, chain, depthGain, evenly, heart, named, outside, ribs, skull, spots } from '../../kit/insides.mjs';
import { Body } from '../../kit/flesh.mjs';

export const views = {
  topics: ["squirrel"],
  whole: { says: "A squirrel hides nuts for the winter." },
  parts: {
    says: "A big fluffy tail keeps it warm. Strong teeth open the nut.",
    shows: outside({ ear: { of: ['ear', 'hairs'], tells: 'It hears danger.' }, nose: null, head: { of: ['head', 'chin', 'nose', 'whisker'] }, feet: { name: 'Feet', of: ['foot'], tells: 'They grip the tree.' }, food: { name: 'Acorn', hue: 'pink', of: ['nut', 'cup'], tells: 'It is a nut to eat.' }, tail: { tells: 'It keeps the squirrel warm.' }, legs: { of: ['haunch', 'arm'], tells: 'They leap from tree to tree.' } }),
  },
  inside: {
    says: "The tail is mostly fur. Only thin bones run through the middle.",
    build: (body) => {
      const b = new Body(), T = named(body, 'body')[0], h = named(body, 'head')[0].pts[0], at = spots(T), back = backLine(T, 0.62, [0.05, 0.97]).map(p => p.slice(0, 3));
      beads(b, 'backbone', back, 14, { r: 0.018 }); chain(b, 'neck bones', evenly([back[0], [(back[0][0] + h[0]) / 2 + 0.01, (back[0][1] + h[1]) / 2, 0], [h[0] + 0.03, h[1] - 0.03, 0]], 4), 0.016);
      ribs(b, T, { r: 0.0085, n: 9, span: [0.12, 0.58], sweep: 0.02 });
      for (const t of named(body, 'haunch')) { const P = t.pts, s = Math.sign(P[0][2]); chain(b, 'leg bones', [[P[0][0] + 0.02, P[0][1] + 0.02, P[0][2] * 0.7], [P.at(-1)[0] - 0.02, P.at(-1)[1] + 0.05, P.at(-1)[2]], [0.13, 0.06, s * 0.185]], 0.017); }
      boneIn(b, body, ['arm'], { fit: 0.34 }); boneIn(b, body, ['foot'], { fit: 0.4 });
      beads(b, 'tail bones', named(body, 'tail')[0].pts.map(p => [p[0], p[1], p[2], 0.012]), 22, { spine: 0 });
      skull(b, body, ['head', 'chin'], { fit: 0.78 });
      heart(b, at(0.36, -0.35, 0.3).at, 0.055); bag(b, 'tummy', [0.55, 0.65, 0.78].map((t, i) => { const v = at(t, -0.3); return [...v.at, v.r * [0.26, 0.42, 0.26][i], v.w * [0.26, 0.45, 0.26][i]]; }));
      b.gain = depthGain(); return b;
    },
    shows: bones({ tail: { tells: 'They are thin under the fur.' }, tummy: { tells: 'It breaks up nuts and seeds.' }, legs: { tells: 'They help it leap and climb.' } }),
  },
};
