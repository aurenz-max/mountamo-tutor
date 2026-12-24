/** The parts and the inside of the turtle. */
import { beads, boneIn, bones, chain, depthGain, evenly, heart, named, skull } from '../../kit/insides.mjs';
import { Body } from '../../kit/flesh.mjs';

export const views = {
  topics: ["turtle", "tortoise"],
  whole: { says: "A turtle carries its home on its back." },
  parts: {
    says: "The hard shell keeps it safe. The head and legs can hide inside.",
    shows: [
      { name: 'Shell', hue: 'amber', of: ['shell', 'plate'], tells: "It keeps the turtle safe." },
      { name: 'Head', hue: 'purple', of: ['head', 'mouth'], tells: "It can hide in the shell." },
      { name: 'Neck', hue: 'pink', of: ['neck'], tells: "It stretches out and pulls in." },
      { name: 'Legs', hue: 'blue', of: ['leg', 'claw'], tells: "They walk slowly." },
    ],
  },
  inside: {
    says: "The shell is part of the turtle. Its backbone and ribs are joined to it.",
    build: (body) => {
      const b = new Body(), dy = body.dy, h = named(body, 'head')[0].pts[0], top = (x, z = 0) => { const r = Math.min(1, Math.hypot((x - 0.04) / 0.62, z / 0.49)); return 0.3 + dy + 0.33 * (1 - r ** 2.7) ** 0.92; };
      // The backbone runs along under the top of the shell, and wide flat ribs spread from it to the rim.
      beads(b, 'backbone', Array.from({ length: 9 }, (_, i) => { const x = -0.4 + 0.11 * i; return [x, top(x) - 0.05, 0]; }), 10, { r: 0.022, spine: 0.3 });
      for (const s of [1, -1]) for (let i = 0; i < 8; i++) { const x = -0.34 + 0.108 * i, fan = (i - 3.5) * 0.022, m = 0.44 * Math.sqrt(1 - ((x + fan - 0.04) / 0.62) ** 2); b.tube('ribs', Array.from({ length: 8 }, (_, j) => { const q = j / 7, z = s * m * q, X = x + fan * q; return [X, top(X, z) - 0.045, z, 0.016, 0.02 - 0.006 * q]; }), { k: 0.004, steps: 3, axis: [1, 0, 0] }); }
      beads(b, 'backbone', [[0.5, 0.36 + dy, 0], ...named(body, 'tail')[0].pts.map(p => p.slice(0, 3))], 10, { r: 0.012, spine: 0 });
      chain(b, 'neck bones', evenly([[-0.38, 0.5 + dy, 0], [-0.5, 0.38 + dy, 0], [-0.68, 0.34 + dy, 0], [h[0] + 0.05, h[1] - 0.01, h[2]]], 8), 0.019);
      skull(b, body, ['head'], { fit: 0.8 });
      for (const t of named(body, 'leg').filter(q => q.pts[0][3] > 0.08)) { const P = t.pts, s = Math.sign(P[0][2]), k = P[Math.round(P.length * 0.5)]; chain(b, 'leg bones', [[P[0][0] * 0.8, 0.33 + dy, P[0][2] * 0.6], [k[0], k[1] + 0.02, k[2]], P.at(-1).slice(0, 3)], 0.024); } boneIn(b, body, ['leg'], { fit: 0.3 });
      heart(b, [-0.3, 0.27 + dy, 0.12], 0.055); b.tube('tummy', [[-0.1, 0.29 + dy, 0.1, 0.05, 0.1], [0.08, 0.28 + dy, 0.12, 0.07, 0.14], [0.26, 0.29 + dy, 0.08, 0.045, 0.1]], { k: 0.01 });
      b.gain = depthGain(0.62, 0.1); return b;
    },
    shows: bones({ back: { of: ['backbone', 'hip'], tells: 'It is joined to the shell.' }, neck: { name: 'Neck bones', hue: 'blue', of: ['neck bones'], tells: 'They fold to pull the head in.' }, ribs: { tells: 'They hold up the shell.' }, tail: null, tummy: { tells: 'It breaks up the leaves.' }, legs: { tells: 'They are short and strong.' } }),
  },
};
