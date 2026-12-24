/** The parts and the inside of the snail. */
import { insect, soft, heart, lump, middles } from '../../kit/insides.mjs';
import { add } from '../../kit/solids.mjs';

export const views = {
  topics: ["snail", "snails"],
  whole: { says: "A snail carries its shell everywhere it goes." },
  parts: {
    says: "Long horns with eyes on top, and one big flat foot.",
    shows: [
      { name: 'Shell', hue: 'amber', of: ['shell'], tells: "It grows bigger with the snail." },
      { name: 'Eyes', hue: 'cyan', of: ['eye'], tells: "They sit on top of the horns." },
      { name: 'Horns', hue: 'purple', of: ['horn'], tells: "They pull in when touched." },
      { name: 'Head', hue: 'pink', of: [(n, p) => n === 'body' && p[0] < -0.5], tells: "It has a rough tongue inside." },
      { name: 'Foot', hue: 'orange', of: ['foot', 'body'], tells: "It slides on slime." },
    ],
  },
  inside: {
    says: "A snail's soft body curls all the way up inside its shell.",
    build: (body) => {
      const m = body.meshes.find(q => q.name === 'shell'), C = middles(m, 30), at = (k) => C[Math.round(k * 169)], R = (k) => { const i = Math.round(k * 169); return Math.hypot(...[0, 1, 2].map(c => m.pos[i * 90 + c] - C[i][c])); };
      const b = insect({ brain: [-0.66, 0.29, 0.035], mouth: [-0.8, 0.19], food: [[-0.6, 0.2], [-0.4, 0.17], [-0.2, 0.19], [-0.03, 0.23], at(0.77)], r: 0.026 });
      const wind = (name, from, to, fit, n = 34) => b.tube(name, Array.from({ length: n }, (_, i) => { const t = i / (n - 1), k = from + (to - from) * t, r = R(k) * fit * Math.min(1, 0.35 + 5 * t, 0.35 + 5 * (1 - t)); return [...at(k), r, r]; }), { k: 0.003, steps: 3, axis: [0, 0.28, 0.96] });
      wind('curl', 0.12, 0.6, 0.6, 60); wind('tummy', 0.62, 0.78, 0.62); wind('lung', 0.83, 0.97, 0.62, 16);
      heart(b, add(at(0.805), [0, 0, 0.14]), 0.05); lump(b, 'tongue', [[-0.8, 0.17, 0, 0.014, 0.03], [-0.74, 0.185, 0, 0.026, 0.036], [-0.69, 0.2, 0, 0.018, 0.024]]); return b;
    },
    shows: soft({ muscle: null, nerve: null, tongue: { name: 'Rough tongue', hue: 'cyan', of: ['tongue'], tells: 'It scrapes up bits of leaf.' }, lung: { name: 'Lung', hue: 'blue', of: ['lung'], tells: 'It fills up with air.' }, curl: { name: 'Curled body', hue: 'purple', of: ['curl'], tells: 'It winds up inside the shell.' }, heart: { tells: 'It beats slowly.' } }),
  },
};
