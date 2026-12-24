/** The parts and the inside of the tomato. */
import { LIT, ball } from '../../kit/plants.mjs';
import { smooth, turned } from '../../kit/shapes.mjs';
import { at, turnY } from '../../kit/solids.mjs';
import { build } from './model.mjs';

function inside(m) {
  m.part('middle', () => turned(m, smooth([[0.001, 0.14], [0.14, 0.2], [0.17, 0.7], [0.2, 1.1], [0.001, 1.26]], 20), { n: 28, mat: LIT }));
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * 2 * Math.PI + 0.25, c = [0.5 * Math.cos(a), 0.72, 0.5 * Math.sin(a)];
    if (c[2] > 0.3) continue; // the front rooms are taken out, so the middle shows
    m.move(at(...c).multiply(turnY((-a * 180) / Math.PI)), () => {
      m.part('rooms', () => ball(m, [0, 0, 0], [0.25, 0.42, 0.2], { n: 28, rows: 18 }));
      m.part('seeds', () => { for (let i = 0; i < 26; i++) { const y = 0.9 - (1.8 * i) / 25, r = Math.sqrt(1 - y * y), g = i * 2.39996; ball(m, [0.25 * r * Math.cos(g), 0.42 * y, 0.2 * r * Math.sin(g)], [0.045, 0.058, 0.045], { n: 12, rows: 8 }); } });
    });
  }
}

export const views = {
  topics: ["tomato", "tomatoes"],
  whole: { says: "A tomato is a fruit, because it has seeds inside." },
  parts: {
    says: "Green leaves sit on top, like a star.",
    build: build,
    shows: [
      { name: 'Skin', hue: 'pink', of: ['tomato'], tells: "It is thin and shiny." },
      { name: 'Green top', hue: 'cyan', of: ['top'], tells: "It joined the tomato to the plant." },
    ],
  },
  inside: {
    says: "The seeds sit in soft jelly, in little rooms.",
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Seeds', hue: 'amber', of: ['seeds'], tells: "A new plant can grow from one." },
      { name: 'Jelly rooms', hue: 'cyan', of: ['rooms'], tells: "They keep the seeds wet and safe." },
      { name: 'Middle', hue: 'pink', of: ['middle'], tells: "It holds the rooms together." },
    ],
  },
};
