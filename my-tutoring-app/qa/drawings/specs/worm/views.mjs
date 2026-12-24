/** The parts and the inside of the worm. */
import { lump, named, nerve, pipe, soft } from '../../kit/insides.mjs';
import { Body } from '../../kit/flesh.mjs';

export const views = {
  topics: ["worm", "worms", "earthworm", "earthworms"],
  whole: { says: "A worm has no legs. It squeezes and stretches to move." },
  parts: {
    says: "One end finds the way. Look for the thick band.",
    shows: [
      { name: 'Head end', hue: 'amber', of: [(n, p, u) => u < 0.11], tells: "It feels for the way." },
      { name: 'Thick band', hue: 'pink', of: [(n, p, u) => u > 0.255 && u < 0.375], tells: "It makes a case for the eggs." },
      { name: 'Body', hue: 'blue', of: [(n, p, u) => u < 0.86], tells: "It is made of many rings." },
      { name: 'Tail end', hue: 'cyan', of: ['body'], tells: "It pulls along behind." },
    ],
  },
  inside: {
    says: "Soil goes in one end and comes out the other. That makes the soil good for plants.",
    build: (body) => {
      const P = named(body, 'body')[0].pts, n = P.length - 1, at = (u, y = 0, z = 0) => { const p = P[Math.round(u * n)]; return [p[0], p[1] + p[3] * y, p[2] + p[3] * z]; }, R = (u) => P[Math.round(u * n)][3], run = (a, c, y, m) => Array.from({ length: m }, (_, i) => at(a + ((c - a) * i) / (m - 1), y)), b = new Body();
      for (const s of [1, -1]) lump(b, 'brain', [[...at(0.045, 0.45, s * 0.25), 0.016, 0.016]]);
      pipe(b, 'tummy', run(0.015, 0.2, 0, 8), 0.016); pipe(b, 'tummy', run(0.27, 0.985, 0, 34), (u) => 0.034 - 0.02 * u); lump(b, 'grinder', [0.2, 0.225, 0.25, 0.275].map((u, i) => [...at(u), [0.02, 0.046, 0.046, 0.02][i], [0.02, 0.046, 0.046, 0.02][i]]));
      for (let i = 0; i < 5; i++) { const u = 0.095 + 0.021 * i; for (const s of [1, -1]) pipe(b, 'heart', Array.from({ length: 7 }, (_, j) => { const a = (Math.PI * j) / 6; return at(u, 0.72 * Math.cos(a), s * 0.72 * Math.sin(a)); }), 0.0095, { k: 0.001 }); } pipe(b, 'heart', run(0.06, 0.95, 0.72, 40), 0.0075);
      nerve(b, run(0.05, 0.94, -0.72, 30), 36, 0.0095); return b;
    },
    shows: soft({ muscle: { name: 'Grinder', of: ['grinder'], tells: 'It grinds up the soil.' }, heart: { name: 'Hearts', tells: 'They squeeze to move the blood.' }, tummy: { name: 'Food tube', tells: 'It runs from end to end.' }, nerve: { tells: 'It feels light and shaking.' } }),
  },
};
