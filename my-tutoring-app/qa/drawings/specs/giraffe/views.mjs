/** The parts and the inside of the giraffe. */
import { bones, fourLegs, fourRooms, named, outside } from '../../kit/insides.mjs';

export const views = {
  topics: ["giraffe"],
  whole: { says: "A giraffe is the tallest animal of all." },
  parts: {
    says: "A long neck reaches the leaves at the top of the tree.",
    shows: outside({ feet: { name: 'Hooves', tells: 'They are hard, like shoes.' }, nose: null, tail: { tells: 'It swats the flies away.' }, neck: { name: 'Neck', hue: 'pink', of: ['neck', 'mane'], tells: 'It reaches high leaves.' }, legs: { tells: 'They are taller than a person.' } }),
  },
  inside: {
    says: "A giraffe's long neck has just seven bones, the same as yours. Each one is very long.",
    build: (body) => { const b = fourLegs(body, { tummy: false, n: [15, 7, 10], tail: null }); fourRooms(b, named(body, 'trunk')[0]); return b; },
    shows: bones({ neck: { name: 'Neck bones', hue: 'blue', of: ['neck bones'], tells: 'There are seven long ones.' }, back: { of: ['backbone', 'hip'] }, tail: null, tummy: { tells: 'It has four rooms for leaves.' }, legs: { tells: 'They are very long.' } }),
  },
};
