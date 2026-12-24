/** The parts and the inside of the chick. */
import { birdBones, birdInside, named, spots } from '../../kit/insides.mjs';

export const views = {
  topics: ["chick"],
  whole: { says: "A chick is a baby chicken." },
  parts: {
    says: "Soft yellow down keeps a chick warm.",
    shows: [
      { name: 'Beak', hue: 'amber', of: ['beak'], tells: "It broke the egg open." },
      { name: 'Head', hue: 'purple', of: ['head'], tells: "It looks for food." },
      { name: 'Tiny wing', hue: 'blue', of: ['wing'], tells: "It is too small to fly." },
      { name: 'Legs', hue: 'orange', of: ['leg', 'claw'], tells: "They walk on the first day." },
    ],
  },
  inside: {
    says: "A new chick still has some egg yolk in its tummy. It feeds the chick for the first days.",
    build: (body) => {
      const b = birdBones(body, { trunk: 'down', r: 0.012, wing: [[-0.13, 0.57, 0.17], [0.05, 0.5, 0.2], [-0.08, 0.47, 0.2], [0.1, 0.46, 0.19]], H: null, tummy: [0.4, 0.58], fit: 0.76 }), at = spots(named(body, 'down')[0]), y = at(0.68, -0.32, 0.1).at;
      b.tube('yolk', [[...y, 0.062, 0.062]], { k: 0.002 }); return b;
    },
    shows: birdInside({ yolk: { name: 'Yolk', hue: 'pink', of: ['yolk'], tells: 'It is food from the egg.' }, heart: null, tummy: { tells: 'It grinds up the seeds.' }, breast: { tells: 'It will hold the wing muscles.' }, wing: { tells: 'They are tiny arm bones.' } }),
  },
};
