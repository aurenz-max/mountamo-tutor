/** A wild boar: the farm pig's build, dark and shaggy, with tusks and a crest of bristles. */
import { dice } from '../../kit/parts.mjs';
import { frame, hair } from '../../kit/flesh.mjs';
import { TAU, clamp } from '../../kit/legs.mjs';

import { build as pig, creature as farm } from '../pig/model.mjs';

export function build(t = 0) {
  const b = pig(t), r = dice(5), dy = 0.01 * Math.cos(2 * TAU * (t + 0.1)), nod = Math.cos(2 * TAU * (t - 0.06)), H = frame([-0.9, 0.86 + dy - 0.022 * nod], -(27 + 3 * nod));
  for (const s of [1, -1]) b.lock('tusk', [H(0.27, -0.15, s * 0.055), H(0.3, -0.145, s * 0.105), H(0.315, -0.09, s * 0.125), H(0.295, -0.035, s * 0.125)], 0.02, { flat: 0.9, n: 10, root: 1, tip: 0.12 });
  for (let i = 0; i < 90; i++) { const q = i / 89, x = -0.98 + 1.65 * q, y = q < 0.15 ? 0.98 + 0.45 * q : 1.05 + 0.03 * Math.sin(q * 5), l = (0.12 + 0.05 * r()) * (0.6 + 0.6 * Math.sin(Math.PI * Math.min(1, q + 0.25))), z = (r() - 0.5) * 0.09; b.lock('bristle', [[x, y - 0.04 + dy, z], [x + 0.03, y + l * 0.5 + dy, z], [x + 0.1, y + l + dy, z * 1.2]], 0.013, { n: 7, flat: 0.6, root: 1 }); }
  return b;
}
export const mats = { coat: { color: '#5a4230', gloss: 0.14 }, dark: { color: '#2c2220', gloss: 0.4 }, bristle: { color: '#33261f', gloss: 0.2 }, tusk: { color: '#ddd2b6', gloss: 0.5 }, hoof: { color: '#2b2422', gloss: 0.4 }, eye: { color: '#0d0a0a', gloss: 0.94 } };
export function paint(name, u, up, side, p) {
  if (name === 'eye' || name === 'tusk' || name === 'bristle') return name;
  if (name === 'hole') return ['dark', 0.3];
  if (name === 'snout' || name === 'mouth') return ['dark', name === 'mouth' ? 0.5 : 1.3];
  if (name.endsWith('hoof')) return 'hoof';
  const h = 1 + 0.2 * hair((p[0] + 0.5 * p[1]) * 0.8, (p[1] - 0.3 * p[0] + 0.4 * p[2]) * 0.8);
  return ['coat', h * (1 - 0.45 * clamp((0.42 - p[1]) / 0.25)) * (name === 'ear' ? 0.8 : 1)];
}
export const creature = { ...farm, build, mats, paint, base: 'coat' };
