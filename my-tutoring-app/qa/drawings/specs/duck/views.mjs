/** The parts and the inside of the duck. */
import { birdBones, birdInside } from '../../kit/insides.mjs';

export const views = {
  topics: ["duck", "duckling", "ducklings"],
  whole: { says: "A duck swims, walks and flies." },
  parts: {
    says: "Webbed feet push the water. The flat bill scoops up food.",
    shows: [
      { name: 'Bill', hue: 'amber', of: ['bill', 'nostril'], tells: "It scoops food from the water." },
      { name: 'Head', hue: 'purple', of: ['head'], tells: "It dips under the water." },
      { name: 'Wing', hue: 'blue', of: ['wing', 'flight', 'bar', 'back'], tells: "It keeps the duck dry and flies." },
      { name: 'Webbed feet', hue: 'orange', of: ['leg', 'web', 'thigh'], tells: "They push the water like paddles." },
      { name: 'Tail', hue: 'cyan', of: ['tail', 'curl'], tells: "It wiggles off the water." },
    ],
  },
  inside: {
    says: "A duck's bones are light, so it floats and flies.",
    build: (body) => birdBones(body, { r: 0.011, wing: [[-0.24, 0.58, 0.14], [0.02, 0.52, 0.17], [-0.17, 0.48, 0.18], [0.1, 0.5, 0.16]], neck: [[-0.36, 0.68, 0], [-0.425, 0.8, 0]] }),
    shows: birdInside({ tummy: { tells: 'It grinds food with little stones.' }, legs: { name: 'Foot bones', tells: 'They spread out to paddle.' } }),
  },
};
