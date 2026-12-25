/** The parts and the inside of the heart. */
import { lump, pipe } from '../../kit/bodies.mjs';
import { Body } from '../../kit/flesh.mjs';

/** Up and down once between times a and b, and nothing outside them. */
const squeeze = (t, a, b) => (t <= a || t >= b ? 0 : Math.sin(Math.PI * (t - a) / (b - a)) ** 2);
const ease = (x) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
const top = (t) => squeeze(t, 0, 0.3), low = (t) => squeeze(t, 0.22, 0.62), shut = (t) => ease((t - 0.2) / 0.08) * (1 - ease((t - 0.62) / 0.08));
const swell = (body, name, k) => { for (const t of body.tubes) if (name.test(t.name)) t.pts = t.pts.map(([x, y, z, h, w]) => [x, y, z, h * k, w * k]); };
/** One beat. The top rooms squeeze first, then the little doors shut and the two pumps squeeze, and the ways out swell with the blood. */
const motion = {
  seconds: 1.6, frames: 16,
  shell: (t, body) => { swell(body, /room/, 1 - 0.07 * low(t)); swell(body, / top/, 1 - 0.09 * top(t)); return body; },
  build: (t, inside) => {
    const b = inside();
    swell(b, /top rooms/, 1 - 0.24 * top(t)); swell(b, /left room|right room/, 1 - 0.26 * low(t)); swell(b, /ways out/, 1 + 0.2 * squeeze(t, 0.3, 0.75));
    // Shut, the two flaps of a door meet in the middle.
    b.tubes.filter(d => d.name === 'doors').forEach((d, i) => { const x = i < 2 ? -2.1 : 2.2; d.pts = d.pts.map((p, j) => { const k = j / (d.pts.length - 1) * shut(t); return [p[0] + (x - p[0]) * k * 0.9, p[1] + k * 0.45, ...p.slice(2)]; }); });
    return b;
  },
};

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
    motion,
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
