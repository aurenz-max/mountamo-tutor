/** The parts and the inside of the corn. */
import { line } from '../../kit/plants.mjs';
import { at } from '../../kit/solids.mjs';
import { build } from './model.mjs';

function inside(m) {
  m.move(at(-0.35, 0.5, 0.1, -64), () => m.part('silk', () => { for (let i = 0; i < 26; i++) { const a = i * 2.39996, y = -0.9 + 0.088 * i, r = (q) => 0.47 * Math.min(1, Math.sqrt(Math.max(0.02, 1 - ((q - 0.1) / 1.76) ** 4 * (q > 0.1 ? 1 : 0.3)))), c = Math.cos(a), s = Math.sin(a), e = 0.5 + 0.5 * ((i * 0.618) % 1); line(m, [...[0, 0.33, 0.66, 1].map(t => { const q = y + (1.66 - y) * t; return [r(q) * c, q, r(q) * s]; }), [0.1 * c, 1.84, 0.1 * s], [0.34 * e * c, 2.0 + 0.24 * e, 0.34 * e * s]], 0.014, { n: 8 }); } }));
}

export const views = {
  topics: ["corn", "ear of corn", "corncob"],
  whole: { says: "Corn grows on a tall plant." },
  parts: {
    says: "Rows of seeds stand on a hard cob. Leaves wrap them up.",
    build: build,
    shows: [
      { name: 'Cob', hue: 'pink', of: ['cob'], tells: "It is hard. The seeds sit on it." },
      { name: 'Seeds', hue: 'amber', of: ['seeds'], tells: "You eat this part." },
      { name: 'Leaves', hue: 'cyan', of: ['husk'], tells: "They wrap the corn up." },
    ],
  },
  inside: {
    says: "Every seed has its own silky thread. The threads come out at the top.",
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Cob', hue: 'orange', of: ['cob'], tells: "It is hard. The seeds sit on it." },
      { name: 'Silk', hue: 'cyan', of: ['silk'], tells: "There is one thread for each seed." },
    ],
  },
};
