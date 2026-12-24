/** A taco. */
import { at, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, oval, linear, mix } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';
import { blade } from '../../kit/everyday.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0.9, { up: 1.3, side: 1 });

export function build() {
  const m = new Laid(), rnd = dice(14), corn = { color: '#e0a83a', gloss: 0.2, skin: ([x, y, z]) => mix(linear('#e8b44a'), linear('#b9741c'), 0.25 + 0.25 * Math.sin(x * 9 + y * 4) * Math.sin(y * 11 - x * 3)) };
  const shell = (s) => mesh(m, Array.from({ length: 40 }, (_, i) => { const a = (i / 39) * Math.PI; return Array.from({ length: 16 }, (_, j) => { const q = j / 15, x = 1.85 * Math.cos(a) * q, y = 1.6 * Math.sin(a) * q; return [x, 0.05 + y + 0.02 * Math.sin(a * 9) * q, s * (0.12 + 0.42 * (y / 1.6) ** 0.7)]; }); }), { mat: corn, ring: false });
  m.part('shell', () => shell(-1));
  const edge = (a, k = 1) => [1.85 * Math.cos(a) * k, 1.6 * Math.sin(a) * k + 0.05];
  m.part('meat', () => { for (let i = 0; i < 46; i++) { const a = 0.12 * Math.PI + rnd() * 0.76 * Math.PI, [x, y] = edge(a, 0.86 + 0.1 * rnd()); oval(m, [x, y, -0.2 + 0.4 * rnd()], [0.14, 0.12, 0.13], paint(i % 2 ? '#7a3f1e' : '#8f4e26', 0.3), { n: 12, rows: 8 }); } });
  m.part('lettuce', () => { for (let i = 0; i < 24; i++) { const a = (0.07 + 0.86 * (i / 23)) * Math.PI, [x, y] = edge(a, 0.98); blade(m, [x, y - 0.08, -0.12 + 0.26 * rnd()], rnd() * 360, { out: t => 0.34 * t, rise: t => 0.28 * Math.sin(t * 2), wide: t => 0.13 + 0.07 * t, cup: 0.2, ruffle: 0.07, mat: paint(i % 2 ? '#55a832' : '#75c046', 0.3), n: 6 }); } });
  m.part('tomato', () => { for (let i = 0; i < 8; i++) { const [x, y] = edge((0.13 + 0.74 * (i / 7)) * Math.PI, 1.05); m.move(at(x, y, 0.16, i * 37).multiply(turnY(i * 50)), () => m.box({ x: [-0.12, 0.12], y: [-0.12, 0.12], z: [-0.12, 0.12], bevel: 0.03, mat: paint('#d3281e', 0.6) })); } });
  m.part('cheese', () => { for (let i = 0; i < 26; i++) { const [x, y] = edge((0.1 + 0.8 * rnd()) * Math.PI, 1.0 + 0.09 * rnd()), d = rnd() * 6.3; m.hose({ pts: [[x - 0.16 * Math.cos(d), y + 0.06, 0.12], [x, y + 0.1, 0.24], [x + 0.16 * Math.cos(d), y + 0.02 * Math.sin(d), 0.3]], r: 0.032, mat: paint('#f2b82a', 0.3), noShadow: true }); } });
  m.part('shell', () => shell(1));
  return m;
}
