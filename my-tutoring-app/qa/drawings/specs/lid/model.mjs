/** A glass pot lid with a steel edge. Decimetres divided by 1.5. */
import { Model, at, circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mesh, mix, smooth, tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.2, 4.4, 7.4], to: [0, 0.3, 0], fov: 23, size: 850 };
const steel = paint('#a5b0bd', 0.9), black = paint('#20252d', 0.6), white = { color: '#ffffff', glow: 0.9, gloss: 0 };

export function build() {
  const m = new Model(), line = smooth([[1.34, 0.1], [1.2, 0.2], [0.9, 0.36], [0.5, 0.48], [0.001, 0.52]], 26), high = (r) => line.reduce((b, q) => (Math.abs(q[0] - r) < Math.abs(b[0] - r) ? q : b))[1];
  // The glass is painted, so it looks clear on a dark or a light page.
  m.part('glass', () => turned(m, line, { n: 84, mat: { color: '#8cc3dc', gloss: 0.9, skin: ([x, y, z]) => mix(linear('#4f8fb2'), linear('#b4dcec'), 0.42 + 0.22 * x - 0.22 * z) }, tag: 'glass' }));
  m.part('edge', () => tube(m, circle(1.36, 84).map(([x, z]) => [x, 0.09, z]), 0.085, steel, { n: 14, loop: true, up: [0, 1, 0], over: 'glass', tag: 'edge' }));
  const on = (a, r) => [r * Math.cos(a), high(r) + 0.006, r * Math.sin(a)], o = { over: ['glass', 'edge'], noShadow: true, tag: 'shine' };
  const shine = (a0, a1, r0, r1) => mesh(m, Array.from({ length: 7 }, (_, i) => Array.from({ length: 17 }, (_, j) => { const v = j / 16, w = Math.sin(Math.PI * (0.06 + 0.88 * v)) ** 0.5; return on(a0 + (a1 - a0) * v, (r0 + r1) / 2 + (i / 6 - 0.5) * (r1 - r0) * w); })), { mat: white, ring: false, both: true, ...o });
  m.part('shine', () => { shine(3.3, 4.3, 0.98, 1.14); shine(4.42, 4.62, 0.99, 1.13); shine(0.5, 1.05, 1.06, 1.14); });
  // A small steel ring lets the steam out.
  m.part('vent', () => m.move(at(0.72, high(0.8) + 0.02, 0.35), () => { tube(m, circle(0.075, 24).map(([x, z]) => [x, -0.25 * x, z]), 0.026, steel, { n: 10, loop: true, up: [0, 1, 0], over: ['glass', 'shine'], tag: 'vent' }); }));
  m.part('knob', () => { const u = ['glass', 'edge', 'shine', 'vent']; turned(m, [[0.3, 0.5], [0.3, 0.54], [0.12, 0.56], [0.1, 0.68]], { n: 40, mat: steel, over: u, tag: 'stem' }); turned(m, smooth([[0.12, 0.66], [0.3, 0.72], [0.34, 0.82], [0.28, 0.92], [0.12, 0.96], [0.001, 0.96]], 22), { n: 48, mat: black, over: [...u, 'stem'] }); });
  return m;
}
