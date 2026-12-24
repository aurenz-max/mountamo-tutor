/** The parts and the inside of the leg. */
import { bone, footBones } from '../../kit/insides.mjs';
import { Body } from '../../kit/flesh.mjs';

export const views = {
  topics: ["leg", "legs", "knee", "knees"],
  whole: { says: "Legs help you walk, run and jump." },
  parts: {
    says: "Your leg bends in the middle, at the knee.",
    shows: [
      { name: 'Thigh', hue: 'amber', of: [(n, p) => n === 'leg' && p[1] > 4.75], tells: "It has very strong muscles." },
      { name: 'Knee', hue: 'pink', of: [(n, p) => n === 'leg' && p[1] > 3.75], tells: "It bends when you walk." },
      { name: 'Lower leg', hue: 'blue', of: [(n, p) => n === 'leg' && p[1] > 0.95], tells: "It has the calf at the back." },
      { name: 'Foot', hue: 'orange', of: ['foot', /^toe/, 'leg'], tells: "It pushes off the ground." },
      { name: 'Shorts', hue: 'slate', of: ['cuff'], tells: "They cover the top." },
    ],
  },
  inside: {
    says: "The bone in the top of your leg is the longest bone in your body.",
    build: (body) => {
      const b = new Body(); footBones(b, body);
      b.tube('thigh bone', [[0.0, 4.36, 0, 0.3, 0.34], [0.05, 4.62, 0, 0.2, 0.24], [0.18, 5.4, 0, 0.145, 0.15], [0.3, 6.4, 0.04, 0.15, 0.15], [0.32, 6.85, 0.02, 0.2, 0.2]], { k: 0.08 }); b.tube('thigh bone', [[0.32, 6.85, 0.02, 0.17, 0.17], [0.3, 7.12, -0.28, 0.21, 0.21]], { k: 0.12 }); // the round top turns in, toward the hip
      b.tube('shin bones', [[0.06, 3.95, 0.02, 0.24, 0.31], [0.1, 3.65, 0.03, 0.17, 0.2], [0.3, 2.4, 0.03, 0.125, 0.13], [0.49, 1.25, 0.03, 0.12, 0.125], [0.52, 0.98, 0.04, 0.15, 0.17]], { k: 0.05 }); bone(b, 'shin bones', [0.32, 3.65, -0.24], [0.58, 0.85, -0.2], 0.068);
      b.tube('kneecap', [[-0.32, 4.32, 0.03, 0.09, 0.15], [-0.31, 4.14, 0.03, 0.09, 0.14]], { k: 0.03 }); return b;
    },
    shows: [
      { name: 'Thigh bone', hue: 'amber', of: ['thigh bone'], tells: "It is your longest bone." },
      { name: 'Kneecap', hue: 'pink', of: ['kneecap'], tells: "It keeps the knee safe." },
      { name: 'Shin bones', hue: 'blue', of: ['shin bones'], tells: "There are two, side by side." },
      { name: 'Foot bones', hue: 'orange', of: [/heel|ankle|arch|toe/], tells: "There are twenty-six of them." },
    ],
  },
};
