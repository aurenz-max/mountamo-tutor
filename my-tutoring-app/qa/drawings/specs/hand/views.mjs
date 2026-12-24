/** The parts and the inside of the hand. */
import { bone, handBones } from '../../kit/insides.mjs';
import { Body } from '../../kit/flesh.mjs';

export const views = {
  topics: ["hand", "hands", "finger", "fingers"],
  whole: { says: "A hand can hold, wave, point and count to five." },
  parts: {
    says: "Four fingers and one thumb. The thumb helps you hold things.",
    shows: [
      { name: 'Thumb', hue: 'orange', of: ['thumb'], tells: "It helps you hold things." },
      { name: 'Fingers', hue: 'blue', of: [/finger/], tells: "There are four of them." },
      { name: 'Palm', hue: 'amber', of: ['palm'], tells: "It is the flat part." },
      { name: 'Sleeve', hue: 'slate', of: ['cuff'], tells: "It keeps your arm warm." },
    ],
  },
  inside: {
    says: "Your hand has twenty-seven bones. That is why it can bend in so many ways.",
    build: (body) => {
      const b = new Body(); handBones(b, body);
      bone(b, 'arm bones', [0.1, -0.9, 0], [0.09, -0.09, 0.01], 0.075); bone(b, 'arm bones', [-0.1, -0.9, -0.02], [-0.12, -0.11, 0.0], 0.06); return b;
    },
    shows: [
      { name: 'Finger bones', hue: 'blue', of: ['finger bones'], tells: "Each finger has three." },
      { name: 'Thumb bones', hue: 'orange', of: ['thumb bones'], tells: "The thumb has only two." },
      { name: 'Palm bones', hue: 'amber', of: ['palm bones'], tells: "There are five of them." },
      { name: 'Wrist bones', hue: 'purple', of: ['wrist bones'], tells: "They are small, like pebbles." },
      { name: 'Arm bones', hue: 'cyan', of: ['arm bones'], tells: "There are two, side by side." },
    ],
  },
};
