/** The parts and the inside of the fox. */
import { bones, fourLegs, legsUpTo, outside } from '../../kit/bodies.mjs';

export const views = {
  topics: ["fox", "foxes"],
  whole: { says: "A red fox has a big bushy tail." },
  parts: {
    says: "Big ears hear a mouse under the snow.",
    shows: outside({ ear: { tells: 'It hears a mouse in the snow.' }, tail: { tells: 'It keeps the fox warm.' }, legs: { of: legsUpTo(1.05), tells: 'They jump on their food.' } }),
  },
  inside: {
    says: "Most of the bushy tail is fur. The bones inside are thin.",
    build: (body) => fourLegs(body),
    shows: bones({ tail: { tells: 'They are thin under the fur.' }, legs: { tells: 'They are light and quick.' } }),
  },
};
