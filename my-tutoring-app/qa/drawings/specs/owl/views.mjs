/** The parts and the inside of the owl. */
import { birdBones, birdInside } from '../../kit/insides.mjs';

export const views = {
  topics: ["owl"],
  whole: { says: "An owl hunts at night." },
  parts: {
    says: "Big eyes see in the dark. Soft wings make no sound.",
    shows: [
      { name: 'Eyes', hue: 'cyan', of: ['eye'], tells: "They see in the dark." },
      { name: 'Beak', hue: 'amber', of: ['beak'], tells: "It is hooked and sharp." },
      { name: 'Wing', hue: 'blue', of: ['wing'], tells: "It flies without a sound." },
      { name: 'Claws', hue: 'orange', of: ['foot', 'claw'], tells: "They hold on tight." },
      { name: 'Head', hue: 'purple', of: ['head', 'brow', 'tuft', (n, p) => n === 'plume' && p[1] > 0.88], tells: "It turns almost all the way round." },
    ],
  },
  inside: {
    says: "An owl's neck has fourteen small bones, two times as many as yours. It can look right behind itself.",
    build: (body) => {
      const b = birdBones(body, { r: 0.014, legs: ['foot'], neck: [[0.09, 0.8, 0]], n: [10, 14], H: null, legFit: 0.5, fit: 0.76, wing: [[0.02, 0.74, 0.17], [0.07, 0.47, 0.2], [-0.05, 0.66, 0.21], [0.04, 0.36, 0.2]] });
      // The eyes are tubes that reach deep into the skull.
      for (const e of body.eyes) b.tube('eyes', [[...e.at, e.r * 1.35, e.r * 1.35], [e.at[0] * 0.55, e.at[1], e.at[2] * 0.75, e.r * 0.95, e.r * 0.95]], { k: 0.004 });
      return b;
    },
    shows: birdInside({ eyes: { name: 'Eyes', hue: 'cyan', of: ['eyes'], tells: 'They are huge inside the head.' }, neck: { name: 'Neck bones', hue: 'pink', of: ['neck bones'], tells: 'There are fourteen, so it turns.' }, back: { of: ['backbone'] }, heart: null, breast: null, tummy: { tells: 'It breaks up the food.' } }),
  },
};
