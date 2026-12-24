/** The parts and the inside of the kangaroo. */
import { backLine, beads, boneIn, bones, chain, depthGain, evenly, named, outside, ribs, skull, spots } from '../../kit/insides.mjs';
import { Body } from '../../kit/flesh.mjs';

export const views = {
  topics: ["kangaroo", "joey"],
  whole: { says: "A kangaroo jumps on two big back feet." },
  parts: {
    says: "The tail holds it up like a chair. Big feet push off the ground.",
    shows: outside({ ear: { tells: 'It turns to hear.' }, nose: null, head: { of: ['head', 'lip', 'nose'] }, feet: { name: 'Feet', of: ['foot', 'claw'], tells: 'They are long, for jumping.' }, arm: { name: 'Arms', hue: 'pink', of: ['arm', 'hand'], tells: 'They hold food.' }, tail: { tells: 'It holds the kangaroo up.' }, legs: { of: ['thigh', 'shin'], tells: 'They jump very far.' } }),
  },
  inside: {
    says: "A baby kangaroo is called a joey. It grows in a warm pouch on its mother's tummy.",
    build: (body) => {
      const b = new Body(), T = named(body, 'body')[0], N = named(body, 'neck')[0].pts, back = backLine(T, 0.62, [0.04, 0.96]).map(p => p.slice(0, 3));
      beads(b, 'backbone', back, 15, { r: 0.021 }); chain(b, 'neck bones', evenly([back[0], N[Math.round(N.length * 0.7)].slice(0, 3), N.at(-1).slice(0, 3)], 6), 0.017);
      ribs(b, T, { r: 0.0095, n: 9, span: [0.1, 0.55], sweep: 0.03 });
      boneIn(b, body, ['thigh', 'shin'], { fit: 0.38 }); boneIn(b, body, ['foot'], { fit: 0.5 }); boneIn(b, body, ['arm', 'hand'], { fit: 0.42 });
      beads(b, 'tail bones', named(body, 'tail')[0].pts.map(p => [p[0], p[1], p[2], Math.max(0.006, p[3] * 0.24)]), 18, { spine: 0.6 });
      skull(b, body, ['head'], { fit: 0.78 });
      // The pouch opens at the top. The joey lies in it, its head up.
      const v = spots(T)(0.66, -0.62), [x, y] = v.at, P = (dx, dy, r, w = r, z = 0.13) => [x + dx, y + dy, z, r, w];
      b.tube('pouch', [P(-0.03, 0.105, 0.012, 0.012, 0.02), P(-0.075, 0.02, 0.012, 0.012, 0.06), P(-0.06, -0.09, 0.013, 0.013, 0.1), P(0.03, -0.13, 0.013, 0.013, 0.13), P(0.11, -0.07, 0.013, 0.013, 0.16), P(0.12, 0.02, 0.012, 0.012, 0.17)], { k: 0.004, steps: 8 });
      b.tube('joey', [P(0.0, 0.0, 0.055, 0.045), P(0.035, -0.055, 0.058, 0.045)], { k: 0.02 }); b.tube('joey', [P(-0.01, 0.075, 0.04, 0.038), P(-0.055, 0.06, 0.02, 0.02)], { k: 0.02 }); for (const d of [0, 0.03]) b.tube('joey', [P(0.0 + d, 0.105, 0.014, 0.01), P(0.025 + d, 0.155, 0.007, 0.006)], { k: 0.008 });
      b.tube('joey', [P(0.085, -0.03, 0.013, 0.013), P(0.095, 0.03, 0.007, 0.007)], { k: 0.01 });
      b.gain = depthGain(); return b;
    },
    shows: bones({ heart: { hue: 'orange', name: 'Joey', of: ['joey'], tells: 'It is a baby in the pouch.' }, tummy: null, pouch: { name: 'Pouch', hue: 'pink', of: ['pouch'], tells: 'It keeps the baby warm.' }, tail: { tells: 'They hold the kangaroo up.' }, legs: { tells: 'They are long, for jumping.' } }),
  },
};
