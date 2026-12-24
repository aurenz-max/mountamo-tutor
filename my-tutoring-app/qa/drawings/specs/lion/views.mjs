/** The parts and the inside of the lion. */
import { bones, fourLegs, named, outside } from '../../kit/insides.mjs';

export const views = {
  topics: ["lion", "lioness"],
  whole: { says: "A lion lives with its family, the pride." },
  parts: {
    says: "A big mane grows round his face.",
    shows: outside({ mane: { name: 'Mane', hue: 'pink', of: ['mane', 'clump'], tells: 'It makes him look big.' }, nose: null, ear: null, head: { of: ['head', 'lip', 'pad', 'chin', 'nose', 'ear'] }, feet: { tells: 'They hide sharp claws.' }, legs: { tells: 'They jump and run.' } }),
  },
  inside: {
    says: "The voice box makes a very loud roar.",
    build: (body) => {
      const b = fourLegs(body), N = named(body, 'neck')[0].pts, a = N[Math.round(N.length * 0.75)];
      b.tube('voice box', [[a[0] - 0.02, a[1] - a[3] * 0.45, 0.03, 0.045, 0.045], [a[0] + 0.1, a[1] - a[3] * 0.62, 0.03, 0.036, 0.036]], { k: 0.01 });
      return b;
    },
    shows: bones({ voice: { name: 'Voice box', hue: 'blue', of: ['voice box'], tells: 'It makes the loud roar.' }, tail: { hue: 'purple', name: 'Backbone', of: ['tail bones', 'backbone', 'neck bones', 'hip'], tells: 'It bends when the lion runs.' }, back: null, legs: { tells: 'They are strong, for jumping.' } }),
  },
};
