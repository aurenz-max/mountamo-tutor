/** A drop of water in the air. Millimetres. */
import { Model, at, circle } from '../../kit/solids.mjs';
import { decal, linear, mix, smooth, turned } from '../../kit/shapes.mjs';
import { paint } from '../../kit/materials.mjs';
import { dice } from '../../kit/parts.mjs';

export const view = { from: [-1.4, 1.2, 8], to: [0, 0.12, 0], fov: 22, size: 1000 }, ground = false;
const deep = linear('#0a5fb4'), light = linear('#4cc3f7');
const line = smooth([[0.001, -1.05], [0.5, -0.93], [0.86, -0.55], [0.94, -0.1], [0.76, 0.4], [0.44, 0.86], [0.17, 1.24], [0.001, 1.46]], 56);

export function build() {
  const m = new Model();
  const on = (a, y, k = 1.004) => { const i = Math.max(1, line.findIndex(q => q[1] >= y)), [r0, y0] = line[i - 1], [r1, y1] = line[i], r = (r0 + ((r1 - r0) * (y - y0)) / (y1 - y0)) * k; return [r * Math.sin(a), y, r * Math.cos(a)]; };
  // Light that enters at the top left comes out low on the right, so a drop is bright on the side away from the lamp.
  m.part('drop', () => turned(m, line, { mat: { color: '#0a6cc4', gloss: 0.25, glow: 0.14, skin: ([x, y]) => mix(deep, light, 0.12 + 0.75 * Math.max(0, (x * 0.7 - y * 0.75 + 0.05))) }, tag: 'drop' }));
  m.part('shine', () => {
    const o = { over: 'drop', noShadow: true }, white = { color: '#f4fbff', glow: 0.9, gloss: 0.1 };
    decal(m, smooth([[-0.78, 0.38], [-0.62, 0.52], [-0.55, 0.2], [-0.62, -0.18], [-0.78, -0.22], [-0.84, 0.08]], 40, true), [-0.7, 0.12], on, white, o);
    decal(m, circle(0.07, 20, -0.68, -0.42), [-0.68, -0.42], on, white, o);
  });
  return m;
}

/** Water molecules, far bigger than they are: one oxygen with two hydrogens, 104 degrees apart. */
function inside(m) {
  const mat = paint('#d5dde8', 0.7), rnd = dice(23), spots = [];
  for (let i = 0; i < 4000 && spots.length < 24; i++) { const y = -0.8 + 1.7 * rnd(), k = line.findIndex(q => q[1] >= y), r = line[Math.max(0, k)][0] - 0.2, x = (rnd() * 2 - 1) * r; if (r > 0.05 && spots.every(q => Math.hypot(q[0] - x, q[1] - y) > 0.33)) spots.push([x, y, 0.1 * (rnd() - 0.5)]); }
  spots.forEach(([x, y, z]) => { const a = rnd() * 2 * Math.PI; m.part('oxygen', () => m.ball({ at: [x, y, z], r: 0.1, mat, noShadow: true })); m.part('hydrogen', () => { for (const s of [-1, 1]) { const b = a + s * 0.91; m.ball({ at: [x + 0.12 * Math.cos(b), y + 0.12 * Math.sin(b), z + 0.03], r: 0.058, mat, noShadow: true }); } }); });
}

export const views = {
  topics: ['water droplet', 'drop of water', 'drops of water', 'raindrop', 'water molecule', 'water molecules'],
  whole: { says: 'A drop is a tiny bit of water.' },
  inside: {
    says: 'Water is made of tiny pieces called molecules, far too small to see. Each has one oxygen and two hydrogens.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Oxygen', hue: 'pink', of: ['oxygen'], tells: 'It is the big one in the middle.', at: [-0.49, 0.38, -0.14] },
      { name: 'Hydrogen', hue: 'cyan', of: ['hydrogen'], tells: 'They are the two small ones.', at: [-0.6, -0.14, -0.06] },
    ],
  },
};
