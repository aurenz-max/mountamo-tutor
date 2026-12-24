/** The parts and the inside of the jellyfish. */
import { middles, pipe } from '../../kit/insides.mjs';
import { Body } from '../../kit/flesh.mjs';

export const views = {
  topics: ["jellyfish"],
  whole: { says: "A jellyfish squeezes its bell to swim." },
  parts: {
    says: "A soft bell, frilly arms, and long thin strings that sting.",
    shows: [
      { name: 'Bell', hue: 'blue', of: ['bell'], tells: "It squeezes to push the water." },
      { name: 'Frilly arms', hue: 'orange', of: ['arm'], tells: "They carry food to the mouth." },
      { name: 'Stinging strings', hue: 'purple', of: ['thread'], tells: "They catch tiny animals." },
    ],
  },
  inside: {
    says: "A jellyfish has no brain, no heart and no bones. It is nearly all water.",
    build: (body) => {
      const b = new Body(), bell = body.meshes.find(m => m.name === 'bell'), ring = (i, j) => { const o = (i * 96 + ((j + 96) % 96)) * 3; return [bell.pos[o], bell.pos[o + 1], bell.pos[o + 2]]; }, C = middles(bell, 96), pull = (p, c, k) => p.map((v, i) => c[i] + (v - c[i]) * k), top = C[7], low = C[24], mid = pull(top, low, 0.72);
      // Four round rooms make the tummy, and thin tubes run from it to the edge.
      for (let q = 0; q < 4; q++) { const a = 12 + q * 24, p = pull(ring(12, a), C[12], 0.52); b.tube('tummy', Array.from({ length: 9 }, (_, i) => { const t = (i / 8) * 1.5 * Math.PI + 0.25 * Math.PI, d = (a / 96) * 2 * Math.PI + t; return [p[0] + 0.062 * Math.cos(d), p[1] - 0.05, p[2] + 0.062 * Math.sin(d), 0.024, 0.024]; }), { k: 0.004, steps: 4 }); }
      for (let q = 0; q < 16; q++) pipe(b, 'canal', [pull(ring(12, q * 6), C[12], 0.76).map((v, i) => v - (i === 1 ? 0.05 : 0)), pull(ring(17, q * 6), C[17], 0.88), pull(ring(21, q * 6), C[21], 0.9), pull(ring(24, q * 6), C[24], 0.94)], 0.0075);
      pipe(b, 'nerve', Array.from({ length: 49 }, (_, j) => pull(ring(24, j * 2), C[24], 0.96)), 0.011, { steps: 2 });
      const m = pull(low, mid, 0.55); b.tube('mouth', [[...mid, 0.05, 0.05], [...m, 0.036, 0.036], [...low, 0.055, 0.055]], { k: 0.006 });
      return b;
    },
    shows: [
      { name: 'Tummy', hue: 'orange', of: ['tummy'], tells: 'It has four rooms.' },
      { name: 'Food tubes', hue: 'cyan', of: ['canal'], tells: 'They carry food all around.' },
      { name: 'Mouth', hue: 'pink', of: ['mouth'], tells: 'It is in the middle, underneath.' },
      { name: 'Nerve ring', hue: 'purple', of: ['nerve'], tells: 'It feels light and touch.' },
    ],
  },
};
