/** A basketball. Decimetres. */
import { Model, at, dot, sub, turnY, unit } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mesh } from '../../kit/shapes.mjs';

export const view = { from: [-1.6, 2.6, 8.5], to: [0, 1.2, 0], fov: 22, size: 760 };
const skinO = linear('#c2560e'), pale = linear('#d56a1c'), black = paint('#17120f', 0.2);

export function build(t = 0) {
  const m = new Model(), R = 0.92, u = 2 * t - 1, high = 1.25 * (1 - u * u), flat = 1 - 0.04 * Math.max(0, 1 - high / 0.12), wide = 1 + (1 - flat) * 0.5;
  // It falls and rises as a thrown ball does, and squashes for a moment where it hits the floor.
  const put = ([x, y, z]) => [x * wide, R * flat + y * flat + high, z * wide], turn = turnY(20).multiply(at(0, 0, 0, 24)), k = new Model(), spin = (p) => { k.stack = [turn]; return k.point(p); };
  m.part('ball', () => mesh(m, Array.from({ length: 31 }, (_, i) => { const v = (i / 30) * Math.PI; return Array.from({ length: 52 }, (_, j) => { const a = (j / 52) * 2 * Math.PI; return put([R * Math.sin(v) * Math.cos(a), -R * Math.cos(v), R * Math.sin(v) * Math.sin(a)]); }); }), { mat: { color: '#c2560e', gloss: 0.22 }, tag: 'ball' }));
  m.part('lines', () => {
    const run = (f) => { let part = []; const out = () => { if (part.length > 1) m.hose({ pts: part, r: 0.02, mat: black, over: 'ball', noShadow: true }); part = []; }; for (let i = 0; i <= 64; i++) { const n = unit(spin(f((i / 64) * 2 * Math.PI))), p = put(n.map(q => q * R * 1.002)); if (dot(n, sub(view.from, [0, R, 0])) > R * 1.02) part.push(p); else out(); } out(); };
    run(a => [Math.cos(a), 0, Math.sin(a)]); run(a => [0, Math.cos(a), Math.sin(a)]);
    for (const s of [-1, 1]) run(a => { const x = s * (0.62 + 0.13 * Math.cos(2 * a)), r = Math.sqrt(1 - x * x); return [x, r * Math.cos(a), r * Math.sin(a)]; });
  });
  return m;
}
export const motion = { seconds: 1.1, frames: 20, build };

/** The rubber bag that holds the air, and the threads wound round it. */
function inside(m) {
  const c = [0, 0.92, 0], r = 0.76;
  m.part('air bag', () => m.lathe({ line: Array.from({ length: 31 }, (_, i) => { const a = (i / 30) * Math.PI; return [Math.max(0, r * Math.sin(a)), c[1] - r * Math.cos(a)]; }), n: 60, mat: paint('#c8d2de', 0.5), tag: 'bag' }));
  m.part('threads', () => { for (let k = 0; k < 15; k++) { const y = 1 - (2 * (k + 0.5)) / 15, a = k * 2.39996, q = Math.sqrt(1 - y * y), n = [q * Math.cos(a), y, q * Math.sin(a)], u = unit([n[1], -n[0], 0.01]), v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]]; let run = []; const out = () => { if (run.length > 1) m.hose({ pts: run, r: 0.011, mat: paint('#e8edf5'), over: 'bag', noShadow: true }); run = []; }; for (let i = 0; i <= 60; i++) { const t = (i / 60) * 2 * Math.PI, d = [0, 1, 2].map(j => u[j] * Math.cos(t) + v[j] * Math.sin(t)), p = c.map((w, j) => w + d[j] * (r + 0.012)); if (dot(d, sub(view.from, c)) > 0.8) run.push(p); else out(); } out(); } });
}

export const views = {
  topics: ['basketball', 'basketballs'],
  whole: { says: 'A basketball bounces high.' },
  parts: {
    says: 'The bumpy skin is easy to grip. Black lines join its pieces.',
    shows: [
      { name: 'Bumpy skin', hue: 'amber', of: ['ball'], tells: 'It helps your fingers grip.', at: [-0.33, 1.29, -0.13] },
      { name: 'Lines', hue: 'blue', of: ['lines'], tells: 'They are where the pieces meet.', at: [-0.03, 0.6, 0.52] },
    ],
  },
  inside: {
    says: 'Air is squashed into a rubber bag, and strong threads hold its shape. When the ball lands, the air springs back.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Air bag', hue: 'cyan', of: ['air bag'], tells: 'It is full of squashed air.', at: [-0.2, 1.22, -0.09] },
      { name: 'Threads', hue: 'orange', of: ['threads'], tells: 'They keep the ball round.', at: [-0.63, 1.15, 0.2] },
    ],
  },
};
