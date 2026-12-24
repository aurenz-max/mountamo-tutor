/** The parts and the inside of the dog. */
import { bones, fourLegs, outside } from '../../kit/insides.mjs';

export const views = {
  topics: ["dog", "puppy", "puppies"],
  whole: { says: "A dog runs on four strong legs." },
  parts: {
    says: "Its ears listen. Its nose sniffs. Its tail wags.",
    shows: outside({ ear: { tells: 'It hears very quiet sounds.' }, nose: { tells: 'It smells things far away.' }, tail: { tells: 'It wags when the dog is happy.' }, legs: { tells: 'They run and jump.' } }),
  },
  inside: {
    says: "Bones hold the dog up. The ribs keep its heart safe.",
    build: (body) => fourLegs(body),
    shows: bones({ tail: { tells: 'They bend so the tail can wag.' }, legs: { tells: 'They help the dog run fast.' } }),
  },
};
