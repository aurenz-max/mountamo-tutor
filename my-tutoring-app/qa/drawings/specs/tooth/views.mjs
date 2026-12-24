/** The parts and the inside of the tooth. */
import { LIT, ball, line } from '../../kit/plants.mjs';
import { mesh, tube } from '../../kit/shapes.mjs';
import { build } from './model.mjs';

function inside(m) {
  // The hard part is a cup behind the soft middle, so the middle shows.
  m.part('hard', () => mesh(m, Array.from({ length: 25 }, (_, i) => { const v = (i / 24) * Math.PI; return Array.from({ length: 25 }, (_, j) => { const w = Math.PI + (j / 24) * Math.PI; return [0.7 * Math.sin(v) ** 0.7 * Math.cos(w), 1.18 - 0.46 * Math.cos(v), 0.42 * Math.sin(v) ** 0.7 * Math.sin(w)]; }); }), { mat: LIT, ring: false }));
  m.part('hard', () => tube(m, Array.from({ length: 60 }, (_, i) => { const v = (i / 60) * 2 * Math.PI, c = Math.cos(v), s = Math.sin(v); return [0.7 * Math.sign(c) * Math.abs(c) ** 0.7, 1.18 + 0.46 * Math.sign(s) * Math.abs(s) ** 0.8, 0]; }), 0.05, LIT, { n: 10, loop: true }));
  m.part('soft', () => { ball(m, [0, 1.12, 0.05], [0.4, 0.23, 0.17], { n: 32, rows: 18 }); for (const s of [-1, 1]) { line(m, [[s * 0.24, 1.2, 0.05], [s * 0.36, 1.38, 0.06], [s * 0.42, 1.5, 0.06]], (t) => 0.11 - 0.07 * t); line(m, [[s * 0.26, 1.02, 0.06], [s * 0.45, 0.62, 0.14], [s * 0.44, 0.1, 0.16]], (t) => 0.1 - 0.05 * t); } });
  m.part('nerves', () => { for (const s of [-1, 1]) line(m, [[s * 0.4, -0.12, 0.2], [s * 0.47, 0.35, 0.24], [s * 0.42, 0.7, 0.24], [s * 0.2, 1.12, 0.26], [s * 0.38, 1.42, 0.2]], 0.022); });
}

export const views = {
  topics: ["tooth", "teeth"],
  whole: { says: "This is a big back tooth. It grinds up food." },
  parts: {
    says: "The top is the part you brush. The roots are hidden in the gum.",
    build: build,
    shows: [
      { name: 'Crown', hue: 'blue', of: ['crown'], tells: "It is the part you can see." },
      { name: 'Roots', hue: 'amber', of: ['roots'], tells: "They hold the tooth in place." },
    ],
  },
  inside: {
    says: "A tooth is alive inside. That is why it can feel hot and cold.",
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Soft middle', hue: 'pink', of: ['soft'], tells: "It keeps the tooth alive." },
      { name: 'Hard part', hue: 'amber', of: ['hard'], tells: "It is a bit like bone." },
      { name: 'Nerves', hue: 'cyan', of: ['nerves'], tells: "They feel hot and cold." },
    ],
  },
};
