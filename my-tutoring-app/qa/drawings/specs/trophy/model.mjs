/** A gold trophy. Decimetres divided by 1.5. */
import { Model, at, circle, turnX } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube, turned, vessel } from '../../kit/shapes.mjs';

export const view = { from: [-1.4, 2.4, 8.6], to: [0, 1.32, 0], fov: 22, size: 850 };
const gold = paint('#d69c16', 0.9), deep = paint('#8a5d06', 0.5), black = paint('#20242c', 0.6);

export function build() {
  const m = new Model();
  m.part('base', () => { m.box({ x: [-0.62, 0.62], y: [0, 0.4], z: [-0.5, 0.5], r: 0.05, bevel: 0.04, mat: black, tag: 'base' }); m.box({ x: [-0.32, 0.32], y: [0.1, 0.3], z: [0.5, 0.52], r: 0.02, bevel: 0.008, mat: gold, over: 'base', tag: 'plate' }); });
  m.part('stem', () => turned(m, smooth([[0.4, 0.4], [0.4, 0.46], [0.24, 0.54], [0.1, 0.72], [0.09, 0.86], [0.17, 0.92], [0.17, 0.98], [0.09, 1.04], [0.14, 1.14]], 44), { n: 56, mat: gold, over: ['base', 'plate'], tag: 'stem' }));
  const handle = (s) => smooth([[s * 0.74, 2.16, 0], [s * 1.02, 2.26, 0], [s * 1.2, 2.06, 0], [s * 1.08, 1.72, 0], [s * 0.78, 1.5, 0], [s * 0.52, 1.44, 0]], 34);
  m.part('handles', () => { for (const s of [-1, 1]) tube(m, handle(s), (u) => 0.065 + 0.015 * Math.sin(u * Math.PI), gold, { n: 16, over: ['stem', 'base'], tag: 'handle' }); });
  vessel(m, { out: smooth([[0.001, 1.08], [0.2, 1.1], [0.48, 1.3], [0.68, 1.7], [0.78, 2.2], [0.86, 2.5]], 40), inn: [[0.82, 2.5], [0.74, 2.2], [0.66, 1.9]], mat: gold, inside: deep, n: 72, tag: 'inside', part: 'cup' });
  const wall = m.solids.at(-1); wall.tag = 'wall'; wall.over = ['inside', 'handle', 'stem', 'base'];
  m.part('rim', () => tube(m, circle(0.85, 72).map(([x, z]) => [x, 2.5, z]), 0.045, gold, { n: 14, loop: true, up: [0, 1, 0], over: ['wall', 'inside'], tag: 'rim' }));
  m.part('star', () => m.move(at(0, 1.98, 0.735).multiply(turnX(14)), () => m.ext({ pts: Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 2 * Math.PI + Math.PI / 2, r = i % 2 ? 0.13 : 0.31; return [r * Math.cos(a), r * Math.sin(a)]; }), from: 0, to: 0.06, bevel: 0.02, mat: paint('#f0bd3a', 0.9), over: ['wall', 'inside', 'rim'] })));
  return m;
}

export const views = {
  topics: ['trophy', 'trophies'],
  whole: { says: 'A trophy is a prize for winning.' },
  parts: {
    says: 'Hold it up by the handles! The name goes on the plate.',
    shows: [
      { name: 'Cup', hue: 'amber', of: ['cup', 'rim', 'star', 'body'], tells: 'It is the big shiny bowl.', at: [-0.03, 1.86, 0.21] },
      { name: 'Handles', hue: 'cyan', of: ['handles'], tells: 'They are for lifting it up.', at: [-1.09, 1.73, -0.16] },
      { name: 'Stem', hue: 'pink', of: ['stem'], tells: 'It joins the cup to the base.', at: [-0.01, 0.52, 0.03] },
      { name: 'Name plate', hue: 'orange', of: [(s) => s.tag === 'plate'], tells: 'It tells who won.', at: [-0.12, 0.19, 0.49] },
      { name: 'Base', hue: 'purple', of: ['base'], tells: 'It is heavy, so the trophy stands.', at: [-0.45, 0.17, -0.07] },
    ],
  },
};
