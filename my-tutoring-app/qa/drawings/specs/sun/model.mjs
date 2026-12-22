/** The sun: a glowing ball with streaming rays. Its rays turn slowly. No true size; it is seen in the sky. */
import { Model, at } from '../../kit/solids.mjs';
import { linear, mesh, mix } from '../../kit/shapes.mjs';

export const view = { from: [0, 0, 9], to: [0, 0, 0], fov: 26, size: 1000 }, ground = false;
const gold = linear('#f7a600'), hot = linear('#ffd84a');

export function build(t = 0) {
  const m = new Model(), N = 12;
  m.part('rays', () => m.move(at(0, 0, 0, (-360 / N) * 2 * t), () => {
    for (let i = 0; i < N; i++) {
      const long = i % 2 ? 0.42 : 0.72;
      // A ray is a tapering spike with a ridge down its middle, so one side is in the light.
      m.move(at(0, 0, 0, (i * 360) / N), () => mesh(m, Array.from({ length: 9 }, (_, k) => { const u = k / 8, w = 0.24 * (1 - u) ** 0.8 + 0.004; return Array.from({ length: 12 }, (_, j) => { const a = (j / 12) * 2 * Math.PI; return [0.97 + long * u, w * Math.cos(a), w * 0.55 * Math.sin(a)]; }); }), { mat: { color: '#f08c00', gloss: 0.4, glow: 0.45 }, tag: 'ray' }));
    }
  }));
  m.part('sun', () => mesh(m, Array.from({ length: 41 }, (_, i) => { const v = (i / 40) * Math.PI, r = Math.sin(v); return Array.from({ length: 64 }, (_, j) => { const a = (j / 64) * 2 * Math.PI; return [Math.max(1e-4, r) * Math.cos(a), -Math.cos(v), Math.max(1e-4, r) * Math.sin(a)]; }); }), { mat: { color: '#f7a600', gloss: 0.35, glow: 0.55, skin: (p) => mix(gold, hot, p[2] ** 2 * 0.75) }, over: 'ray' }));
  return m;
}
export const motion = { seconds: 8, frames: 24, build, turn: 16 };
