/** The parts and the inside of the bat. */
import { backLine, beads, boneIn, bones, chain, depthGain, evenly, heart, middles, named, pouch, ribs, skull, spots } from '../../kit/insides.mjs';
import { Body } from '../../kit/flesh.mjs';

export const views = {
  topics: ["bat"],
  whole: { says: "A bat is the only furry animal that can really fly." },
  parts: {
    says: "Its wings are thin skin. Big ears hear in the dark.",
    shows: [
      { name: 'Ear', hue: 'purple', of: ['ear'], tells: "It hears sounds bounce back." },
      { name: 'Head', hue: 'amber', of: ['head', 'snout', 'jaw', 'nose'], tells: "It squeaks to find its way." },
      { name: 'Fingers', hue: 'orange', of: ['bone'], tells: "They are long and thin." },
      { name: 'Wing skin', hue: 'blue', of: ['skin'], tells: "It pushes the air to fly." },
      { name: 'Arm', hue: 'cyan', of: ['arm'], tells: "It flaps the wing." },
    ],
  },
  inside: {
    says: "A bat's wing is a hand. Its very long fingers hold up the skin.",
    build: (body) => {
      const b = new Body(), T = named(body, 'body')[0], h = named(body, 'head')[0].pts[0], back = backLine(T, 0.5, [0.05, 0.98]).map(p => p.slice(0, 3)), at = spots(T);
      beads(b, 'backbone', back, 13, { r: 0.0095 }); chain(b, 'neck bones', evenly([back[0], [h[0] + 0.02, h[1], 0]], 3), 0.009);
      ribs(b, T, { r: 0.0045, n: 8, span: [0.1, 0.58], sweep: 0.015 }); skull(b, body, ['head', 'snout', 'jaw'], { fit: 0.78 });
      boneIn(b, body, ['arm', 'leg'], { fit: 0.5 });
      // The wing already shows its finger bones. Here they are lit.
      const wide = body.meshes.filter(m => m.name === 'bone'); wide.forEach((m) => { const c = middles(m, 6), L = Math.hypot(...[0, 1, 2].map(i => c[0][i] - c.at(-1)[i])); if (L > 0.03) chain(b, Math.abs(c[0][2]) > 0.2 && L > 0.1 ? 'finger bones' : 'leg bones', evenly(c, L > 0.3 ? 4 : 2), 0.0068); });
      heart(b, at(0.27, -0.3, 0.3).at, 0.032); pouch(b, 'tummy', T, [0.42, 0.68], { y: -0.2, fill: 0.42 });
      b.gain = depthGain(0.7); return b;
    },
    shows: bones({ fingers: { name: 'Finger bones', hue: 'blue', of: ['finger bones'], tells: 'They hold the wing open.' }, tail: null, tummy: { tells: 'It is full of bugs.' }, legs: { name: 'Arm bones', tells: 'They flap the wing.' } }),
  },
};
