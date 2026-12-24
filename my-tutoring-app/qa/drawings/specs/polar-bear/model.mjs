/** A polar bear, the brown bear's build in white. */
import { hair } from '../../kit/flesh.mjs';
import { clamp } from '../../kit/legs.mjs';

import { build, creature as brown, paint as coat } from '../bear/model.mjs';

export const mats = { coat: { color: '#d2ccbc', gloss: 0.14 }, dark: { color: '#171414', gloss: 0.6 }, claw: { color: '#4a443c', gloss: 0.45 }, eye: { color: '#120c08', gloss: 0.96 } };
export function paint(name, u, up, side, p, body) {
  const c = coat(name, u, up, side, p, body);
  if (!Array.isArray(c) || c[0] !== 'coat') return c;
  return ['coat', 1 + 0.05 * hair((p[0] + 0.6 * p[1]) * 0.7, (p[1] - 0.4 * p[0] + 0.5 * p[2]) * 0.7) - 0.12 * clamp((0.35 - p[1]) / 0.35)];
}
export const creature = { ...brown, build, mats, paint };
