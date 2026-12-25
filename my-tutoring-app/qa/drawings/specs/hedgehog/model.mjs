/** A hedgehog walking to the left. One unit is about 14 cm. */
import { unit } from '../../kit/solids.mjs';
import { dice } from '../../kit/parts.mjs';
import { Body, frame, hair } from '../../kit/flesh.mjs';
import { inFrame, ear, eyes, sole, about, moved } from '../../kit/critters.mjs';
import { TAU, clamp } from '../../kit/legs.mjs';

/** It walks with short steps and sniffs as it goes. */
export function build(t = 0) {
  const S = Math.sin(TAU * t), rise = 0.01 * (1 - Math.cos(2 * TAU * t)), move = ([x, y, z]) => about([x, y + rise, z], [-0.4, 0.33], 3 * S * clamp((-x - 0.42) / 0.14));
  const body = new Body(), b = moved(body, move), r = dice(9);
  b.tube('fur', [[-0.42, 0.3, 0, 0.17, 0.17], [-0.2, 0.36, 0, 0.27, 0.28], [0.1, 0.4, 0, 0.33, 0.33], [0.4, 0.34, 0, 0.26, 0.27], [0.58, 0.26, 0, 0.13, 0.14]], { k: 0.05, steps: 12 });
  const H = frame([-0.52, 0.33], -14), T = inFrame(b, H, 0.04);
  T('face', [[-0.05, 0, 0, 0.18, 0.18], [0.05, -0.01, 0, 0.165, 0.165], [0.13, -0.04, 0, 0.11, 0.115], [0.19, -0.045, 0, 0.066, 0.07], [0.225, -0.036, 0, 0.044, 0.046]], { k: 0.05, steps: 8 });
  T('nose', [[0.262, -0.014, 0, 0.038, 0.042]], { k: 0.008 });
  for (const s of [1, -1]) { T('mouth', [[0.1, -0.125, s * 0.085, 0.004, 0.014], [0.19, -0.092, s * 0.03, 0.004, 0.014]], { k: 0.005, cut: true }); ear(b, H, s, { f: -0.03, u: 0.11, z: 0.12, tall: 0.1, wide: 0.075, out: 0.04, name: 'ear' }); }
  eyes(b, H, [0.115, 0.035, 0.07], 0.034);
  for (const s of [1, -1]) for (const [x, f0] of [[-0.26, s > 0 ? -0.06 : 0.05], [0.34, s > 0 ? 0.05 : -0.05]]) { const f = f0 * Math.cos(TAU * t), up = 0.045 * Math.max(0, S * Math.sign(f0)); body.tube('face', [[x, 0.2 + rise, s * 0.16, 0.09, 0.075], [x + f, 0.12 + up, s * 0.17, 0.036, 0.036]], { k: 0.04 }); sole(body, [x + f + 0.02, 0.095 + up, s * 0.17], 0.1, { r: 0.028, name: 'face', splay: 0 }); }
  // Spines grow all over the back and lean toward the tail.
  const spots = []; for (let i = 0; i < 270; i++) { const x = i * 0.61803 % 1, a = ((i + 0.5) / 270) * 2 - 1; spots.push([-0.42 + 1.02 * x, a * 1.95 + 0.04 * (r() - 0.5)]); }
  spots.forEach(([x, a]) => { const q = (x - 0.1) / 0.56, R = 0.34 * Math.sqrt(Math.max(0.06, 1 - q * q * 0.95)), n = unit([0.9 * q, Math.cos(a), Math.sin(a)]), c = [x, 0.38 - 0.06 * q * q, 0], root = b.outside([c[0], c[1] + R * Math.cos(a), R * Math.sin(a)], n, -0.012), d = unit([n[0] + 0.75, n[1] + 0.1, n[2]]), l = 0.075 + 0.025 * r(); b.lock('spine', [root, root.map((v, k) => v + (n[k] * 0.5 + d[k] * 0.5) * l * 0.5), root.map((v, k) => v + d[k] * l)], 0.0125, { n: 4, flat: 1, root: 1, tip: 0.1 }); });
  return body;
}
export const mats = { fur: { color: '#5a4230', gloss: 0.1 }, face: { color: '#d9bd96', gloss: 0.14 }, spine: { color: '#6b4a30', gloss: 0.3 }, tip: { color: '#d9c9a8', gloss: 0.3 }, dark: { color: '#1d1614', gloss: 0.6 }, eye: { color: '#0d0907', gloss: 0.97 }, claw: { color: '#4a3a2e', gloss: 0.4 } };
export function paint(name, u, up, side, p) {
  if (name === 'eye' || name === 'claw') return name;
  if (name === 'nose') return 'dark';
  if (name === 'mouth') return ['dark', 0.8];
  if (name === 'spine') return u > 0.72 ? 'tip' : ['spine', 0.7 + 0.6 * u];
  const h = 1 + 0.1 * hair(p[0], p[1] + p[2]);
  if (name === 'ear') return ['face', 0.8];
  return name === 'fur' ? (p[1] < 0.2 ? ['face', 0.8 * h] : ['fur', h]) : ['face', h];
}
export const creature = { view: { from: [-4.8, 2.3, 6.8], to: [-0.05, 0.36, 0], fov: 10.6, size: 1000 }, motion: { seconds: 0.9, frames: 14 }, still: 0, step: 0.15, fill: 0.24, build, mats, paint, base: 'fur', cell: 0.0078 };
