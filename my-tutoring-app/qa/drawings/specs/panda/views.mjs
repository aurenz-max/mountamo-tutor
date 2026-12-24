/** The parts and the inside of the panda. */
import { bones, fourLegs, named, outside } from '../../kit/insides.mjs';

export const views = {
  topics: ["panda"],
  whole: { says: "A panda eats bamboo almost all day." },
  parts: {
    says: "Black and white fur. Strong paws that hold bamboo.",
    shows: outside({ tail: null, ear: { tells: 'It hears other pandas.' }, feet: { tells: 'They hold bamboo.' }, legs: { tells: 'They climb trees.' } }),
  },
  inside: {
    says: "A panda has a special wrist bone that works like a thumb.",
    build: (body) => {
      const b = fourLegs(body, { r: 0.028, n: [15, 5, 4], ribs: { r: 0.016 } });
      // Drawn larger than it is, so it shows.
      for (const n of ['LF', 'RF']) { const [a] = named(body, `${n} paw`), p = a.pts[0]; b.tube('thumb bone', [[p[0] - 0.02, p[1] + 0.05, p[2] + 0.05, 0.026, 0.026], [p[0] - 0.1, p[1] + 0.0, p[2] + 0.075, 0.02, 0.02]], { k: 0.01 }); }
      return b;
    },
    shows: bones({ tail: null, thumb: { name: 'Thumb bone', hue: 'blue', of: ['thumb bone'], tells: 'It helps hold the bamboo.' }, tummy: { tells: 'It is full of bamboo.' }, skull: { tells: 'It has strong jaws to chew.' } }),
  },
};
