/** The parts and the inside of the foot. */
import { bone, footBones } from '../../kit/insides.mjs';
import { Body } from '../../kit/flesh.mjs';

export const views = {
  topics: ["foot", "feet", "toe", "toes"],
  whole: { says: "A foot helps you stand, walk and jump." },
  parts: {
    says: "Five toes in front, and a round heel behind.",
    shows: [
      { name: 'Toes', hue: 'orange', of: [/^toe/], tells: "They help you balance." },
      { name: 'Heel', hue: 'purple', of: [(n, p) => n === 'foot' && p[0] > 0.55 && p[1] < 0.62], tells: "It touches the ground first." },
      { name: 'Ankle', hue: 'cyan', of: [(n, p) => n === 'foot' && p[1] > 0.62], tells: "It bends when you walk." },
      { name: 'Foot', hue: 'amber', of: ['foot'], tells: "It pushes off the ground." },
      { name: 'Pants leg', hue: 'slate', of: ['cuff'], tells: "It keeps your leg warm." },
    ],
  },
  inside: {
    says: "Your foot has twenty-six bones. They make an arch that is springy.",
    build: (body) => {
      const b = new Body(); footBones(b, body);
      bone(b, 'leg bones', [0.57, 0.95, 0.06], [0.56, 1.9, 0.05], 0.13); bone(b, 'leg bones', [0.6, 0.8, -0.19], [0.62, 1.86, -0.16], 0.065); return b;
    },
    shows: [
      { name: 'Toe bones', hue: 'orange', of: ['toe bones'], tells: "The big toe has only two." },
      { name: 'Arch bones', hue: 'blue', of: ['arch bones'], tells: "They are springy when you jump." },
      { name: 'Ankle bones', hue: 'cyan', of: ['ankle bones'], tells: "They let the foot bend." },
      { name: 'Heel bone', hue: 'purple', of: ['heel bone'], tells: "It is the biggest foot bone." },
      { name: 'Leg bones', hue: 'amber', of: ['leg bones'], tells: "They stand on top of the foot." },
    ],
  },
};
