/** A Suffolk lamb a few weeks old, walking to the left: its mother (specs/sheep) with a slim body, short wool, long legs and a big head. */
import { reshaped } from '../../kit/critters.mjs';
import { build as sheep, creature as grown, mats as sheepMats, paint } from '../sheep/model.mjs';

const C = [-0.78, 1.18], BIG = 1.72, HEAD = /^(head|nostril|lid|eye|ear|mouth)$/, SHORT = 0.5, MID = 0.9;
const at = [C[0] * SHORT - 0.02, C[1] - 0.08];
/** A lamb's face is short: the muzzle is drawn in along the line of the head. */
const N = [Math.cos(0.72), Math.sin(0.72)], short = (x, y) => { const far = (-0.9 - x) * N[0] + (1.22 - y) * N[1], in_ = Math.max(0, far) * 0.36; return [x + in_ * N[0], y + in_ * N[1]]; };
export function build(t = 0) {
  return reshaped(sheep(t), (p, name) => {
    const top = Math.hypot(p[0] + 0.86, p[1] - 1.3) < 0.1;
    if (name === 'wool' && top) return [at[0] + (p[0] - C[0]) * 0.9, at[1] + (p[1] - C[1]) * 1.1, p[2] * 0.9, 0.6]; // no wool on a lamb's brow yet
    if (HEAD.test(name)) { const [x, y] = short(p[0], p[1]); return [at[0] + (x - C[0]) * BIG, at[1] + (y - C[1]) * BIG, p[2] * BIG, BIG]; }
    if (name === 'wool') { const front = p[0] < -0.5 && p[1] > 1, k = front ? 0.72 : 0.5; return [p[0] * SHORT, MID + (p[1] - MID) * (front ? 0.86 : 0.52), p[2] * 0.56, k]; }
    return [p[0] * SHORT, p[1], p[2] * 0.7, 0.96];
  });
}
export const mats = { ...sheepMats, wool: { color: '#cfc7b6', gloss: 0.06 } };
export { paint };
export const creature = { ...grown, view: { from: [-4.6, 2.0, 8.6], to: [-0.16, 0.72, 0], fov: 11.6, size: 1000 }, build, mats, paint };
