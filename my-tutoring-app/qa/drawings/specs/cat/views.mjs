/** The parts and the inside of the cat. */
import { bones, fourLegs, outside } from '../../kit/insides.mjs';

export const views = {
  topics: ["cat", "kitten"],
  whole: { says: "A cat walks softly on its paws." },
  parts: {
    says: "Whiskers feel the way. Soft paws make no noise.",
    shows: outside({ whisker: { name: 'Whiskers', hue: 'pink', of: ['whisker', 'nose'], tells: 'They feel things in the dark.' }, nose: null, ear: { tells: 'It turns to find a sound.' }, tail: { tells: 'It helps the cat balance.' }, feet: { tells: 'They hide sharp claws.' }, legs: { tells: 'They jump up high.' } }),
  },
  inside: {
    says: "A cat's backbone is very bendy, so it can curl up and jump.",
    build: (body) => fourLegs(body),
    shows: bones({ back: { tells: 'It bends so the cat can curl.' }, tail: { tells: 'They help the cat balance.' }, legs: { tells: 'They fold up to jump.' } }),
  },
};
