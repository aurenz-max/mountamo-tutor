/** The parts and the inside of the bone. */
import { LIT, line } from '../../kit/plants.mjs';
import { tube } from '../../kit/shapes.mjs';
import { at, circle, turnY } from '../../kit/solids.mjs';
import { build } from './model.mjs';

function inside(m) {
  m.move(at(0, 0.36, 0).multiply(turnY(18)), () => {
    m.part('marrow', () => line(m, [[-0.92, 0, 0], [0, 0, 0], [0.92, 0, 0]], (t) => 0.1 + 0.05 * Math.abs(2 * t - 1) ** 3, { n: 24 }));
    m.part('sponge', () => { for (const s of [-1, 1]) for (const z of [-1, 1]) m.move(at(s * 1.32, 0, z * 0.27).multiply(turnY(s * z * 24)), () => { for (let i = 0; i < 34; i++) { const h = 1 - (2 * (i + 0.5)) / 34, a = i * 2.39996, r = Math.sqrt(1 - h * h), c = [0.29 * r * Math.cos(a), 0.23 * h, 0.22 * r * Math.sin(a)]; tube(m, circle(0.058, 14).map(([x, y]) => [c[0] + x, c[1] + y, c[2]]), 0.016, LIT, { n: 7, loop: true }); } }); });
  });
}

export const views = {
  topics: ["bone"],
  whole: { says: "Bones hold a body up." },
  parts: {
    says: "The ends are round, so bones can bend at a joint.",
    build: build,
    shows: [
      { name: 'Ends', hue: 'amber', of: ['ends'], tells: "They are round and smooth." },
      { name: 'Middle', hue: 'blue', of: ['shaft'], tells: "It is long and strong." },
    ],
  },
  inside: {
    says: "A bone is not solid. It has soft marrow in the middle.",
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Marrow', hue: 'pink', of: ['marrow'], tells: "It is soft and makes new blood." },
      { name: 'Spongy bone', hue: 'cyan', of: ['sponge'], tells: "Tiny holes make it light." },
    ],
  },
};
