/** The parts and the inside of the bird. */
import { birdBones, birdInside } from '../../kit/insides.mjs';

export const views = {
  topics: ["bird", "bluebird", "songbird"],
  whole: { says: "A bluebird sings and catches bugs." },
  parts: {
    says: "Wings to fly, a beak to eat, and feathers to stay warm.",
    shows: [
      { name: 'Beak', hue: 'amber', of: ['beak'], tells: "It picks up bugs and seeds." },
      { name: 'Wing', hue: 'blue', of: ['wing', 'quill', 'cover'], tells: "It flaps to fly." },
      { name: 'Tail', hue: 'cyan', of: ['tail'], tells: "It helps the bird steer." },
      { name: 'Legs', hue: 'orange', of: ['leg'], tells: "They hop and hold on." },
      { name: 'Head', hue: 'purple', of: ['head'], tells: "It turns to look around." },
    ],
  },
  inside: {
    says: "A bird's bones are thin and light, so it can fly.",
    build: (body) => birdBones(body, { r: 0.012, wing: [[-0.14, 0.61, 0.17], [0.1, 0.49, 0.18], [-0.1, 0.45, 0.19], [0.14, 0.38, 0.17]] }),
    shows: birdInside(),
  },
};
