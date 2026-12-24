/** The parts and the inside of the eye. */
import { pipe } from '../../kit/bodies.mjs';
import { Body } from '../../kit/flesh.mjs';
import { ring } from './model.mjs';

export const views = {
  topics: ['eye', 'eyes', 'eyeball', 'eyesight'],
  whole: { says: 'This is a whole eye. Most of it hides in your head.' },
  parts: {
    says: 'Light goes in through the dark hole in the middle.',
    shows: [
      { name: 'Pupil', hue: 'amber', of: [(n, p) => p[0] < -0.6 && ring(p) < 0.24], tells: 'It is a hole that lets light in.' },
      { name: 'Iris', hue: 'blue', of: [(n, p) => p[0] < -0.6 && ring(p) < 0.6 && n !== 'muscle'], tells: 'It is the part with the color.' },
      { name: 'White part', hue: 'slate', of: ['ball', 'window'], tells: 'It is tough and keeps the shape.' },
      { name: 'Muscles', hue: 'pink', of: ['muscle'], tells: 'They turn your eye to look around.' },
      { name: 'Eye nerve', hue: 'purple', of: ['nerve'], tells: 'It sends the picture to your brain.' },
    ],
  },
  inside: {
    says: 'The lens makes a tiny picture on the back of your eye. It is upside down!',
    build: () => {
      const b = new Body(), turn = (n, f) => Array.from({ length: n + 1 }, (_, i) => f((i / n) * 2 * Math.PI));
      b.tube('lens', [-0.36, -0.27, -0.14, 0, 0.14, 0.27, 0.36].map((y) => { const w = Math.sqrt(1 - (y / 0.44) ** 2); return [-0.44, y, 0, 0.2 * w, 0.43 * w]; }), { k: 0.02, steps: 5 });
      pipe(b, 'iris', turn(36, a => [-0.82, 0.38 * Math.sin(a), 0.38 * Math.cos(a)]), 0.1, { steps: 2 });
      // The back wall: only its far half, so the child looks into the eye.
      b.sheet('screen', Array.from({ length: 31 }, (_, i) => { const a = -1.75 + (i / 30) * 3.5; return Array.from({ length: 19 }, (_, j) => { const t = (j / 18) * (Math.PI / 2) * 0.96, q = 1.07; return [q * Math.cos(a) * Math.cos(t) + 0.02, q * Math.sin(a) * Math.cos(t), -q * Math.sin(t)]; }); }));
      pipe(b, 'nerve', [[1.08, -0.08, 0], [1.6, -0.14, 0], [2.2, -0.26, 0], [2.66, -0.41, 0]], 0.17);
      return b;
    },
    shows: [
      { name: 'Lens', hue: 'cyan', of: ['lens'], tells: 'It makes the picture sharp.' },
      { name: 'Iris', hue: 'blue', of: ['iris'], tells: 'It makes the hole big or small.' },
      { name: 'Back wall', hue: 'amber', of: ['screen'], tells: 'It catches the light.' },
      { name: 'Eye nerve', hue: 'purple', of: ['nerve'], tells: 'It sends the picture to your brain.' },
    ],
  },
};
