/** The parts and the inside of the tiger. */
import { bones, fourLegs, outside } from '../../kit/insides.mjs';

export const views = {
  topics: ["tiger"],
  whole: { says: "A tiger's stripes help it hide." },
  parts: {
    says: "Stripes hide it in the long grass. Whiskers feel the way.",
    shows: outside({ nose: { name: 'Whiskers', of: ['whisker', 'nose', 'pad'], tells: 'They feel the way at night.' }, feet: { tells: 'They hide sharp claws.' }, tail: { tells: 'It helps the tiger balance.' }, legs: { tells: 'They jump very far.' } }),
  },
  inside: {
    says: "Strong back legs push the tiger into a big jump.",
    build: (body) => fourLegs(body),
    shows: bones({ tail: { tells: 'They help the tiger balance.' }, legs: { tells: 'They push it into a jump.' } }),
  },
};
