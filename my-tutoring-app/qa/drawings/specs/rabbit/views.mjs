/** The parts and the inside of the rabbit. */
import { backLine, bag, beads, boneIn, bones, chain, depthGain, evenly, heart, named, outside, ribs, skull, spots } from '../../kit/insides.mjs';
import { Body } from '../../kit/flesh.mjs';

export const views = {
  topics: ["rabbit", "bunny", "bunnies"],
  whole: { says: "A rabbit hops and nibbles grass." },
  parts: {
    says: "Long ears listen. Big back legs hop.",
    shows: outside({ ear: { tells: 'It hears danger far away.' }, nose: { tells: 'It twitches as it sniffs.' }, tail: { tells: 'It is a small fluffy puff.' }, feet: null, arm: { name: 'Front legs', hue: 'orange', of: ['arm', 'paw'], tells: 'They dig and land first.' }, head: { of: ['head', 'puff', 'whisker'] }, legs: { name: 'Back legs', of: ['thigh', 'shin', 'foot'], tells: 'They push off for a hop.' } }),
  },
  inside: {
    says: "The back legs are much longer than the front ones. That is why it hops.",
    build: (body) => {
      const b = new Body(), T = named(body, 'body')[0], at = spots(T), n = named(body, 'nose')[0].pts[0];
      beads(b, 'backbone', backLine(T, 0.66, [0.02, 0.96]).map(p => p.slice(0, 3)), 16, { r: 0.02 });
      const s0 = backLine(T, 0.66)[1], h = named(body, 'head')[0].pts[0]; chain(b, 'neck bones', evenly([s0.slice(0, 3), [(s0[0] + h[0]) / 2, (s0[1] + h[1]) / 2 + 0.03, 0], [h[0] + 0.05, h[1], 0]], 5), 0.019);
      ribs(b, T, { r: 0.01, n: 10, span: [0.06, 0.5], sweep: 0.03 });
      boneIn(b, body, ['thigh', 'shin'], { fit: 0.34 }); boneIn(b, body, ['arm', 'foot', 'paw'], { fit: 0.4 });
      beads(b, 'backbone', named(body, 'tail')[0].pts.map(p => p.slice(0, 3)), 4, { r: 0.014, spine: 0 });
      skull(b, body, ['head'], { fit: 0.76 });
      for (const s of [1, -1]) { b.tube('front teeth', [[n[0] + 0.045, n[1] - 0.035, s * 0.01, 0.012, 0.009], [n[0] + 0.045, n[1] - 0.085, s * 0.01, 0.008, 0.008]], { k: 0.002 }); }
      heart(b, at(0.24, -0.35, 0.2).at, 0.075); bag(b, 'tummy', [0.45, 0.58, 0.72].map((t, i) => { const v = at(t, -0.2); return [...v.at, v.r * [0.28, 0.5, 0.3][i], v.w * [0.3, 0.55, 0.3][i]]; }));
      b.gain = depthGain(); return b;
    },
    shows: bones({ tail: null, teeth: { name: 'Front teeth', hue: 'blue', of: ['front teeth'], tells: 'They never stop growing.' }, tummy: { tells: 'It breaks up the grass.' }, legs: { tells: 'They are long, for hopping.' } }),
  },
};
