/** The parts and the inside of the caterpillar. */
import { insect, soft, lump, named, pipe } from '../../kit/insides.mjs';

export const views = {
  topics: ["caterpillar", "caterpillars"],
  whole: { says: "A caterpillar eats leaves all day. One day it will fly." },
  parts: {
    says: "Small front legs hold the leaf. Soft back feet hold on tight.",
    shows: [
      { name: 'Head', hue: 'amber', of: ['head', 'feeler'], tells: "It has strong jaws to chew." },
      { name: 'Front legs', hue: 'orange', of: ['leg'], tells: "They hold on to the leaf." },
      { name: 'Back feet', hue: 'purple', of: ['foot'], tells: "They are soft and grip tight." },
      { name: 'Body', hue: 'blue', of: ['body'], tells: "It stretches as it grows." },
    ],
  },
  inside: {
    says: "It is nearly all tummy. Tiny wings have started to grow inside.",
    build: (body) => {
      const P = named(body, 'body')[0].pts, at = (u, y = 0, z = 0) => { const p = P[Math.round(u * (P.length - 1))]; return [p[0], p[1] + 0.17 * y, 0.17 * z]; }, h = named(body, 'head')[0].pts, run = (from, to, y, n = 9) => Array.from({ length: n }, (_, i) => at(from + ((to - from) * i) / (n - 1), y)), q = h[Math.floor(h.length / 2)];
      const b = insect({ brain: [q[0], q[1] + 0.04, 0.04], mouth: h.at(-1), food: run(0.02, 0.12, 0, 3), heart: run(0.06, 0.92, 0.68), cord: run(0.02, 0.9, -0.7), r: 0.02 });
      b.tube('tummy', run(0.12, 0.86, 0, 23).map((p, i) => { const r = 0.088 * Math.sin(Math.PI * (0.12 + 0.76 * i / 22)) ** 0.5 * (i % 2 ? 1 : 0.86); return [...p, r, r]; }), { k: 0.004, steps: 3 });
      for (const s of [1, -1]) { pipe(b, 'silk', Array.from({ length: 15 }, (_, i) => at(0.05 + 0.028 * i, -0.36 + 0.13 * (i % 2 ? 1 : -1) * (i > 2), s * 0.64)), 0.013); for (const u of [0.17, 0.26]) { const w = at(u, 0.22, s * 0.78); lump(b, 'wings', [[...w, 0.03, 0.012], [w[0] + 0.035, w[1] - 0.045, w[2], 0.034, 0.012]]); } }
      return b;
    },
    shows: soft({ muscle: null, wings: { name: 'Tiny wings', hue: 'blue', of: ['wings'], tells: 'They will grow when it changes.' }, silk: { name: 'Silk maker', hue: 'purple', of: ['silk'], tells: 'It makes a strong thread.' }, tummy: { tells: 'It is full of leaves.' }, heart: { tells: 'It is a long tube.' } }),
  },
};
