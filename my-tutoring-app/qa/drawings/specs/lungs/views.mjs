/** The parts and the inside of the lungs. */
import { pipe } from '../../kit/bodies.mjs';
import { Body } from '../../kit/flesh.mjs';

/** Branches that split in two again and again, and end in tiny bags. */
function branch(b, [x, y, z], a, long, r, left) {
  const q = [x + Math.cos(a) * long, y + Math.sin(a) * long, z];
  pipe(b, left > 2 ? 'big branches' : 'small branches', [[x, y, z], [(x + q[0]) / 2 + Math.sin(a) * long * 0.06, (y + q[1]) / 2, z], q], (t) => r * (1 - 0.28 * t), { steps: 4 });
  if (!left) { for (const d of [-0.9, 0, 0.9]) b.tube('air bags', [[q[0] + Math.cos(a + d) * 0.42, q[1] + Math.sin(a + d) * 0.42, z + 0.1, 0.33, 0.33], [q[0] + Math.cos(a + d) * 0.46, q[1] + Math.sin(a + d) * 0.46, z + 0.1, 0.33, 0.33]], { k: 0.05, steps: 2 }); return; }
  for (const d of [-0.46, 0.42]) branch(b, q, a + d, long * 0.76, r * 0.7, left - 1);
}

/** One slow breath: 0 is out, 1 is in. */
const air = (t) => 0.5 - 0.5 * Math.cos(2 * Math.PI * t);
const swell = (body, name, k) => { for (const t of body.tubes) if (name.test(t.name)) t.pts = t.pts.map(([x, y, z, h, w]) => [x, y, z, h * k, w * k]); };
/** The muscle under the lungs pulls flat, so they grow and the tiny bags fill. */
const motion = {
  seconds: 4.5, frames: 20,
  shell: (t, body) => {
    swell(body, /lung/, 0.95 + 0.07 * air(t));
    for (const d of body.tubes) if (d.name === 'dome') d.pts = d.pts.map(([x, y, ...r]) => [x, -8.6 + (y + 8.6) * (1.25 - air(t)), ...r]);
    return body;
  },
  build: (t, inside) => { const b = inside(); swell(b, /air bags/, 0.72 + 0.5 * air(t)); return b; },
};

export const views = {
  topics: ['lung', 'lungs', 'breathe air', 'you breathe', 'we breathe', 'people breathe', 'breathing'],
  whole: { says: 'You have two lungs. They fill with air when you breathe in.' },
  parts: {
    says: 'Air goes down the windpipe and into both lungs.',
    shows: [
      { name: 'Windpipe', hue: 'cyan', of: ['pipe', 'ring'], tells: 'It is the tube air goes down.' },
      { name: 'Right lung', hue: 'blue', of: ['right lung'], tells: 'It is a bit bigger.' },
      { name: 'Left lung', hue: 'purple', of: ['left lung', 'dip'], tells: 'It leaves room for your heart.' },
      { name: 'Breathing muscle', hue: 'orange', of: ['dome'], tells: 'It pulls down to let air in.' },
    ],
  },
  inside: {
    motion,
    says: 'The tubes split like a tree. Tiny bags at the ends take in the air.',
    build: () => {
      const b = new Body();
      pipe(b, 'windpipe', [[0, 14.4, 0.4], [0, 11, 0.3], [0, 7.3, 0.2]], 0.72);
      for (const s of [-1, 1]) {
        pipe(b, 'big branches', [[0, 7.4, 0.2], [s * 1.6, 6.0, 0.2], [s * 3.4, 4.6, 0.4]], (t) => 0.62 - 0.12 * t);
        const turn = (a) => (s > 0 ? a : Math.PI - a);
        branch(b, [s * 2.4, 5.4, 0.4], turn(1.0), 1.9, 0.36, 2); branch(b, [s * 3.4, 4.6, 0.4], turn(-0.25), 2.0, 0.38, 2); branch(b, [s * 3.4, 4.6, 0.4], turn(-1.2), 2.75, 0.46, 3);
      }
      return b;
    },
    shows: [
      { name: 'Windpipe', hue: 'cyan', of: ['windpipe'], tells: 'It is the tube air goes down.' },
      { name: 'Big branches', hue: 'blue', of: ['big branches'], tells: 'They take air to each lung.' },
      { name: 'Small branches', hue: 'purple', of: ['small branches'], tells: 'They get thinner and thinner.' },
      { name: 'Air bags', hue: 'amber', of: ['air bags'], tells: 'They pass air into your blood.' },
    ],
  },
};
