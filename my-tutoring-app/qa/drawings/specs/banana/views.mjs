/** The parts and the inside of the banana. */
import { LIT, ball, carve, line } from '../../kit/plants.mjs';
import { tube } from '../../kit/shapes.mjs';
import { build } from './model.mjs';

function inside(m) {
  // The same bend as the banana's own middle line (model.mjs).
  const mid = (t) => { const a = ((205 + 128 * t) * Math.PI) / 180; return [1.62 * Math.cos(a) + 0.02, 1.62 * Math.sin(a) + 1.98, 0.25 * Math.sin(Math.PI * t)]; };
  m.part('soft', () => tube(m, Array.from({ length: 40 }, (_, i) => mid(0.13 + (0.62 * i) / 39)), (u) => 0.27 * Math.sin(Math.PI * (0.1 + 0.8 * u)) ** 0.5, LIT, { n: 28 }));
  m.part('dots', () => { for (let i = 0; i < 26; i++) { const p = mid(0.18 + (0.52 * i) / 25), a = i * 2.2; ball(m, [p[0], p[1] + 0.045 * Math.cos(a), p[2] + 0.27 + 0.01 * Math.sin(a)], 0.02, { n: 8, rows: 6 }); } });
}

export const views = {
  topics: ["banana"],
  whole: { says: "A banana comes in its own wrapper." },
  parts: {
    says: "The stem joined it to the bunch. The peel comes off.",
    build: () => carve(build(), 'banana', ([x, y]) => (x > 1.13 && y > 1.02 ? 'stem' : x < -1.36 && y > 1.12 ? 'tip' : 'banana')),
    shows: [
      { name: 'Peel', hue: 'amber', of: ['banana'], tells: "It keeps the banana clean." },
      { name: 'Stem', hue: 'orange', of: ['stem'], tells: "It joined the banana to the bunch." },
      { name: 'Tip', hue: 'purple', of: ['tip'], tells: "The flower was here before." },
    ],
  },
  inside: {
    says: "The tiny dark dots in the middle are seeds that did not grow.",
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Soft part', hue: 'amber', of: ['soft'], tells: "It is the part you eat." },
      { name: 'Tiny dots', hue: 'purple', of: ['dots'], tells: "They are very, very small seeds." },
    ],
  },
};
