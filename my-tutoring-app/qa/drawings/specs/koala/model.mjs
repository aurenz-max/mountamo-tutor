/** A koala holding a trunk, looking at the child. One unit is about 45 cm. */
import { round } from '../../kit/solids.mjs';
import { turned } from '../../kit/shapes.mjs';
import { Body, frame, hair } from '../../kit/flesh.mjs';
import { TAU, legs } from '../../kit/legs.mjs';
import { inFrame, ear, moved } from '../../kit/critters.mjs';

/** It looks from side to side, and its body breathes. */
export function build(t = 0) {
  const look = Math.sin(TAU * t), move = ([x, y, z], name) => (name === 'bark' || name === 'claw' ? [x, y, z] : [x, y + 0.008 * look * (y > 0.5 ? 1 : 0), z]);
  const body = new Body(), b = moved(body, move), X = -0.42;
  b.loft('bark', Array.from({ length: 24 }, (_, i) => { const y = -0.12 + (i / 23) * 1.72; return Array.from({ length: 32 }, (_, j) => { const a = (j / 32) * TAU, r = 0.15 * (1 + 0.05 * Math.sin(a * 5 + y * 3) + 0.03 * Math.sin(a * 9 - y * 7)); return [X - 0.05 * y + r * Math.cos(a), y, r * Math.sin(a)]; }); }), { cap: true });
  b.tube('coat', [[0.12, 0.2, 0, 0.23, 0.24], [0.08, 0.42, 0, 0.27, 0.26], [0.02, 0.66, 0, 0.215, 0.215], [-0.02, 0.84, 0, 0.16, 0.17]], { k: 0.06, steps: 9 });
  // The head is turned toward the child.
  const H = frame([-0.0, 1.03, 0.1], 5 * Math.sin(2 * TAU * t), { yaw: -52 + 17 * look }), T = inFrame(b, H, 0.05);
  T('coat', [[-0.05, 0.0, 0, 0.22, 0.24], [0.05, 0.0, 0, 0.225, 0.245], [0.12, -0.04, 0, 0.17, 0.2]], { steps: 7 });
  T('pale', [[0.2, -0.13, 0, 0.075, 0.1]], { k: 0.05 });
  T('nose', [[0.245, 0.05, 0, 0.04, 0.042], [0.285, -0.02, 0, 0.055, 0.056], [0.28, -0.085, 0, 0.046, 0.05]], { k: 0.012, steps: 6 });
  for (const s of [1, -1]) {
    ear(b, H, s, { f: -0.02, u: 0.07, z: 0.2, tall: 0.24, wide: 0.15, out: 0.13, lean: 0.03, turn: 0.95 });
    for (let i = 0; i < 16; i++) { const a = (i / 15) * 2.4 - 0.5; b.lock('tuft', [H(0.02, 0.16 + 0.05 * Math.sin(a), s * (0.26 + 0.02 * Math.cos(a))), H(0.05, 0.17 + 0.1 * Math.sin(a), s * (0.28 + 0.09 * Math.cos(a))), H(0.04, 0.17 + 0.17 * Math.sin(a), s * (0.28 + 0.17 * Math.cos(a)))], 0.018, { n: 7, flat: 0.6, root: 1 }); }
    b.eye('eye', b.outside(H(0.2, 0.045, s * 0.12), H(1, 0.05, s * 0.45).map((v, i) => v - H(0, 0, 0)[i]), -0.012), 0.03);
    // Arms and legs reach round the trunk.
    b.tube('coat', [[0.0, 0.76, s * 0.17, 0.11, 0.1], [-0.18, 0.72, s * 0.23, 0.085, 0.08], [-0.38, 0.78, s * 0.215, 0.07, 0.068], [-0.52, 0.8, s * 0.15, 0.06, 0.06]], { k: 0.04, steps: 7 });
    b.tube('coat', [[0.12, 0.24, s * 0.2, 0.17, 0.12], [-0.1, 0.3, s * 0.26, 0.13, 0.095], [-0.28, 0.2, s * 0.235, 0.085, 0.08], [-0.46, 0.2, s * 0.19, 0.068, 0.068]], { k: 0.05, steps: 7 });
    for (const y of [0.8, 0.2]) for (let i = 0; i < 3; i++) b.lock('claw', [[-0.53, y + 0.035 - i * 0.035, s * 0.18], [-0.59, y + 0.035 - i * 0.035, s * 0.15], [-0.62, y + 0.03 - i * 0.035, s * 0.1]], 0.013, { n: 6, flat: 0.8, root: 1, tip: 0.2 });
  }
  return body;
}
export const mats = { coat: { color: '#8a8d98', gloss: 0.1 }, pale: { color: '#cfcfd2', gloss: 0.1 }, nose: { color: '#26232a', gloss: 0.55 }, bark: { color: '#7a5636', gloss: 0.06 }, claw: { color: '#2a2424', gloss: 0.4 }, eye: { color: '#1a0f0a', gloss: 0.96 } };
export function paint(name, u, up, side, p) {
  if (name === 'eye' || name === 'nose' || name === 'claw') return name;
  if (name === 'bark') return ['bark', 1 + 0.25 * Math.sin(Math.atan2(side, up) * 9 + 2 * Math.sin(p[1] * 9)) + 0.1 * Math.sin(p[1] * 50)];
  const h = 1 + 0.12 * hair((p[0] + p[2]) * 0.8, p[1] * 0.8);
  if (name === 'tuft' || name === 'pale') return ['pale', h];
  if (name === 'ear') return up > 0.2 && u < 0.9 ? ['pale', 0.85] : ['coat', h];
  return ['coat', h];
}
export const creature = { view: { from: [-3.4, 1.9, 8.2], to: [-0.07, 0.68, 0], fov: 12.2, size: 1000 }, motion: { seconds: 3.2, frames: 24 }, still: 0, step: 0.05, fill: 0.26, floating: true, build, mats, paint, base: 'coat', cell: 0.0085 };
