/** The parts and the inside of the peas. */
import { line, middlesOf } from '../../kit/plants.mjs';
import { build } from './model.mjs';

function inside(m) {
  const P = middlesOf(m, /^p\d$/), R = P.map(p => 0.36 * (1 - 0.32 * (p[0] / 2.3) ** 2)), low = (i, k) => [P[i][0], P[i][1] - k * R[i], P[i][2] + 0.12];
  m.part('tube', () => { line(m, [...P.map((_, i) => low(i, 1.12)), [2.5, 0.88, -0.6]], 0.032); P.forEach((_, i) => line(m, [low(i, 1.1), low(i, 0.98), low(i, 0.85)], 0.04)); });
}

export const views = {
  topics: ["pea", "pea pod"],
  whole: { says: "Peas grow in a row, in a pod." },
  parts: {
    says: "The pod is open, so you can see the peas.",
    build: build,
    shows: [
      { name: 'Peas', hue: 'amber', of: ['peas'], tells: "Each pea is a seed." },
      { name: 'Pod', hue: 'cyan', of: ['pod'], tells: "It keeps the peas safe." },
      { name: 'Stem', hue: 'pink', of: ['stalk'], tells: "It joined the pod to the plant." },
    ],
  },
  inside: {
    says: "Every pea is joined to the pod. That is how it gets its food.",
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Peas', hue: 'amber', of: ['peas'], tells: "A new plant can grow from each one." },
      { name: 'Food tube', hue: 'blue', of: ['tube'], tells: "It feeds every pea." },
    ],
  },
};
