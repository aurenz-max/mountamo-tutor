/** The parts and the inside of the butterfly. */
import { insect, soft, pipe } from '../../kit/insides.mjs';

export const views = {
  topics: ["butterfly", "butterflies"],
  whole: { says: "A butterfly drinks from flowers." },
  parts: {
    says: "Two big wings on each side, and two long feelers.",
    shows: [
      { name: 'Front wing', hue: 'orange', of: ['front'], tells: "It is the biggest wing." },
      { name: 'Back wing', hue: 'blue', of: ['back'], tells: "It helps to glide and turn." },
      { name: 'Feelers', hue: 'pink', of: ['feeler'], tells: "They smell the flowers." },
      { name: 'Head', hue: 'amber', of: ['head'], tells: "It has two big eyes." },
      { name: 'Body', hue: 'purple', of: ['thorax', 'abdomen'], tells: "It is long and thin." },
    ],
  },
  inside: {
    says: "A butterfly drinks with a long tube. It rolls the tube up when it is done.",
    build: (body) => {
      const b = insect({ brain: [-0.185, 0.0, 0.021], mouth: [-0.21, -0.03], food: [[-0.15, -0.02], [0.0, -0.015], [0.12, -0.02]], tummy: [[0.13, -0.02, 0.02], [0.25, -0.045, 0.034], [0.4, -0.09, 0.016]], heart: [[0.08, 0.025], [0.22, 0.01], [0.42, -0.06]], muscle: [-0.04, 0.012, 0.07], r: 0.0085 });
      pipe(b, 'sip', Array.from({ length: 40 }, (_, i) => { const t = i / 39, a = 0.6 + t * 12.5, q = 0.008 + 0.034 * (1 - t); return [-0.232 - q * Math.cos(a), -0.052 - q * Math.sin(a), 0]; }), 0.0055, { steps: 2 });
      // The thin tubes that hold each wing stiff run from the body to its edge.
      for (const [name, at] of [['front', [3, 14, 24, 32, 39, 45, 51]], ['back', [5, 14, 21, 28, 34, 41, 47]]]) for (const m of body.meshes.filter(q => q.name === name)) for (const j of at) pipe(b, 'vein', [2, 9, 16, 23, 30, 37].map(i => { const o = (i * 56 + j) * 3; return [m.pos[o], m.pos[o + 1], m.pos[o + 2]]; }), 0.0062);
      return b;
    },
    shows: soft({ nerve: null, veins: { name: 'Wing tubes', hue: 'cyan', of: ['vein'], tells: 'They hold the wings open.' }, sip: { name: 'Drinking tube', hue: 'purple', of: ['sip'], tells: 'It works like a straw.' }, muscle: { tells: 'They pull to flap the wings.' } }),
  },
};
