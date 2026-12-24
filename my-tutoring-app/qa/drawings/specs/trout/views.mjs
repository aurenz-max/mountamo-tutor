/** The parts and the inside of the trout. */
import { fishBones, fishInside } from '../../kit/insides.mjs';

export const views = {
  topics: ["trout", "rainbow trout"],
  whole: { says: "A trout swims in cold, clear rivers." },
  parts: {
    says: "The tail pushes hard. The fins steer.",
    shows: [
      { name: 'Tail', hue: 'cyan', of: ['tail'], tells: "It pushes against the river." },
      { name: 'Top fin', hue: 'purple', of: ['back fin', 'little fin'], tells: "It stops the fish tipping over." },
      { name: 'Fins', hue: 'orange', of: ['low fin'], tells: "They steer and stop." },
      { name: 'Body', hue: 'blue', of: ['body'], tells: "It has tiny scales." },
    ],
  },
  inside: {
    says: "Gills take air out of the water. A bag of air helps the trout float.",
    build: (body) => fishBones(body, { r: 0.0075, n: 34, ribs: 14 }),
    shows: [...fishInside({ tummy: { tells: 'It breaks up the flies it ate.' } })],
  },
};
