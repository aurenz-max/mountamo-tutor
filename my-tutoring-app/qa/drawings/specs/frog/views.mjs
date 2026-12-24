/** The parts and the inside of the frog. */
import { backLine, beads, bone, boneIn, bones, depthGain, heart, named, spots } from '../../kit/insides.mjs';
import { Body } from '../../kit/flesh.mjs';

export const views = {
  topics: ["frog", "frogs"],
  whole: { says: "A frog can live in water and on land." },
  parts: {
    says: "Big eyes on top. Long back legs that jump.",
    shows: [
      { name: 'Eyes', hue: 'cyan', of: ['eye'], tells: "They look all around." },
      { name: 'Back leg', hue: 'blue', of: ['thigh', 'shin'], tells: "It pushes off for a jump." },
      { name: 'Webbed feet', hue: 'orange', of: ['foot', 'web'], tells: "They push the water." },
      { name: 'Front leg', hue: 'purple', of: ['arm', 'hand'], tells: "It lands first." },
      { name: 'Throat', hue: 'pink', of: ['throat'], tells: "It puffs up to croak." },
    ],
  },
  inside: {
    says: "A frog has no ribs. Its long, folded leg bones open up for a big jump.",
    build: (body) => {
      const b = new Body(), T = named(body, 'body')[0], at = spots(T), back = backLine(T, 0.45, [0.34, 0.66]).map(p => p.slice(0, 3)), F = body.F;
      beads(b, 'backbone', back, 8, { r: 0.022 }); const e = back.at(-1), hip = F(0.0, 0.03, 0); bone(b, 'backbone', e, [hip[0], hip[1] + 0.02, 0], 0.013); for (const s of [1, -1]) bone(b, 'hip', [e[0], e[1], s * 0.06], F(0, 0.03, s * 0.12), 0.013);
      // A frog's skull is flat and wide, a hoop of jaw round two big eyes.
      for (const s of [1, -1]) b.tube('skull', [[0.6, 0.06, 0.2], [0.8, 0.04, 0.17], [0.93, 0.02, 0.1], [0.98, 0.015, 0]].map(([f, u, z]) => [...F(f, u, z * s * 1.05), 0.024, 0.022]), { k: 0.012, steps: 7 }); b.tube('skull', [[...F(0.6, 0.12, 0), 0.03, 0.09], [...F(0.76, 0.1, 0), 0.024, 0.05], [...F(0.95, 0.04, 0), 0.018, 0.05]], { k: 0.02 }); for (const s of [1, -1]) b.tube('skull', [[...F(0.6, 0.1, 0), 0.022, 0.022], [...F(0.6, 0.07, s * 0.2), 0.022, 0.022]], { k: 0.012 });
      b.tube('tongue', [[...F(0.9, -0.05, 0.02), 0.016, 0.05], [...F(0.75, -0.075, 0.02), 0.02, 0.06], [...F(0.64, -0.08, 0.02), 0.016, 0.045]], { k: 0.006 });
      boneIn(b, body, ['thigh', 'shin', 'arm'], { fit: 0.42 }); boneIn(b, body, ['foot', 'hand'], { fit: 0.5, least: 0.007 });
      for (const s of [1, -1]) b.tube('lungs', [[...F(0.52, 0.05, s * 0.14), 0.04, 0.04], [...F(0.38, 0.06, s * 0.15), 0.07, 0.06], [...F(0.24, 0.05, s * 0.12), 0.035, 0.035]], { k: 0.01 });
      heart(b, F(0.5, -0.09, 0.08), 0.055); b.tube('tummy', [[...F(0.38, -0.1, 0.08), 0.035, 0.05], [...F(0.26, -0.1, 0.09), 0.055, 0.075], [...F(0.14, -0.06, 0.06), 0.03, 0.045]], { k: 0.01 });
      b.gain = depthGain(0.62, 0.1); return b;
    },
    shows: bones({ skull: { tells: 'It is wide, for a big mouth.' }, lungs: { name: 'Lungs', hue: 'blue', of: ['lungs'], tells: 'They fill up with air.' }, tongue: { name: 'Tongue', hue: 'cyan', of: ['tongue'], tells: 'It flips out to catch bugs.' }, ribs: null, tail: null, legs: { tells: 'They unfold for a jump.' }, back: { tells: 'It is short and strong.' }, tummy: { tells: 'It is full of bugs.' } }),
  },
};
