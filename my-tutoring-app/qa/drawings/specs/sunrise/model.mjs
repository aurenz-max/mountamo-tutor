/** The sun coming up behind green hills. No true size; it is seen in the sky. */
import { Model, at } from '../../kit/solids.mjs';
import { linear, mesh, mix, oval } from '../../kit/shapes.mjs';

export const view = { from: [0, 1.1, 9], to: [0, 0.35, 0], fov: 25, size: 1000 }, ground = false;
const BASE = -0.62, gold = linear('#f58a00'), hot = linear('#ffd24a');

export function build() {
  const m = new Model();
  m.move(at(0, -0.32, -1.5), () => {
    m.part('rays', () => { for (let i = 0; i < 9; i++) {
      const long = i % 2 ? 0.42 : 0.72;
      m.move(at(0, 0, 0, 10 + i * 20), () => mesh(m, Array.from({ length: 9 }, (_, k) => { const u = k / 8, w = 0.2 * (1 - u) ** 0.8 + 0.004; return Array.from({ length: 12 }, (_, j) => { const a = (j / 12) * 2 * Math.PI; return [1.12 + long * u, w * Math.cos(a), w * 0.5 * Math.sin(a)]; }); }), { mat: { color: '#f08c00', gloss: 0.4, glow: 0.45 }, tag: 'ray' }));
    } });
    m.part('sun', () => mesh(m, Array.from({ length: 41 }, (_, i) => { const v = 1.4 + (i / 40) * (Math.PI - 1.4), r = Math.max(1e-4, Math.sin(v)); return Array.from({ length: 64 }, (_, j) => { const a = (j / 64) * 2 * Math.PI; return [r * Math.cos(a), -Math.cos(v), r * Math.sin(a)]; }); }), { mat: { color: '#f7a600', gloss: 0.35, glow: 0.55, skin: (p) => mix(gold, hot, (p[1] + 0.3) * 0.75) }, over: 'ray', tag: 'sun' }));
  });
  // Hills are the tops of wide mounds, cut level along the bottom.
  const hill = (x, z, wide, high, color, more) => oval(m, [x, BASE, z], [wide, high, 0.4], { color, gloss: 0.15 }, { shape: (p) => [p[0], Math.max(p[1], BASE), p[2]], n: 80, rows: 60, noShadow: true, ...more });
  m.part('hills', () => {
    hill(1.15, -0.15, 1.5, 0.8, '#3f8f2e', { over: ['sun', 'ray'], tag: 'far hill' });
    hill(-0.65, 0.65, 1.7, 0.62, '#5aa83a', { over: ['sun', 'ray', 'far hill'] });
  });
  return m;
}
