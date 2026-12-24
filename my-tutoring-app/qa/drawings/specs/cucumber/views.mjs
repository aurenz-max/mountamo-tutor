/** The parts and the inside of the cucumber. */
import { ball, line } from '../../kit/plants.mjs';
import { at, turnY } from '../../kit/solids.mjs';
import { build } from './model.mjs';

function inside(m) {
  m.move(at(0.42, 0.5, -0.3).multiply(turnY(14)).multiply(at(0, 0, 0, 90)), () => {
    m.part('seeds', () => { for (let k = 0; k < 3; k++) for (const s of [-0.3, 0.3]) for (let i = 0; i < 15; i++) { const a = (k / 3) * 2 * Math.PI + s; m.move(turnY((-a * 180) / Math.PI), () => ball(m, [0.2, -1.5 + 0.17 * i, 0], [0.075, 0.03, 0.045], { n: 12, rows: 8 })); } });
    m.part('tubes', () => { for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * Math.PI + 0.2, R = 0.4; line(m, [[0.05 * Math.cos(a), -1.86, 0.05 * Math.sin(a)], [R * 0.72 * Math.cos(a), -1.5, R * 0.72 * Math.sin(a)], [R * Math.cos(a), -0.8, R * Math.sin(a)], [R * Math.cos(a), 0.1, R * Math.sin(a)], [R * Math.cos(a), 0.97, R * Math.sin(a)]], 0.014, { n: 8 }); } });
  });
}

export const views = {
  topics: ["cucumber"],
  whole: { says: "A cucumber is long, green and full of water." },
  parts: {
    says: "The slices show the pale middle and the seeds.",
    build: build,
    shows: [
      { name: 'Skin', hue: 'blue', of: [(s) => /^(body|s\d)$/.test(s.tag ?? '')], tells: "It keeps the water in." },
      { name: 'Seeds', hue: 'amber', of: [(s) => /c$/.test(s.tag ?? '')], tells: "They are soft enough to eat." },
      { name: 'Watery part', hue: 'cyan', of: [(s) => /[ab]$/.test(s.tag ?? '')], tells: "It is nearly all water." },
    ],
  },
  inside: {
    says: "Rows of seeds run all the way along the middle.",
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Seeds', hue: 'amber', of: ['seeds'], tells: "A new plant can grow from one." },
      { name: 'Water tubes', hue: 'blue', of: ['tubes'], tells: "They filled it with water." },
    ],
  },
};
