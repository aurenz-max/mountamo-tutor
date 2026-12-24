/** The parts and the inside of the goat. */
import { bones, fourLegs, fourRooms, named, outside } from '../../kit/insides.mjs';

export const views = {
  topics: ["goat"],
  whole: { says: "A goat can climb steep rocks." },
  parts: {
    says: "Horns on its head. A beard on its chin.",
    shows: outside({ feet: { name: 'Hooves', tells: 'They grip the rocks.' }, nose: null, tail: null, horn: { name: 'Horns', hue: 'pink', of: ['horn'], tells: 'They push other goats.' }, beard: { name: 'Beard', hue: 'cyan', of: ['beard'], tells: 'It is long hair.' }, legs: { tells: 'They climb and jump.' } }),
  },
  inside: {
    says: "A goat's tummy has four rooms to break up tough leaves.",
    build: (body) => { const b = fourLegs(body, { tummy: false, tail: null }); fourRooms(b, named(body, 'trunk')[0]); return b; },
    shows: bones({ tail: null, tummy: { tells: 'It has four rooms for leaves.' }, legs: { tells: 'They climb and jump.' } }),
  },
};
