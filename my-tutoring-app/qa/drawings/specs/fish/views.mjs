/** The parts and the inside of the fish. */
import { fishBones, fishInside } from '../../kit/insides.mjs';

export const views = {
  topics: ["goldfish", "fish"],
  whole: { says: "A goldfish breathes under the water." },
  parts: {
    says: "The tail pushes. The fins steer.",
    shows: [
      { name: 'Tail', hue: 'cyan', of: ['tail'], tells: "It pushes the fish along." },
      { name: 'Top fin', hue: 'purple', of: ['back fin'], tells: "It stops the fish tipping over." },
      { name: 'Fins', hue: 'orange', of: ['low fin'], tells: "They steer and stop." },
      { name: 'Body', hue: 'blue', of: ['body'], tells: "It has shiny scales." },
    ],
  },
  inside: {
    says: "Gills take air out of the water. A bag of air helps the fish float.",
    build: (body) => fishBones(body),
    shows: [...fishInside()],
  },
};
