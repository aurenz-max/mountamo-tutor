/** The parts and the inside of the sheep. */
import { bones, fourLegs, fourRooms, outside } from '../../kit/insides.mjs';

export const views = {
  topics: ["sheep", "lamb"],
  whole: { says: "A sheep has a thick coat of wool." },
  parts: {
    says: "The wool keeps the sheep warm. We can make clothes from it.",
    shows: outside({ feet: { name: 'Hooves', tells: 'They are hard, like shoes.' }, nose: null, tail: null, head: { of: ['head', 'lid', 'nostril', 'mouth'] }, wool: { name: 'Wool', hue: 'cyan', of: ['wool'], tells: 'It keeps the sheep warm.' }, legs: { tells: 'They walk on the hills.' } }),
  },
  inside: {
    says: "Under all that wool, the sheep is much thinner. Its tummy has four rooms.",
    build: (body) => {
      const T = body.tubes[0], b = fourLegs({ ...body, tubes: [{ ...T, name: 'trunk' }, { ...body.tubes[1], name: 'neck' }, ...body.tubes.filter(t => t.name !== 'wool')], }, { tail: null, tummy: false });
      fourRooms(b, T); return b;
    },
    shows: bones({ tail: null, tummy: { tells: 'It has four rooms for grass.' }, legs: { tells: 'They are thin but strong.' } }),
  },
};
