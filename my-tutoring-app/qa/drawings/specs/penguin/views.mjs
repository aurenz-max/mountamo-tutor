/** The parts and the inside of the penguin. */
import { birdBones, birdInside, boneIn, chain, middles, named } from '../../kit/insides.mjs';

export const views = {
  topics: ["penguin"],
  whole: { says: "A penguin cannot fly, but it swims very fast." },
  parts: {
    says: "Flippers push through the water. Short feathers keep out the cold.",
    shows: [
      { name: 'Beak', hue: 'amber', of: ['beak', 'bill'], tells: "It catches slippery fish." },
      { name: 'Head', hue: 'purple', of: ['head'], tells: "It looks for fish." },
      { name: 'Flipper', hue: 'blue', of: ['flipper'], tells: "It flaps under the water." },
      { name: 'Feet', hue: 'orange', of: ['foot', 'claw'], tells: "They steer and waddle." },
      { name: 'Tail', hue: 'cyan', of: ['tail'], tells: "It props the penguin up." },
    ],
  },
  inside: {
    says: "A penguin has long legs, but they are folded up inside its body.",
    build: (body) => {
      const b = birdBones(body, { r: 0.014, legs: [], neck: [[0.04, 0.88, 0]], n: [14, 6], tummy: [0.48, 0.74], legFit: 0.4 }), F = body.meshes.filter(m => m.name === 'flipper');
      for (const m of F) { const c = middles(m, 20); chain(b, 'wing bones', [c[0], c[6], c[13], c[20]], [0.016, 0.014, 0.011]); }
      const feet = named(body, 'foot').filter(t => t.pts[0][3] > 0.04); for (const f of feet) { const p = f.pts[0], s = Math.sign(p[2]); chain(b, 'leg bones', [[0.1, 0.34, p[2] * 0.6], [-0.07, 0.3, p[2] * 1.05], [p[0] + 0.05, 0.13, p[2]], [p[0], p[1], p[2]]], [0.018, 0.016, 0.014]); }
      boneIn(b, body, ['foot'], { fit: 0.5 });
      return b;
    },
    shows: birdInside({ skull: { tells: 'It keeps the brain safe.' }, wing: { name: 'Flipper bones', tells: 'They are flat and strong.' }, breast: { tells: 'It holds the swimming muscles.' }, tummy: { tells: 'It is full of fish.' }, legs: { tells: 'They are folded up inside.' } }),
  },
};
