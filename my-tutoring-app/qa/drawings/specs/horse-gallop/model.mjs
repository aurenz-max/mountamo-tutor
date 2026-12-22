/** The bay horse at a gallop. The hind feet land one after the other, then the front feet, then all four are off the ground, folded under the body. */
import { TAU, loop } from '../../kit/legs.mjs';
import { LEGS, build as horse, creature as standing } from '../horse/model.mjs';

const GALLOP = {
  // The back end drops as the hind feet push, and the front end drops as the front feet land.
  rise: loop([[0, 0.0], [0.2, -0.06], [0.5, -0.05], [0.68, 0.02], [0.85, 0.075]]), pitch: (t) => 0.075 * Math.cos(TAU * (t - 0.52)), nod: (t) => Math.cos(TAU * (t - 0.45)), reach: (t) => 0.8 + 0.2 * Math.cos(TAU * (t - 0.42)), wind: 0.85,
  legs: { ...LEGS, down: 0.25, stride: 1.12, lift: 3.4, hindLift: 2.6, curl: 1.3, follow: 1.7, order: { RH: 0, LH: 0.12, RF: 0.3, LF: 0.44 } },
};
export const build = (t = 0) => horse(t, GALLOP);
export const creature = { ...standing, build, view: { from: [-4.6, 2.35, 9.6], to: [-0.05, 1.05, 0], fov: 21, size: 1000 }, motion: { seconds: 0.9, frames: 22 }, still: 0.24, step: 0.045 };
