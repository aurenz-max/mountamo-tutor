/** A blue zip. Centimetres divided by two. */
import { Model, at, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh } from '../../kit/shapes.mjs';

export const view = { from: [-1.0, 1.0, 9.4], to: [0, 0, 0], fov: 24, size: 780 }, ground = false;
const cloth = { color: '#1a5fb4', gloss: 0.08 }, brass = paint('#d0a02c', 0.85), pull = paint('#c4141e', 0.5);

export function build(t = 0) {
  const m = new Model(), S = 0.25 + 0.95 * Math.cos(2 * Math.PI * t), T = 1.8;
  // Above the slider the two sides part; below it their teeth are locked together.
  const open = (y) => { const d = Math.max(0, y - S - 0.1); return 0.075 + 0.36 * (d / (T - S)) ** 1.25 * Math.min(1, (T - S) / 1.3) + (d > 0 ? Math.min(0.05, d * 0.3) : 0); };
  m.part('cloth', () => { for (const s of [-1, 1]) { mesh(m, Array.from({ length: 41 }, (_, i) => { const y = T - (i / 40) * 2 * T; return [0, 0.3, 0.6, 0.85, 1].map(u => [s * (open(y) - 0.02 + 0.62 * u), y, 0.02 * Math.sin(y * 2 + u * 2)]); }), { mat: cloth, ring: false, tag: 'cloth' }); m.hose({ pts: Array.from({ length: 30 }, (_, i) => { const y = T - 0.03 - (i / 29) * (2 * T - 0.06); return [s * (open(y) + 0.5), y, 0.035]; }), r: 0.012, mat: paint('#8fb6e4', 0.1), over: 'cloth', noShadow: true, tag: 'stitch' }); } });
  m.part('teeth', () => { const n = 34; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const y = T - 0.1 - ((i + (s > 0 ? 0.5 : 0)) / n) * (2 * T - 0.25), o = open(y); m.box({ x: [s * (o - 0.02) - 0.085, s * (o - 0.02) + 0.085], y: [y - 0.026, y + 0.026], z: [0.02, 0.1], bevel: 0.01, mat: brass, over: ['cloth', 'stitch'], tag: 'tooth', noShadow: true }); } m.box({ x: [-0.16, 0.16], y: [-T + 0.02, -T + 0.14], z: [0.02, 0.12], bevel: 0.02, mat: brass, over: ['cloth', 'tooth'] }); });
  // It stands a little off the teeth, so it is painted after every tooth at every moment.
  m.part('slider', () => m.move(at(0, 0, 0.3), () => { const o = { over: ['cloth', 'tooth', 'stitch'] }; m.ext({ pts: [[-0.13, S - 0.26], [0.13, S - 0.26], [0.23, S + 0.1], [0.17, S + 0.2], [0, S + 0.12], [-0.17, S + 0.2], [-0.23, S + 0.1]], from: 0.03, to: 0.17, bevel: 0.03, mat: brass, ...o, tag: 'slider' }); m.box({ x: [-0.045, 0.045], y: [S - 0.14, S + 0.06], z: [0.17, 0.25], bevel: 0.02, mat: brass, over: [...o.over, 'slider'], tag: 'loop' }); m.ext({ pts: round([[-0.1, S - 0.78], [0.1, S - 0.78], [0.07, S - 0.02], [-0.07, S - 0.02]], 0.05), from: 0.2, to: 0.26, bevel: 0.018, mat: pull, over: [...o.over, 'slider', 'loop'] }); }));
  return m;
}
export const motion = { seconds: 4, frames: 24, build };
