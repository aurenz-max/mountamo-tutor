/** The parts and the inside of the pig. */
import { OUTSIDE, bones, fourLegs, legsUpTo, outside } from '../../kit/bodies.mjs';

export const views = {
  topics: ["pig", "piglet"],
  whole: { says: "A pig digs in the mud with its nose." },
  parts: {
    says: "The snout sniffs and digs. The tail is short.",
    shows: outside({ head: { of: [...OUTSIDE.head.of, (n, p) => n === 'trunk' && p[0] + 0.25 * (1 - p[1]) < -0.84] }, feet: { name: 'Hooves', tells: 'They are hard, like shoes.' }, nose: { name: 'Snout', of: ['snout', 'hole'], tells: 'It sniffs and digs.' }, tail: { tells: 'It can curl.' }, legs: { of: legsUpTo(0.63) } }),
  },
  inside: {
    says: "A pig has a bone in its snout, so it can dig hard.",
    build: (body) => {
      const b = fourLegs(body, { tail: null }), s = body.meshes.find(m => m.name === 'snout').pos, c = [0, 1, 2].map(i => s.filter((_, j) => j % 3 === i).reduce((a, v, _, l) => a + v / l.length, 0));
      b.tube('snout bone', [[c[0] + 0.01, c[1] + 0.02, 0, 0.035, 0.04], [c[0] + 0.07, c[1] + 0.03, 0, 0.03, 0.035]], { k: 0.01 });
      return b;
    },
    shows: bones({ tail: null, snout: { name: 'Snout bone', hue: 'blue', of: ['snout bone'], tells: 'It helps the pig dig.' }, legs: { tells: 'They hold up a heavy pig.' } }),
  },
};
