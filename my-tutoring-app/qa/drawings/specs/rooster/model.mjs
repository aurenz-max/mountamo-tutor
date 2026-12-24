/** A rooster walking to the left. It is built like the hen, with a taller comb and a long arching tail. */
import { clamp } from '../../kit/legs.mjs';
import { bird, creature as hen, mats as henMats, paint as henPaint } from '../hen/model.mjs';

export const build = (t = 0) => bird(t, true);
export const mats = { ...henMats, red: { color: '#7a2a10', gloss: 0.4 }, cape: { color: '#a8611c', gloss: 0.5 }, sickle: { color: '#12332c', gloss: 0.75 }, breast: { color: '#1c1a1e', gloss: 0.5 } };
export function paint(name, u, up, side, p, body) {
  if (name === 'sickle') return ['sickle', 0.85 + 0.35 * Math.abs(side) + 0.2 * u]; // green-black, with a shine
  if (name === 'body' || (name === 'plume' && (p[0] < -0.02 || p[1] < 0.6))) return ['breast', 0.9 + 0.5 * clamp((Math.abs(up) - 0.65) * 3)];
  if (name === 'wing' && p[1] < 0.6) return ['sickle', 0.8 + 0.4 * clamp((Math.abs(up) - 0.65) * 3)];
  return henPaint(name, u, up, side, p, body);
}
export const creature = { ...hen, view: { from: [-4.2, 2.0, 7.2], to: [0.06, 0.62, 0], fov: 13.4, size: 1000 }, build, mats, paint, base: 'red' };
export { views } from './views.mjs';
