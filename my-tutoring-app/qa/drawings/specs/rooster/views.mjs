/** The parts and the inside of the rooster. */
import { birdBones, birdInside, named, pipe, spots } from '../../kit/insides.mjs';

export const views = {
  topics: ["rooster", "cockerel"],
  whole: { says: "A rooster crows when the sun comes up." },
  parts: {
    says: "A big red comb. Long bright tail feathers.",
    shows: [
      { name: 'Comb', hue: 'pink', of: ['comb'], tells: "It shows he is strong." },
      { name: 'Beak', hue: 'amber', of: ['beak'], tells: "It opens wide to crow." },
      { name: 'Wing', hue: 'blue', of: ['wing', (n, p) => n === 'plume' && Math.hypot((p[0] - 0.02) / 0.2, (p[1] - 0.62) / 0.1) < 1], tells: "It flaps before he crows." },
      { name: 'Tail', hue: 'cyan', of: ['sickle'], tells: "It is long and bright." },
      { name: 'Legs', hue: 'orange', of: ['leg', 'claw', 'drum'], tells: "They scratch the ground for food." },
    ],
  },
  inside: {
    says: "The crow comes from a voice box, deep down where the air pipe splits.",
    build: (body) => {
      const b = birdBones(body, { r: 0.012, wing: [[-0.2, 0.71, 0.14], [0.03, 0.63, 0.17], [-0.16, 0.58, 0.17], [0.1, 0.62, 0.15]], H: null, crop: false }), at = spots(named(body, 'body')[0]), h = named(body, 'face')[0].pts[0], N = named(body, 'neck')[0].pts.at(-1), v = at(0.16, -0.05, 0.4).at;
      pipe(b, 'air pipe', [[h[0] - 0.035, h[1] - 0.03, 0.01], [N[0] - 0.035, N[1] - 0.06, 0.02], [(N[0] + v[0]) / 2 - 0.05, (N[1] + v[1]) / 2, 0.04], v], 0.011);
      b.tube('voice box', [[...v, 0.024, 0.024], [v[0] + 0.02, v[1] - 0.022, v[2], 0.026, 0.026]], { k: 0.006 });
      return b;
    },
    shows: birdInside({ air: { name: 'Air pipe', hue: 'cyan', of: ['air pipe'], tells: 'It carries air down from the beak.' }, voice: { name: 'Voice box', hue: 'pink', of: ['voice box'], tells: 'It makes the loud crow.' }, heart: null, breast: { hue: 'slate', name: 'Ribs', of: ['ribs', 'breastbone', 'leg bones'], tells: 'They are light and strong.' }, legs: null, tummy: { of: ['tummy'] } }),
  },
};
