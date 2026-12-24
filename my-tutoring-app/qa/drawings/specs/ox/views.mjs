/** The parts and the inside of the ox. */
import { bones, fourLegs, fourRooms, named, outside } from '../../kit/insides.mjs';

export const views = {
  topics: ["ox", "oxen"],
  whole: { says: "An ox is strong and pulls heavy loads." },
  parts: {
    says: "The yoke sits on its neck, so it can pull.",
    shows: outside({ feet: { name: 'Hooves', tells: 'They are hard, like shoes.' }, nose: null, ear: null, head: { of: ['head', 'lid', 'nose', 'nostril', 'mouth', 'tuft'] }, horn: { name: 'Horns', hue: 'purple', of: ['horn'], tells: 'They are hard and pointed.' }, yoke: { name: 'Yoke', hue: 'pink', of: ['yoke', 'bow'], tells: 'It joins the ox to a cart.' }, legs: { tells: 'They push hard to pull.' } }),
  },
  inside: {
    says: "Big bones and a tummy with four rooms.",
    build: (body) => { const b = fourLegs(body, { tummy: false }); fourRooms(b, named(body, 'trunk')[0]); return b; },
    shows: bones({ tummy: { tells: 'It has four rooms for grass.' }, legs: { tells: 'They hold up a heavy ox.' } }),
  },
};
