/** A mosquito standing, facing left. One unit is about 5 mm. */
import { Body } from '../../kit/flesh.mjs';
import { moved } from '../../kit/critters.mjs';
import { TAU, clamp } from '../../kit/legs.mjs';

/** Its wings beat, far slower than real ones, and its body bobs on its legs. */
export function build(t = 0) {
  const flap = (24 * (1 - Math.cos(2 * TAU * t)) * TAU) / 360, bob = 0.02 * Math.sin(TAU * t);
  const move = ([x, y, z], name) => {
    if (name === 'wing' || name === 'vein') { const s = Math.sign(z) || 1, h = y - 0.88, d = Math.abs(z) - 0.07; [y, z] = [0.88 + h * Math.cos(flap) + d * Math.sin(flap), s * (0.07 + d * Math.cos(flap) - h * Math.sin(flap))]; }
    return [x, y + bob * clamp(y / 0.6), z];
  };
  const body = new Body(), b = moved(body, move), A = (p, s) => [p[0], p[1], s * p[2]];
  b.tube('chest', [[-0.3, 0.72, 0, 0.09, 0.09], [-0.18, 0.79, 0, 0.145, 0.13], [-0.02, 0.78, 0, 0.135, 0.12], [0.08, 0.72, 0, 0.07, 0.07]], { k: 0.02, steps: 8 });
  b.tube('rear', [[0.06, 0.71, 0, 0.065, 0.065], [0.25, 0.66, 0, 0.09, 0.085], [0.5, 0.57, 0, 0.088, 0.085], [0.75, 0.47, 0, 0.075, 0.07], [0.95, 0.39, 0, 0.045, 0.042], [1.02, 0.36, 0, 0.015, 0.015]], { k: 0.015, steps: 9 });
  b.tube('chest', [[-0.32, 0.69, 0, 0.04, 0.04], [-0.4, 0.66, 0, 0.045, 0.045]], { k: 0.02 }); b.tube('head', [[-0.42, 0.65, 0, 0.085, 0.085]], { k: 0.02 });
  b.lock('beak', [[-0.48, 0.61, 0], [-0.68, 0.42, 0], [-0.9, 0.2, 0]], 0.02, { flat: 1, root: 1, tip: 0.35, n: 12 });
  for (const s of [1, -1]) {
    b.eye('eye', [-0.44, 0.665, s * 0.055], 0.06);
    b.lock('hairline', [[-0.48, 0.7, s * 0.03], [-0.66, 0.74, s * 0.1], [-0.84, 0.68, s * 0.16]], 0.009, { flat: 1, root: 1, tip: 0.4, n: 10 });
    for (let i = 0; i < 7; i++) { const q = 0.25 + i * 0.1, c = [-0.48 - 0.36 * q, 0.7 + 0.085 * Math.sin(q * 2.6) - 0.02 * q, s * (0.03 + 0.13 * q)]; for (const d of [-1, 1]) b.lock('hairline', [c, [c[0] - 0.03, c[1] + d * 0.035, c[2]], [c[0] - 0.05, c[1] + d * 0.065, c[2]]], 0.0045, { flat: 1, root: 1, tip: 0.3, n: 5 }); }
    b.lock('hairline', [[-0.49, 0.62, s * 0.03], [-0.58, 0.55, s * 0.045], [-0.65, 0.48, s * 0.045]], 0.012, { flat: 1, root: 1, tip: 0.6, n: 8 });
    // Six very long legs: up to the knee, down to the ground. The back pair ends in the air.
    for (const L of [[[-0.2, 0.68, 0.08], [-0.52, 1.0, 0.34], [-0.72, 0.42, 0.5], [-0.98, 0.012, 0.62]], [[-0.08, 0.66, 0.09], [-0.02, 1.06, 0.46], [0.02, 0.42, 0.72], [-0.08, 0.012, 0.92]], [[0.03, 0.67, 0.08], [0.5, 1.08, 0.36], [0.86, 0.46, 0.56], [1.18, 0.012, 0.66]]]) {
      const [h, k, a, f] = L.map(p => A(p, s)); b.tube('leg', [[...h, 0.028, 0.028], [...k, 0.019, 0.019]], { k: 0.01 }); b.tube('leg', [[...k, 0.019, 0.019], [...a, 0.0145, 0.0145]], { k: 0.008 }); b.tube('leg', [[...a, 0.0135, 0.0135], [...f, 0.011, 0.011]], { k: 0.006 }); b.tube('leg', [[...f, 0.011, 0.011], [f[0] - 0.09, 0.012, f[2]  + s * 0.02, 0.01, 0.01]], { k: 0.006 });
    }
    const root = [-0.03, 0.88, s * 0.07], S = (u, v) => { const w = 0.24 * Math.sin(Math.PI * Math.min(1, 0.1 + 0.8 * u)) ** 0.7 * Math.sqrt(1 - Math.max(0, (u - 0.75) / 0.253) ** 2), c = w * (v - 0.4); return [root[0] + 1.12 * u, root[1] + 0.12 * u + 0.05 * Math.sin(u * 3) + c * 0.55, root[2] + s * (0.42 * u - c * 0.8)]; };
    b.sheet('wing', Array.from({ length: 26 }, (_, i) => Array.from({ length: 10 }, (_, j) => S(i / 25, j / 9))));
    const vein = (l, r = 0.0045) => b.lock('vein', l.map(([u, v]) => { const q = S(u, v); return [q[0], q[1] + 0.004, q[2] + s * 0.003]; }), r, { flat: 1, root: 1, tip: 0.5, n: 14 });
    vein([[0, 0.05], [0.4, 0], [0.75, 0], [0.95, 0.2]], 0.007); vein([[0.02, 0.4], [0.5, 0.35], [0.97, 0.45]]); vein([[0.05, 0.7], [0.4, 0.7], [0.8, 0.85]]);
  }
  return body;
}
export const mats = { brown: { color: '#5b4634', gloss: 0.4 }, dark: { color: '#2b2422', gloss: 0.45 }, pale: { color: '#c9b795', gloss: 0.3 }, eye: { color: '#7c1d12', gloss: 0.8 }, wing: { color: '#a9b4bd', rgb: [0.3, 0.33, 0.36], gloss: 0.8, thin: 0.72 }, vein: { color: '#3e3830', gloss: 0.3 } };
export function paint(name, u, up, side, p) {
  if (name === 'eye' || name === 'wing' || name === 'vein') return name;
  if (name === 'rear') return (p[0] * 6.6) % 1 < 0.36 ? 'pale' : ['dark', 1.2];
  if (name === 'leg') return (u > 0.86 && u < 0.97) ? 'pale' : ['dark', 1.3];
  if (name === 'chest') return Math.abs(Math.sin(p[2] * 40)) < 0.28 ? 'pale' : ['brown', 1.1];
  return name === 'head' ? ['brown', 0.9] : ['dark', 1.1];
}
export const creature = { view: { from: [-4.6, 2.5, 6.2], to: [0.08, 0.52, 0], fov: 17, size: 1050 }, motion: { seconds: 0.6, frames: 16 }, still: 0, step: 0.05, fill: 0.3, build, mats, paint, base: 'brown', cell: 0.0095 };
