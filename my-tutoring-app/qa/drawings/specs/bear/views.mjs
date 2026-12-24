/** The parts and the inside of the bear. */
import { bones, fourLegs, named, outside } from '../../kit/insides.mjs';

export const views = {
  topics: ["bear"],
  whole: { says: "A brown bear is big and strong." },
  parts: {
    says: "A bear smells food from far away. Long claws dig it up.",
    shows: outside({ tail: { tells: 'It is very short.' }, nose: { tells: 'It smells food far away.' }, feet: { tells: 'They have long claws to dig.' }, back: { name: 'Hump', hue: 'cyan', of: [(n, p) => n === 'trunk' && p[1] > 1.0 && p[0] < -0.12], tells: 'It is a strong digging muscle.' }, tail: null }),
  },
  inside: {
    says: "Thick bones hold up a heavy bear.",
    build: (body) => {
      const b = fourLegs(body, { r: 0.028, n: [15, 5, 4], ribs: { r: 0.016 } }), T = named(body, 'trunk')[0];
      // The fat a bear lives on in its winter sleep, over its rump.
      b.tube('fat', T.pts.filter((_, i, a) => i > a.length * 0.6 && i < a.length * 0.9).map(p => [p[0], p[1] + p[3] * 0.8, 0, p[3] * 0.13, p[4] * 0.55]), { k: 0.02 });
      return b;
    },
    shows: bones({ tail: null, fat: { name: 'Fat', hue: 'blue', of: ['fat'], tells: 'It feeds the bear all winter.' }, legs: { tells: 'They are thick and strong.' } }),
  },
};
