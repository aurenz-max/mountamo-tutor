/** The parts and the inside of the egg. */
import { LIT, ball, line } from '../../kit/plants.mjs';
import { tube } from '../../kit/shapes.mjs';
import { add, cross, unit } from '../../kit/solids.mjs';
import { build, view } from './model.mjs';

function inside(m) {
  // The line round the egg white follows the shell, a little way in, and faces the child.
  const eye = unit([view.from[0] - view.to[0], 0, view.from[2] - view.to[2]]), across = cross([0, 1, 0], eye);
  m.part('white', () => { for (const k of [0.86, 0.64]) tube(m, Array.from({ length: 60 }, (_, i) => { const v = (i / 60) * 2 * Math.PI, r = 0.565 * Math.sin(v) * (1 + 0.16 * Math.cos(v)) * k; return add([0, 0.75 - 0.735 * Math.cos(v) * k, 0], across, r); }), 0.014, LIT, { n: 8, loop: true, up: eye }); });
  m.part('yolk', () => ball(m, [0, 0.74, 0], [0.27, 0.26, 0.27], { n: 40, rows: 22 }));
  m.part('spot', () => ball(m, add([0, 0.9, 0], eye, 0.215), [0.05, 0.04, 0.05]));
  m.part('strings', () => { for (const s of [-1, 1]) for (const f of [0, Math.PI]) line(m, Array.from({ length: 26 }, (_, i) => { const t = i / 25, a = f + t * 15; return [0.022 * Math.cos(a), 0.74 + s * (0.25 + (s > 0 ? 0.3 : 0.24) * t), 0.022 * Math.sin(a)]; }), 0.012, { n: 8 }); });
  m.part('air', () => ball(m, [0, 0.11, 0], [0.25, 0.055, 0.25], { n: 30, rows: 12 }));
}

export const views = {
  topics: ["egg", "eggs hatch", "egg hatches"],
  whole: { says: "A hen laid this egg." },
  inside: {
    says: "A chick can grow inside an egg. The yolk is its food.",
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Yolk', hue: 'amber', of: ['yolk'], tells: "It is food for the chick." },
      { name: 'Chick spot', hue: 'pink', of: ['spot'], tells: "The chick starts to grow here." },
      { name: 'Egg white', hue: 'cyan', of: ['white'], tells: "It is soft, to keep the yolk safe." },
      { name: 'Strings', hue: 'purple', of: ['strings'], tells: "They hold the yolk in the middle." },
      { name: 'Air pocket', hue: 'blue', of: ['air'], tells: "The chick takes its first breath here." },
    ],
  },
};
