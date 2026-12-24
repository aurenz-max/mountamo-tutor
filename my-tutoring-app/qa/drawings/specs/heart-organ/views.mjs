/** The parts and the inside of the heart. */
import { lump, pipe } from '../../kit/bodies.mjs';
import { Body } from '../../kit/flesh.mjs';

export const views = {
  topics: ['heart pumps', 'heart pump', 'heart beats', 'heart beat', 'heartbeat', 'heart works', 'heart work', 'your heart', 'human heart', 'heart and blood', 'inside a heart', 'the heart', 'our heart'],
  whole: { says: 'This is a real heart. It is as big as your fist.' },
  parts: {
    says: 'Your heart is a pump. Tubes carry blood in and out.',
    shows: [
      { name: 'Big tube', hue: 'pink', of: ['aorta'], tells: 'It takes blood to all of you.' },
      { name: 'Lung tube', hue: 'cyan', of: ['lung tube'], tells: 'It takes blood to your lungs.' },
      { name: 'Return tubes', hue: 'blue', of: ['return tube'], tells: 'They bring blood back to the heart.' },
      { name: 'Right side', hue: 'purple', of: ['right room', 'right top'], tells: 'It pumps blood to your lungs.' },
      { name: 'Left side', hue: 'orange', of: ['left room', 'left top'], tells: 'It pumps blood to your whole body.' },
    ],
  },
  inside: {
    says: 'A heart has four rooms. Little doors keep blood going one way.',
    build: () => {
      const b = new Body();
      lump(b, 'top rooms', [[-2.5, 2.9, 0.95], [-2.8, 1.7, 1.1]].map(([x, y, r]) => [x, y, 0, r, r]), 0.1); lump(b, 'top rooms', [[1.7, 3.2, 0, 0.85, 0.9], [2.9, 2.7, 0, 0.75, 0.8]], 0.1);
      lump(b, 'right room', [[-1.4, 0.6, 0.4, 1.0, 0.9], [-0.7, -0.9, 0.5, 1.15, 0.9], [0.5, -2.2, 0.5, 0.6, 0.6]], 0.1);
      lump(b, 'left room', [[2.0, 0.9, 0, 0.95, 1.0], [2.4, -0.7, 0, 1.05, 1.1], [2.6, -2.4, 0, 0.5, 0.6]], 0.1);
      // A door hangs in two flaps between each top room and the room below it.
      for (const [x, y] of [[-2.1, 1.15], [2.2, 1.95]]) for (const s of [-1, 1]) pipe(b, 'doors', [[x + s * 0.95, y + 0.25, 1.0], [x + s * 0.55, y + 0.05, 1.2], [x + s * 0.14, y - 0.55, 1.25]], 0.19);
      // The blood goes out by two tubes.
      pipe(b, 'ways out', [[1.6, 1.4, -0.4], [0.0, 2.4, -0.4], [-0.8, 4.4, -0.4], [-0.1, 6.0, -0.9], [1.3, 6.4, -1.5], [2.4, 5.5, -2.1], [2.6, 3.8, -2.4]], 0.5);
      pipe(b, 'ways out', [[-0.9, 1.0, 0.8], [0.4, 2.6, 0.9], [1.3, 4.3, 0.1], [2.6, 5.0, -0.7], [4.0, 5.2, -1.1]], 0.46);
      return b;
    },
    shows: [
      { name: 'Top rooms', hue: 'cyan', of: ['top rooms'], tells: 'They fill up with blood first.' },
      { name: 'Little doors', hue: 'amber', of: ['doors'], tells: 'They shut so blood cannot go back.' },
      { name: 'Right pump', hue: 'purple', of: ['right room'], tells: 'It squeezes blood to your lungs.' },
      { name: 'Left pump', hue: 'orange', of: ['left room'], tells: 'It squeezes the hardest.' },
      { name: 'Ways out', hue: 'pink', of: ['ways out'], tells: 'They carry the blood away.' },
    ],
  },
};
