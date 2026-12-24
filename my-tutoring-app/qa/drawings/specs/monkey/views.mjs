/** The parts and the inside of the monkey. */
import { backLine, bag, beads, boneIn, bones, chain, depthGain, evenly, named, outside, ribs, skull, spots } from '../../kit/insides.mjs';
import { Body } from '../../kit/flesh.mjs';

export const views = {
  topics: ["monkey"],
  whole: { says: "A monkey climbs with its hands, feet and tail." },
  parts: {
    says: "Hands and feet can both hold on.",
    shows: outside({ ear: { tells: 'It hears other monkeys.' }, nose: null, head: { name: 'Face', of: ['head', 'face', 'nostril'], tells: 'It shows how the monkey feels.' }, feet: { name: 'Hands', of: ['hand'], tells: 'They pick, peel and hold.' }, food: { name: 'Banana', hue: 'pink', of: ['peel', 'fruit'], tells: 'It is lunch.' }, tail: { tells: 'It helps with balance.' }, legs: { name: 'Arms and legs', of: ['arm', 'leg'], tells: 'They swing and climb.' } }),
  },
  inside: {
    says: "A monkey's hand has the same bones as yours.",
    build: (body) => {
      const b = new Body(), T = named(body, 'body')[0], h = named(body, 'head')[0].pts[0], back = backLine(T, 0.62, [0.06, 0.98]).map(p => p.slice(0, 3));
      beads(b, 'backbone', back, 14, { r: 0.02 }); chain(b, 'neck bones', evenly([back[0], [(back[0][0] + h[0]) / 2, (back[0][1] + h[1]) / 2, 0], [h[0] + 0.02, h[1] - 0.05, 0]], 4), 0.018);
      ribs(b, T, { r: 0.0095, n: 9, span: [0.14, 0.6], sweep: 0.02 });
      boneIn(b, body, ['arm', 'leg'], { fit: 0.36 }); boneIn(b, body, ['hand'], { name: 'hand bones', fit: 0.55 });
      beads(b, 'tail bones', named(body, 'tail')[0].pts.map(p => [p[0], p[1], p[2], p[3] * 0.38]), 26, { spine: 0 });
      skull(b, body, ['head', 'face'], { fit: 0.8 });
      bag(b, 'tummy', [0.62, 0.7, 0.8].map((t, i) => { const v = spots(T)(t, -0.2); return [...v.at, v.r * [0.26, 0.42, 0.26][i], v.w * [0.26, 0.45, 0.26][i]]; }));
      b.gain = depthGain(); return b;
    },
    shows: bones({ tail: { tells: 'They bend and curl.' }, hands: { name: 'Hand bones', hue: 'pink', of: ['hand bones'], tells: 'They bend to hold things.' }, heart: null, legs: { name: 'Arm and leg bones', tells: 'They help the monkey climb.' } }),
  },
};
