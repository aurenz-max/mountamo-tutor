/** A red flag blowing on a pole. Metres divided by two. */
import { Model, circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh } from '../../kit/shapes.mjs';

export const view = { from: [-0.9, 1.9, 9.2], to: [0.62, 1.72, 0], fov: 24, size: 800 };
const cloth = { color: '#c4141e', gloss: 0.12 }, steel = paint('#aab3be', 0.6), gold = paint('#d69a1c', 0.8);

export function build(t = 0) {
  const m = new Model(), w = 2 * Math.PI * t;
  m.part('base', () => m.lathe({ line: [[0.42, 0], [0.42, 0.08], [0.36, 0.13], [0.1, 0.17], [0.08, 0.26]], n: 48, mat: paint('#5a6472', 0.3), tag: 'base' }));
  m.part('pole', () => { m.rod([0, 0.2, 0], [0, 3.36, 0], 0.045, steel, { over: 'base', tag: 'pole' }); m.ball({ at: [0, 3.42, 0], r: 0.1, mat: gold, over: 'pole', tag: 'knob' }); });
  // The ripple runs away from the pole and grows as it goes.
  m.part('cloth', () => mesh(m, Array.from({ length: 45 }, (_, i) => { const u = i / 44; return Array.from({ length: 15 }, (_, j) => { const v = j / 14, g = u ** 0.8; return [0.05 + 2.02 * u - 0.05 * g * Math.sin(8 * u - w + 1), 3.22 - 1.3 * v - 0.14 * u * u + 0.07 * g * Math.sin(6.5 * u - w + 0.4), 0.3 * g * Math.sin(8.2 * u - w + 0.9 * v)]; }); }), { mat: cloth, ring: false, over: 'pole', tag: 'cloth' }));
  m.part('rings', () => { for (const y of [3.14, 2.02]) m.hose({ pts: circle(0.065, 14).map(([x, z]) => [x, y, z]).concat([[0.065, y, 0]]), r: 0.016, mat: gold, over: ['pole', 'cloth'] }); });
  return m;
}
export const motion = { seconds: 2.4, frames: 20, build, slip: 4 };

export const views = {
  topics: ['a flag', 'flagpole', 'flagpoles'],
  whole: { says: 'A flag waves in the wind.' },
  parts: {
    says: 'Wind blows the cloth. Rings hold it on the pole.',
    shows: [
      { name: 'Cloth', hue: 'pink', of: ['cloth'], tells: 'It waves when the wind blows.', at: [0.82, 2.56, -0.01] },
      { name: 'Pole', hue: 'cyan', of: ['pole'], tells: 'It holds the flag up high.', at: [0, 3.41, -0.02] },
      { name: 'Rings', hue: 'amber', of: ['rings'], tells: 'They tie the cloth to the pole.', at: [0.02, 3.14, -0.01] },
      { name: 'Base', hue: 'purple', of: ['base'], tells: 'It is heavy, so the pole stands.', at: [0.09, 0.06, 0.02] },
    ],
  },
};
