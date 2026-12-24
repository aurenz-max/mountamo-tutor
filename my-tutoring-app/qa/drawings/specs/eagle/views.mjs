/** The parts and the inside of the eagle. */
import { birdBones, birdInside, boneIn } from '../../kit/bodies.mjs';

export const views = {
  topics: ["eagle"],
  whole: { says: "A bald eagle soars high in the sky." },
  parts: {
    says: "Wide wings glide. Sharp claws catch fish.",
    shows: [
      { name: 'Beak', hue: 'amber', of: ['beak', 'jaw'], tells: "It is hooked, to tear food." },
      { name: 'Head', hue: 'purple', of: ['head'], tells: "It has eyes that see very far." },
      { name: 'Wing', hue: 'blue', of: ['arm', 'primary', 'secondary', 'covert', 'lining'], tells: "It glides on the wind." },
      { name: 'Claws', hue: 'orange', of: ['claw', 'leg', 'thigh'], tells: "They grab slippery fish." },
      { name: 'Tail', hue: 'cyan', of: ['tail'], tells: "It helps to steer." },
    ],
  },
  inside: {
    says: "A wing is an arm. It has an elbow, a wrist and fingers, with feathers on them.",
    build: (body) => { const b = birdBones(body, { r: 0.0085, legs: ['leg', 'thigh', 'claw'], neck: [], n: [12, 5] }); boneIn(b, body, ['arm'], { name: 'wing bones', fit: 0.62, least: 0.0055 }); return b; },
    shows: birdInside({ tummy: { tells: 'It breaks up fish.' }, wing: { tells: 'They are light, with air inside.' } }),
  },
};
