/** The parts and the inside of the horse. */
import { bones, fourLegs, outside } from '../../kit/insides.mjs';

export const views = {
  topics: ["horse", "pony", "ponies", "foal"],
  whole: { says: "A horse can run very fast." },
  parts: {
    says: "Long legs run. The mane grows along the neck.",
    shows: outside({ feet: { name: 'Hooves', tells: 'They are hard, like shoes.' }, nose: null, head: { of: ['head', 'lid', 'nose', 'nostril', 'mouth', 'muzzle', 'jaw', 'brow', 'cheek'] }, mane: { name: 'Mane', hue: 'pink', of: ['mane'], tells: 'It is long hair.' }, tail: { tells: 'It swats the flies away.' }, legs: { tells: 'They run very fast.' } }),
  },
  inside: {
    says: "A horse runs on the tip of one big toe on each foot. The hoof is its toenail.",
    build: (body) => fourLegs(body, { neck: 'neck', head: ['head', 'jaw', 'nose', 'muzzle', 'brow'], legs: { foot: 'toe bones' }, tail: null }),
    shows: bones({ tail: null, toe: { name: 'Toe bones', hue: 'blue', of: ['toe bones'], tells: 'The horse stands on them.' }, legs: { tells: 'They are long, for running.' } }),
  },
};
