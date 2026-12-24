/** The parts and the inside of the whale. */
import { backLine, bag, beads, bone, bones, chain, depthGain, evenly, heart, named, outside, ribs, skull, spots } from '../../kit/bodies.mjs';
import { Body } from '../../kit/flesh.mjs';
import { sub } from '../../kit/solids.mjs';

export const views = {
  topics: ["whale"],
  whole: { says: "A whale lives in the sea, but it breathes air." },
  parts: {
    says: "The tail pushes it along. The flippers steer.",
    shows: outside({ ear: null, nose: null, head: { name: 'Throat', of: ['throat'], tells: 'It stretches to gulp water.' }, feet: { name: 'Flipper', of: ['flipper'], tells: 'It helps to steer.' }, tail: { of: ['fluke'], tells: 'It pushes the whale along.' }, legs: { name: 'Body', of: ['body'], tells: 'It is smooth, to slip through water.' } }),
  },
  inside: {
    says: "A whale breathes with lungs, through a hole on top of its head. Its flippers have finger bones inside.",
    build: (body) => {
      const b = new Body(), T = named(body, 'body')[0], at = spots(T), back = backLine(T, 0.45, [0.3, 0.99]).map((p, i, a) => [p[0], p[1], p[2], 0.026 - 0.017 * i / a.length]);
      beads(b, 'backbone', back, 26, {}); ribs(b, T, { r: 0.007, n: 9, span: [0.34, 0.6], fit: 0.74, high: 0.45, breast: false });
      skull(b, body, ['mouth'], {}); const f = [0.03, 0.12, 0.22, 0.31].map((t, i) => { const v = at(t, [0.05, 0.2, 0.3, 0.3][i]); return [...v.at, v.r * [0.35, 0.36, 0.36, 0.42][i], v.w * [0.6, 0.6, 0.55, 0.42][i]]; }); b.tube('skull', f, { k: 0.02, steps: 7 });
      b.tube('skull', [0.02, 0.12, 0.22, 0.3].map((t, i) => { const v = at(t, [-0.75, -0.62, -0.5, -0.1][i]); return [v.at[0], v.at[1], v.w * 0.72, 0.018, 0.016]; }), { k: 0.012, steps: 7 });
      for (const m of body.meshes.filter(q => q.name === 'flipper')) { const P = []; for (let i = 0; i < m.pos.length; i += 3) P.push(m.pos.slice(i, i + 3)); const root = P.slice(0, 8).reduce((a, p) => a.map((v, i) => v + p[i] / 8), [0, 0, 0]), far = P.reduce((a, p) => (Math.hypot(...sub(p, root)) > Math.hypot(...sub(a, root)) ? p : a)), d = sub(far, root), mid = [0, 1, 2].map(i => root[i] + d[i] * 0.3), w = P.filter(p => Math.abs(Math.hypot(...sub(p, root)) / Math.hypot(...d) - 0.62) < 0.06), lead = w.reduce((a, p) => (p[0] < a[0] ? p : a)), rear = w.reduce((a, p) => (p[0] > a[0] ? p : a)); bone(b, 'leg bones', root, mid, 0.017); for (let i = 0; i < 4; i++) { const k = 0.2 + 0.2 * i, c = [0, 1, 2].map(j => lead[j] + (rear[j] - lead[j]) * k), t = [0, 1, 2].map(j => c[j] + (far[j] - c[j]) * 0.75); chain(b, 'leg bones', evenly([mid, c, t], 5), 0.007); } }
      for (const s of [1, -1]) bag(b, 'lungs', [0.36, 0.44, 0.52].map((t, i) => { const v = at(t, 0.12, 0.35 * s); return [...v.at, v.r * [0.14, 0.26, 0.16][i], v.w * 0.2]; }));
      const n = at(0.31, 0.93).at, l = at(0.4, 0.15).at; b.tube('blowhole', [[n[0], n[1], 0, 0.02, 0.02], [n[0] + 0.03, n[1] - 0.1, 0.05, 0.013, 0.013], [l[0], l[1], 0.06, 0.013, 0.013]], { k: 0.004, steps: 7 });
      heart(b, at(0.4, -0.45, 0.25).at, 0.055); bag(b, 'tummy', [0.5, 0.58, 0.66].map((t, i) => { const v = at(t, -0.3); return [...v.at, v.r * [0.24, 0.4, 0.24][i], v.w * [0.26, 0.45, 0.26][i]]; }));
      b.gain = depthGain(); return b;
    },
    shows: bones({ lungs: { name: 'Lungs', hue: 'blue', of: ['lungs'], tells: 'They fill with air for a dive.' }, hole: { name: 'Blowhole', hue: 'slate', of: ['blowhole'], tells: 'It is a nose on top.' }, tail: null, tummy: { tells: 'It is full of tiny sea animals.' }, ribs: null, legs: { name: 'Flipper bones', hue: 'cyan', tells: 'They look like finger bones.' } }),
  },
};
