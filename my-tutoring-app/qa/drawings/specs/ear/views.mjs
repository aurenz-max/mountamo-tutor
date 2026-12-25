/** The parts and the inside of the ear. */
import { bone, pipe } from '../../kit/bodies.mjs';
import { Body } from '../../kit/flesh.mjs';
import { add, unit } from '../../kit/solids.mjs';

/** Sound goes in: a ripple runs down the tunnel, the drum shakes, and the tiny bones shake with it. */
const motion = {
  seconds: 1.8, frames: 18, shell: (t, body) => body,
  build: (t, inside) => {
    const b = inside(), rings = [...new Set(b.tubes.filter(d => d.name === 'tunnel').map(d => d.pts[0][2]))].sort((x, y) => y - x);
    const shake = 0.045 * Math.sin(2 * Math.PI * t * 6);
    for (const d of b.tubes) {
      if (d.name === 'tunnel') { const far = Math.abs((((t * 1 - rings.indexOf(d.pts[0][2]) / rings.length) % 1) + 1.5) % 1 - 0.5), more = 1 + 0.9 * Math.max(0, 1 - far * 5); d.pts = d.pts.map(([x, y, z, ...r]) => [x, y, z, ...r.map(v => v * more)]); }
      if (d.name === 'drum' || d.name === 'tiny bones') d.pts = d.pts.map(([x, y, z, ...r]) => [x - shake * 0.6, y + shake * (d.name === 'drum' ? 0.3 : 0.7), z + shake, ...r]);
    }
    return b;
  },
};

export const views = {
  topics: ["ear", "ears", "hearing"],
  whole: { says: "Ears catch sound." },
  parts: {
    says: "The outside of your ear is a funnel for sound.",
    shows: [
      { name: 'Curved edge', hue: 'blue', of: ['edge'], tells: "It scoops up sound." },
      { name: 'Inner fold', hue: 'amber', of: ['fold'], tells: "It sends sound to the hole." },
      { name: 'Little flap', hue: 'purple', of: ['flap'], tells: "It covers part of the hole." },
      { name: 'Lobe', hue: 'pink', of: ['lobe'], tells: "It is soft with no bone." },
      { name: 'Bowl', hue: 'cyan', of: ['ear', 'hollow', 'canal'], tells: "It leads sound to the hole." },
    ],
  },
  inside: {
    motion,
    says: "Sound goes down a tunnel and shakes a tiny drum. That is how you hear.",
    build: () => {
      // Seen from the side of the head, these lie one behind the other, going in.
      const b = new Body(), T = (z, x = 0, y = 0) => [-0.27 + x - 0.2 * z, -0.05 + y, z], ring = (c, r, X, Y, n = 13, turn = 1.5) => Array.from({ length: n }, (_, i) => { const a = (i / (n - 1)) * Math.PI * turn; return c.map((v, j) => v + r * (X[j] * Math.cos(a) + Y[j] * Math.sin(a))); });
      for (let i = 0; i < 7; i++) pipe(b, 'tunnel', ring(T(0.05 - 0.17 * i, 0.012 * i), 0.125 - 0.004 * i, [1, 0, 0], [0, 1, 0], 25, 2), 0.02, { steps: 2 });
      b.tube('drum', [[...T(-1.2, 0.09), 0.135, 0.135], [...T(-1.235, 0.09), 0.135, 0.135]], { k: 0.004 });
      bone(b, 'tiny bones', T(-1.35, 0.09, 0.0), T(-1.4, 0.13, 0.3), 0.04); bone(b, 'tiny bones', T(-1.42, 0.16, 0.31), T(-1.55, 0.3, 0.1), 0.038); bone(b, 'tiny bones', T(-1.56, 0.31, 0.08), T(-1.7, 0.46, 0.06), 0.034);
      const N = 44, c = T(-1.95, 0.74, -0.02); pipe(b, 'snail', Array.from({ length: N }, (_, i) => { const t = i / (N - 1), a = Math.PI + t * 2.6 * 2 * Math.PI, q = 0.25 * (1 - 0.86 * t); return [c[0] + q * Math.cos(a), c[1] + q * Math.sin(a), c[2] + 0.2 * t]; }), (u) => 0.088 * (1 - 0.62 * u), { steps: 3 });
      // Three loops stand like the petals of a flower, each turned its own way.
      const o = T(-1.95, 0.52, 0.27); for (const [d, side] of [[[-0.5, 0.85, 0], [0.75, 0.45, 0.45]], [[0.62, 0.78, 0], [0.5, -0.4, 0.75]], [[-0.95, 0.05, 0.3], [0.25, 0.42, 0.87]]]) { const D = unit(d); pipe(b, 'loops', ring(add(o, D, 0.17), 0.155, D, unit(side), 17, 2), 0.032, { steps: 3 }); }
      return b;
    },
    shows: [
      { name: 'Ear tunnel', hue: 'blue', of: ['tunnel'], tells: "Sound goes in here." },
      { name: 'Ear drum', hue: 'amber', of: ['drum'], tells: "It shakes when sound hits it." },
      { name: 'Tiny bones', hue: 'orange', of: ['tiny bones'], tells: "They are your smallest bones." },
      { name: 'Snail part', hue: 'purple', of: ['snail'], tells: "It tells the brain about sounds." },
      { name: 'Balance loops', hue: 'cyan', of: ['loops'], tells: "They stop you falling over." },
    ],
  },
};
