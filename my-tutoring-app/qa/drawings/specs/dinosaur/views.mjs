/** The parts and the inside of the dinosaur. */
import { backLine, beads, bone, boneIn, bones, depthGain, named, ribs, skull } from '../../kit/insides.mjs';
import { Body } from '../../kit/flesh.mjs';

export const views = {
  topics: ["dinosaur", "dinosaurs", "tyrannosaurus", "t rex"],
  whole: { says: "This dinosaur is a Tyrannosaurus rex. It lived long, long ago." },
  parts: {
    says: "Huge jaws, tiny arms and a long tail.",
    shows: [
      { name: 'Head', hue: 'amber', of: ['head', 'nostril'], tells: "It is as long as a door." },
      { name: 'Teeth', hue: 'cyan', of: ['tooth'], tells: "They are as long as bananas." },
      { name: 'Jaw', hue: 'purple', of: ['jaw', 'tongue'], tells: "It bites very hard." },
      { name: 'Tiny arms', hue: 'pink', of: ['arm', (n, p) => n === 'claw' && p[1] > 0.6], tells: "They are short but strong." },
      { name: 'Tail', hue: 'orange', of: [(n, p) => n === 'trunk' && p[0] > 0.45], tells: "It helps with balance." },
      { name: 'Legs', hue: 'blue', of: ['thigh', 'shin', 'foot', 'claw'], tells: "They hold up all that weight." },
    ],
  },
  inside: {
    says: "We know about dinosaurs because people found their bones in the rock.",
    build: (body) => {
      const b = new Body(), T = named(body, 'trunk')[0], back = backLine(T, 0.55, [0.02, 1]), N = named(body, 'neck')[0].pts, h = named(body, 'head')[0].pts[0], cut = back.findIndex(p => p[0] > 0.42);
      beads(b, 'backbone', back.slice(0, cut + 1).map(p => p.slice(0, 3)), 15, { r: 0.026, spine: 1.8 }); beads(b, 'tail bones', back.slice(cut + 1).map((p, i, a) => [p[0], p[1] - p[3] * 0.35, p[2], 0.024 * (1 - 0.75 * i / a.length)]), 24, { spine: 1 });
      beads(b, 'neck bones', [back[0].slice(0, 3), ...[0.5, 0.8].map(t => N[Math.round(t * (N.length - 1))]).map(p => [p[0] + p[3] * 0.35, p[1] + p[3] * 0.2, 0]), [h[0] + 0.07, h[1] + 0.01, 0]], 9, { r: 0.025, spine: 0.8 });
      ribs(b, T, { r: 0.0125, n: 11, span: [0.08, 0.36], high: 0.55, fit: 0.82 });
      skull(b, body, ['head', 'jaw'], { fit: 0.82, socket: 1.6 });
      const e = body.eyes[0]; for (const s of [1, -1]) { b.tube('hole', [[e.at[0] - 0.12, e.at[1] - 0.06, s * 0.09, 0.034, 0.03]], { k: 0.012, cut: true }); b.tube('hole', [[e.at[0] + 0.11, e.at[1] - 0.05, s * 0.125, 0.032, 0.04]], { k: 0.012, cut: true }); }
      for (const m of body.meshes.filter(q => q.name === 'tooth')) b.meshes.push({ ...m, name: 'teeth' });
      boneIn(b, body, ['thigh', 'shin'], { fit: 0.42 }); boneIn(b, body, ['foot'], { fit: 0.5 }); boneIn(b, body, ['arm'], { name: 'arm bones', fit: 0.55 });
      const t = named(body, 'thigh'); for (const q of t) { const p = q.pts[0]; b.tube('hip', [[p[0] - 0.12, p[1] + 0.12, p[2] * 0.5, 0.05, 0.02], [p[0], p[1] + 0.1, p[2] * 0.6, 0.06, 0.022], [p[0] + 0.14, p[1] + 0.11, p[2] * 0.5, 0.045, 0.02]], { k: 0.02 }); bone(b, 'hip', [p[0], p[1] + 0.03, p[2] * 0.7], [p[0] - 0.1, p[1] - 0.2, p[2] * 0.25], 0.022); }
      b.gain = depthGain(0.62, 0.08); return b;
    },
    shows: bones({ heart: null, skull: { tells: 'It has holes to make it lighter.' }, tail: { tells: 'They balance the heavy head.' }, tummy: null, teeth: { name: 'Teeth', hue: 'orange', of: ['teeth'], tells: 'They grew back when they fell out.' }, arms: { name: 'Arm bones', hue: 'pink', of: ['arm bones'], tells: 'They have just two fingers.' } }),
  },
};
