/** A carved horse from a merry-go-round, on its pole. */
import { TAU } from '../../kit/legs.mjs';

import { build as gallop, creature as running } from '../horse-gallop/model.mjs';

export function build() {
  const b = gallop(0.66), y = (x) => 1.17 + b.up(x), ring = (x, y0, r, n = 24) => Array.from({ length: n }, (_, j) => { const a = (j / n) * TAU; return [x + r * Math.cos(a), y0, r * Math.sin(a)]; });
  b.floating = true;
  b.loft('pole', Array.from({ length: 60 }, (_, i) => { const h = 0.05 + (i / 59) * 2.65; return Array.from({ length: 20 }, (_, j) => { const a = (j / 20) * TAU, r = 0.034 * (1 + 0.13 * Math.sin(a * 2 + h * 16)); return [0.02 + r * Math.cos(a), h, r * Math.sin(a)]; }); }));
  b.loft('ball', Array.from({ length: 12 }, (_, i) => { const a = (i / 11) * Math.PI; return ring(0.02, 2.74 - 0.075 * Math.cos(a), 0.075 * Math.sin(a) + 0.001); }), { cap: true });
  // The cloth, then the saddle over it.
  const over = (x, wide, out) => Array.from({ length: 21 }, (_, j) => { const a = -wide + (2 * wide * j) / 20, r = 0.345 - 0.02 * (x + 0.05) ** 2; return [x, y(x) + (r + out) * Math.cos(a), (0.268 + out) * Math.sin(a)]; });
  b.sheet('cloth', Array.from({ length: 12 }, (_, i) => over(-0.24 + i * 0.045, 1.55 + 0.12 * Math.sin((i / 11) * Math.PI), 0.018)));
  b.sheet('saddle', Array.from({ length: 12 }, (_, i) => { const x = -0.17 + i * 0.033; return over(x, 1.0, 0.035 + 0.09 * Math.abs((i - 5) / 6) ** 3).map((p) => p); }));
  return b;
}
export const mats = { coat: { color: '#d8d2c6', gloss: 0.65 }, hair: { color: '#d59a22', gloss: 0.6 }, pole: { color: '#e0a828', gloss: 0.85 }, cloth: { color: '#1f62b4', gloss: 0.4 }, saddle: { color: '#bd2230', gloss: 0.6 }, trim: { color: '#e6b83a', gloss: 0.7 }, hoof: { color: '#d59a22', gloss: 0.6 }, rosy: { color: '#c98a86', gloss: 0.4 }, eye: { color: '#120b08', gloss: 0.93 } };
export function paint(name, u, up, side) {
  if (name === 'mane' || name === 'tail') return 'hair';
  if (name === 'pole' || name === 'ball') return 'pole';
  if (name === 'cloth') return Math.abs(up) > 0.86 || u < 0.1 || u > 0.9 ? 'trim' : 'cloth';
  if (name === 'saddle') return u < 0.08 || u > 0.92 ? 'trim' : 'saddle';
  if (name === 'eye') return 'eye';
  if (name.endsWith('hoof')) return 'hoof';
  if (name === 'nostril' || name === 'mouth') return ['rosy', 0.6];
  return ['coat', 1];
}
export const creature = { ...running, build, mats, paint, floating: true, still: 0, view: { from: [-4.6, 2.35, 9.6], to: [-0.05, 1.38, 0], fov: 21.5, size: 1000 } };
