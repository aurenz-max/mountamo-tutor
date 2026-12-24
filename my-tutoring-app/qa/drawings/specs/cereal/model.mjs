/** A blue bowl of milk with round cereal hoops floating on it. Decimetres. */
import { circle } from '../../kit/solids.mjs';
import { build as bowl, view as bowlView } from '../bowl/model.mjs';
import { tube } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';

export const view = { ...bowlView, from: [-1.2, 4.2, 7.2] };
const milk = { color: '#e6e4dc', gloss: 0.6 }, hoop = ['#c98a3c', '#d59a48', '#b97a30'];

export function build() {
  const m = bowl(), rnd = dice(11), Y = 0.86;
  // The outside wall must not show through the opening: leave out the tiles that only the inside of the wall hides.
  const eye = view.from, through = ([x, y, z]) => { const t = (1.02 - y) / (eye[1] - y); return y < 1.02 - 0.03 && Math.hypot(x + t * (eye[0] - x), z + t * (eye[2] - z)) < 1.27; };
  for (const f of m.solids[1].faces) f.quads = f.quads.filter(q => !q.p.some(through));
  m.part('milk', () => m.lathe({ line: [[1.22, Y], [0.001, Y + 0.004]], n: 72, mat: milk, over: 'inside', tag: 'milk' }));
  m.part('spoon', () => {
    // It stands in the milk and leans on the far rim, and only its handle shows.
    const line = Array.from({ length: 15 }, (_, i) => { const u = i / 14; return [0.5 + 1.35 * u, Y + 0.95 * u + 0.12 * Math.sin(u * Math.PI), -0.35 - 0.75 * u]; });
    tube(m, line, (u) => 0.05 + 0.05 * u, { color: '#c3cad4', metal: 1, gloss: 0.7 }, { n: 14, over: ['milk', 'inside', 'rim', 'bowl'], tag: 'spoon' });
  });
  m.part('hoops', () => {
    // Many small hoops crowded on the milk, each tipped its own way, kept apart so none cuts into another.
    const spots = [];
    for (let k = 0; k < 4000 && spots.length < 46; k++) {
      const r = 1.04 * Math.sqrt(rnd()), a = rnd() * 2 * Math.PI, x = r * Math.cos(a), z = r * Math.sin(a);
      if (spots.every(([p, q]) => Math.hypot(p - x, q - z) > 0.255) && Math.hypot(x - 0.5, z + 0.35) > 0.2) spots.push([x, z]);
    }
    spots.sort((a, b) => a[1] - b[1]).forEach(([x, z], i) => { const tx = 0.7 * (rnd() - 0.5), tz = 0.7 * (rnd() - 0.5); tube(m, circle(0.083, 18).map(([a, b]) => [x + a, Y + 0.03 + tx * a + tz * b, z + b]), 0.04, { color: hoop[i % 3], gloss: 0.15 }, { n: 9, loop: true, up: [0, 1, 0], over: ['milk', 'inside', 'spoon'], tag: 'hoop' }); });
  });
  for (const s of m.solids) if (s.tag === 'bowl' || s.tag === 'rim') s.over = ['inside', 'milk', 'hoop'].filter((t) => t !== s.tag);
  return m;
}

export const views = {
  topics: ['bowl of cereal', 'breakfast cereal'],
  whole: { says: 'Cereal and milk make a quick breakfast.' },
  parts: {
    says: 'The cereal is dry and light, so it floats on the milk.',
    shows: [
      { name: 'Spoon', hue: 'pink', of: ['spoon'], tells: 'It scoops up the milk and cereal.', at: [1.75, 1.85, -0.88] },
      { name: 'Cereal', hue: 'amber', of: ['hoops'], tells: 'It is baked from grain.', at: [0.89, 0.99, 0.09] },
      { name: 'Milk', hue: 'cyan', of: ['milk'], tells: 'It comes from cows.', at: [-1, 0.95, -0.21] },
      { name: 'Bowl', hue: 'blue', of: ['bowl', 'body', 'rim'], tells: 'It is round and holds the milk.', at: [0, 0.19, 0.28] },
    ],
  },
};
