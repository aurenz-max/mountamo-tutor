/** The parts and the inside of the shell. */
import { ball, line } from '../../kit/plants.mjs';
import { turnX } from '../../kit/solids.mjs';
import { build } from './model.mjs';

function inside(m) {
  m.move(turnX(-14), () => {
    const fan = (a, r, z) => [r * Math.sin(a), 0.22 + r * Math.cos(a), z];
    m.part('muscle', () => ball(m, [0.12, 0.95, 0.2], [0.27, 0.27, 0.12], { n: 32, rows: 16 }));
    m.part('gills', () => { for (let k = 0; k < 4; k++) line(m, Array.from({ length: 24 }, (_, i) => fan(-0.95 + (1.9 * i) / 23, 1.16 + 0.085 * k, 0.32)), 0.03); });
    m.part('eyes', () => { for (let i = 0; i < 25; i++) { const a = -1.2 + 0.1 * i; ball(m, fan(a, 1.62 * (1 - 0.1 * (a / 1.29) ** 2), 0.22), 0.036, { n: 12, rows: 8 }); } });
  });
}

export const views = {
  topics: ["scallop", "seashell", "sea shell"],
  whole: { says: "This is the shell of a scallop, an animal that lives in the sea." },
  parts: {
    says: "The ribs make the shell strong.",
    build: build,
    shows: [
      { name: 'Shell', hue: 'blue', of: ['shell'], tells: "It keeps the animal safe." },
      { name: 'Hinge', hue: 'amber', of: ['hinge'], tells: "The two shells join here." },
    ],
  },
  inside: {
    says: "A scallop claps its two shells to swim. It has many tiny eyes along the edge.",
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Eyes', hue: 'cyan', of: ['eyes'], tells: "They see when something comes near." },
      { name: 'Strong muscle', hue: 'orange', of: ['muscle'], tells: "It snaps the shell shut." },
      { name: 'Gills', hue: 'pink', of: ['gills'], tells: "They breathe under the water." },
    ],
  },
};
