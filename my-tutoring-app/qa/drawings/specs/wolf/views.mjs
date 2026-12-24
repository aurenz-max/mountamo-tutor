/** The parts and the inside of the wolf. */
import { bones, fourLegs, lungs, named, outside } from '../../kit/insides.mjs';

export const views = {
  topics: ["wolf", "wolves"],
  whole: { says: "A wolf lives and hunts with its family." },
  parts: {
    says: "Ears listen for the others. Long legs run all day.",
    shows: outside({ ear: { tells: 'It hears other wolves howl.' }, tail: { tells: 'It shows how the wolf feels.' }, legs: { tells: 'They run for a long time.' } }),
  },
  inside: {
    says: "Big lungs take in lots of air, so a wolf can run for hours.",
    build: (body) => { const b = fourLegs(body, { heart: { y: -0.5 } }); lungs(b, named(body, 'trunk')[0]); return b; },
    shows: bones({ tail: null, lungs: { name: 'Lungs', hue: 'blue', of: ['lungs'], tells: 'They fill up with air.' }, legs: { tells: 'They are long, for running.' } }),
  },
};
