/** The parts and the inside of the potato. */
import { LIT, ball, line } from '../../kit/plants.mjs';
import { tube } from '../../kit/shapes.mjs';
import { at, add, rad, sub, turnX } from '../../kit/solids.mjs';
import { build } from './model.mjs';

function inside(m) {
  m.move(at(-0.42, 0.72, -0.25, 82).multiply(turnX(-8)), () => {
    m.part('ring', () => { for (const a of [0.35, 1.4, 2.45]) tube(m, Array.from({ length: 50 }, (_, i) => { const w = (i / 50) * 2 * Math.PI, r = 0.57 * Math.cos(w); return [r * Math.cos(a), 0.92 * Math.sin(w), r * Math.sin(a)]; }), 0.02, LIT, { n: 8, loop: true, up: [-Math.sin(a), 0, Math.cos(a)] }); });
    m.part('grains', () => { for (let i = 0; i < 70; i++) { const h = 1 - (2 * (i + 0.5)) / 70, a = i * 2.39996, q = 0.35 + 0.65 * ((i * 0.618) % 1), r = 0.44 * q * Math.sqrt(1 - h * h); ball(m, [r * Math.cos(a), 0.74 * h, r * Math.sin(a)], [0.032, 0.042, 0.032], { n: 9, rows: 6 }); } });
  });
  // The shoots leave the eyes and turn up.
  const eyes = []; m.move(at(-0.42, 0.72, -0.25, 82).multiply(turnX(-8)), () => { for (const [a, y] of [[80, 0.3], [120, -0.35], [60, -0.65], [150, 0.5], [100, 0.85], [170, -0.2]]) { const c = Math.cos(rad(a)), s = Math.sin(rad(a)), r = 0.7 * Math.sqrt(1 - (y / 1.22) ** 2); eyes.push([m.point([(r - 0.14) * c, y, (r - 0.14) * s]), m.point([r * c, y, r * s])]); } });
  m.part('shoots', () => eyes.forEach(([p, q]) => line(m, [p, q, add(add(q, sub(q, p), 0.55), [0, 0.09, 0]), add(add(q, sub(q, p), 0.7), [0, 0.26, 0])], (t) => 0.06 - 0.032 * t)));
}

export const views = {
  topics: ["potato", "potatoes"],
  whole: { says: "A potato grows under the ground." },
  parts: {
    says: "One potato is cut in half, so you can see the white part.",
    build: build,
    shows: [
      { name: 'Eyes', hue: 'pink', of: ['eyes'], tells: "New shoots grow from here." },
      { name: 'Skin', hue: 'amber', of: ['potato', (s) => s.tag === 'half' || s.tag === 'c1'], tells: "It is thin and brown." },
      { name: 'White part', hue: 'cyan', of: ['half'], tells: "It is full of food for the plant." },
    ],
  },
  inside: {
    says: "A potato is a food store. It feeds the new shoots.",
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'New shoots', hue: 'pink', of: ['shoots'], tells: "They grow up to find the light." },
      { name: 'Water ring', hue: 'blue', of: ['ring'], tells: "It carries water to every eye." },
      { name: 'Food grains', hue: 'amber', of: ['grains'], tells: "The plant saves its food here." },
    ],
  },
};
