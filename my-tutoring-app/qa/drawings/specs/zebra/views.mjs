/** The parts and the inside of the zebra. */
import { bones, fourLegs, outside } from '../../kit/insides.mjs';

export const views = {
  topics: ["zebra"],
  whole: { says: "Every zebra has its own stripes." },
  parts: {
    says: "Stripes all over. A short mane stands up straight.",
    shows: outside({ feet: { name: 'Hooves', tells: 'They are hard, like shoes.' }, nose: null, head: { of: ['head', 'lid', 'nose', 'nostril', 'mouth', 'muzzle', 'jaw', 'brow', 'cheek'] }, mane: { name: 'Mane', hue: 'pink', of: ['mane'], tells: 'It stands up straight.' }, tail: { tells: 'It swats the flies away.' }, legs: { tells: 'They kick and run.' } }),
  },
  inside: {
    says: "Under the stripes, a zebra's bones look just like a horse's.",
    build: (body) => fourLegs(body, { neck: 'neck', head: ['head', 'jaw', 'nose', 'muzzle', 'brow'], n: [17, 6, 9] }),
    shows: bones({ tail: { tells: 'They hold up the tail.' }, legs: { tells: 'They are long, for running.' } }),
  },
};
