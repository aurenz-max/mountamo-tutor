/** The parts and the inside of the crab. */
import { heart, lump, named, soft } from '../../kit/insides.mjs';
import { Body } from '../../kit/flesh.mjs';

export const views = {
  topics: ["crab", "crabs"],
  whole: { says: "A crab walks sideways along the shore." },
  parts: {
    says: "Two big claws in front, and eight legs to walk on.",
    shows: [
      { name: 'Eyes', hue: 'cyan', of: ['eye', 'stalk'], tells: "They stick up to look around." },
      { name: 'Shell', hue: 'amber', of: ['shell'], tells: "It is hard, like a helmet." },
      { name: 'Claws', hue: 'pink', of: ['claw', 'pinch', 'arm'], tells: "They pinch and pick up food." },
      { name: 'Legs', hue: 'blue', of: ['leg', 'tip'], tells: "They walk sideways." },
    ],
  },
  inside: {
    says: "A crab has no bones inside. Its hard shell holds it up.",
    build: (body) => {
      const b = new Body();
      lump(b, 'tummy', [[0, 0.4, 0.2, 0.05, 0.06], [0, 0.42, 0.1, 0.07, 0.08], [0, 0.4, 0.0, 0.03, 0.04]]); heart(b, [0, 0.42, -0.13], 0.09); for (const s of [1, -1]) lump(b, 'brain', [[s * 0.022, 0.4, 0.3, 0.028, 0.028]]);
      // Feathery gills lie in a row under each side of the shell.
      for (const s of [1, -1]) for (let i = 0; i < 7; i++) { const z = 0.17 - 0.062 * i; lump(b, 'gills', [[s * 0.37, 0.31, z, 0.02, 0.02], [s * 0.29, 0.39, z * 0.9, 0.034, 0.02], [s * 0.19, 0.44, z * 0.72 - 0.02, 0.012, 0.01]], 0.002); }
      for (const t of named(body, 'claw', 'pinch', 'arm')) b.tube('muscle', t.pts.map((p, i, a) => { const g = 0.62 * Math.sin(Math.PI * (0.14 + 0.72 * i / (a.length - 1))); return [p[0], p[1], p[2], p[3] * g, p[4] * g]; }), { k: 0.004, steps: 1 });
      return b;
    },
    shows: soft({ muscle: { name: 'Claw muscles', tells: 'They squeeze the claw shut.' }, nerve: null, gills: { name: 'Gills', hue: 'cyan', of: ['gills'], tells: 'They breathe under the water.' }, heart: { tells: 'It pumps the blood around.' }, brain: { tells: 'It is very small.' }, tummy: { tells: 'It has teeth inside to grind.' } }),
  },
};
