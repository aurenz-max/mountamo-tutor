/** The parts and the inside of the cow. */
import { bones, fourLegs, fourRooms, named, outside } from '../../kit/insides.mjs';

export const views = {
  topics: ["cow", "calf", "calves", "cattle"],
  whole: { says: "A cow eats grass and makes milk." },
  parts: {
    says: "Milk comes from the udder. The tail swats flies.",
    shows: outside({ feet: { name: 'Hooves', tells: 'They are hard, like shoes.' }, tail: { tells: 'It swats the flies away.' }, udder: { name: 'Udder', hue: 'pink', of: ['udder'], tells: 'It holds the milk.' }, nose: null, head: { of: ['head', 'lid', 'nose', 'nostril', 'mouth', 'tuft'] }, legs: { of: [/^[LR][FH]/] } }),
  },
  inside: {
    says: "A cow's tummy has four rooms to break up tough grass.",
    build: (body) => { const b = fourLegs(body, { tummy: false }); fourRooms(b, named(body, 'trunk')[0]); return b; },
    shows: bones({ heart: { hue: 'pink' }, tummy: { tells: 'It has four rooms for grass.' }, legs: { tells: 'They hold up a heavy cow.' } }),
  },
};
