/** The parts and the inside of the hen. */
import { birdBones, birdInside, named, spots } from '../../kit/insides.mjs';

export const views = {
  topics: ["hen", "hens", "chicken"],
  whole: { says: "A hen lays eggs." },
  parts: {
    says: "A red comb on her head. Strong feet to scratch for food.",
    shows: [
      { name: 'Comb', hue: 'pink', of: ['comb'], tells: "It helps the hen stay cool." },
      { name: 'Beak', hue: 'amber', of: ['beak'], tells: "It pecks up seeds." },
      { name: 'Wing', hue: 'blue', of: ['wing', (n, p) => n === 'plume' && Math.hypot((p[0] - 0.02) / 0.2, (p[1] - 0.62) / 0.1) < 1], tells: "It flaps for a short flight." },
      { name: 'Tail', hue: 'cyan', of: ['tail'], tells: "It helps with balance." },
      { name: 'Legs', hue: 'orange', of: ['leg', 'claw', 'drum'], tells: "They scratch the ground for food." },
    ],
  },
  inside: {
    says: "An egg grows inside the hen. The shell goes on last.",
    build: (body) => {
      const b = birdBones(body, { r: 0.012, wing: null, H: null, tummy: [0.34, 0.5] }), at = spots(named(body, 'body')[0]);
      const e = at(0.7, 0.02, 0.1).at; b.tube('egg', [[e[0] - 0.045, e[1] - 0.01, e[2], 0.052, 0.052], [e[0], e[1], e[2], 0.07, 0.07], [e[0] + 0.05, e[1] + 0.012, e[2], 0.05, 0.05]], { k: 0.01, steps: 7 });
      [[0.48, 0.24, 0.026], [0.53, 0.32, 0.018], [0.5, 0.42, 0.012], [0.45, 0.36, 0.014]].forEach(([t, y, r]) => b.tube('yolk', [[...at(t, y, 0.2).at, r, r]], { k: 0.002 }));
      return b;
    },
    shows: birdInside({ egg: { name: 'Egg', hue: 'cyan', of: ['egg'], tells: 'It is nearly ready to lay.' }, yolks: { name: 'Tiny yolks', hue: 'pink', of: ['yolk'], tells: 'They will be eggs later.' }, heart: null, breast: null, wing: null, tummy: { tells: 'It grinds food with little stones.' } }),
  },
};
