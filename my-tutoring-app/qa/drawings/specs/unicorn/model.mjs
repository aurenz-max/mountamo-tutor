/** A unicorn: the riding horse in white, with a horn. */
import { TAU } from '../../kit/legs.mjs';

import { build as horse, creature as riding } from '../horse/model.mjs';

export function build(t = 0) {
  const b = horse(t), at0 = (q) => b.H(0.075 - 0.13 * q, 0.04 + 0.42 * q, 0);
  b.loft('horn', Array.from({ length: 26 }, (_, i) => { const q = i / 25, c = at0(q), r = 0.034 * (1 - q) + 0.003; return Array.from({ length: 20 }, (_, j) => { const a = (j / 20) * TAU, k = r * (1 + 0.16 * Math.sin(a + q * 34)); return [c[0] + k * Math.cos(a), c[1] + 0.35 * k * Math.cos(a), k * Math.sin(a)]; }); }));
  return b;
}
export const mats = { coat: { color: '#d6d3dc', gloss: 0.25 }, pink: { color: '#c0508c', gloss: 0.35 }, violet: { color: '#7a4fb8', gloss: 0.35 }, sky: { color: '#3f7cc4', gloss: 0.35 }, horn: { color: '#dca428', gloss: 0.7 }, rosy: { color: '#c99aa4', gloss: 0.3 }, hoof: { color: '#b98a3a', gloss: 0.6 }, eye: { color: '#120b08', gloss: 0.93 } };
export function paint(name, u, up, side, p) {
  if (name === 'mane' || name === 'tail') { const q = Math.sin(name === 'mane' ? p[0] * 26 + p[1] * 9 : p[0] * 34 + p[2] * 30); return q > 0.35 ? 'pink' : q > -0.35 ? 'violet' : 'sky'; }
  if (name === 'eye' || name === 'horn') return name;
  if (name.endsWith('hoof')) return 'hoof';
  if (name === 'nostril' || name === 'mouth') return ['rosy', 0.55];
  if (name === 'muzzle' || name === 'nose' || (name === 'head' && u > 0.85)) return ['rosy', 1.05];
  return ['coat', name === 'ear' ? 0.95 : 1];
}
export const creature = { ...riding, build, mats, paint, view: { from: [-4.6, 2.35, 9.2], to: [-0.13, 1.17, 0], fov: 18.5, size: 1000 } };
