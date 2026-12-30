/** Pajamas: a buttoned striped shirt above its striped pants. Decimetres divided by two. */
import { at, circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mesh, mix, smooth, tube } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(-0.1, { up: 1, side: 0.9, far: 10.8 }), ground = false;
const blue = linear('#5f97d6'), pale = linear('#d3e2f2'), stripe = { color: '#8ab4e0', gloss: 0.05, skin: ([x]) => (Math.sin(x * 21) > 0 ? blue : pale) }, navy = paint('#1c3f7c', 0.08), inside = paint('#27466f', 0.03), button = paint('#f2f0e6', 0.4);

export function build() {
  const m = new Laid();
  const sheet = (g, mat = stripe, I = 24, J = 61) => mesh(m, Array.from({ length: I + 1 }, (_, i) => Array.from({ length: J }, (_, j) => g(j / (J - 1), i / I))), { mat, ring: false });
  // Pants first: they lie below and partly behind the shirt.
  m.part('pants', () => { for (const s of [-1, 1]) { sheet((u, v) => { const y = -0.25 - 1.75 * v, a = s * 0.02 + s * 0.0 * v + (v > 0.28 ? s * 0.1 * (v - 0.28) : 0), b = s * (0.68 + 0.2 * v), x = a + (b - a) * u; return [x, y, 0.18 * Math.sin(Math.PI * (0.05 + 0.9 * u)) + 0.015 * Math.sin(y * 6)]; }, stripe, 12, 41); tube(m, Array.from({ length: 13 }, (_, i) => { const u = i / 12, a = s * 0.09, b = s * 0.88; return [a + (b - a) * u, -2.0, 0.19 * Math.sin(Math.PI * (0.05 + 0.9 * u))]; }), 0.05, navy, { n: 10 }); } });
  m.part('neck', () => m.ext({ pts: circle(0.34, 26, 0, 1.78).map(([x, y]) => [x, y < 1.78 ? y : 1.78 + (y - 1.78) * 0.3]), from: -0.1, to: -0.05, mat: inside }));
  m.part('sleeves', () => { for (const s of [-1, 1]) { sheet((u, v) => { const x = 0.6 + 0.72 * u, y = 1.7 - 1.18 * u - v * (0.62 - 0.1 * u); return [s * (x - v * 0.3 * u - 0.12 * v), y + 0.3 * u * v * 0.4, 0.16 * Math.sin(Math.PI * (0.05 + 0.9 * v))]; }, stripe, 10, 31); tube(m, Array.from({ length: 11 }, (_, i) => { const v = i / 10; return [s * (1.32 - v * 0.42), 0.52 - v * 0.52 + 0.12 * v, 0.17 * Math.sin(Math.PI * (0.05 + 0.9 * v))]; }), 0.05, navy, { n: 10 }); } });
  const z = (x) => 0.1 + 0.2 * Math.sqrt(Math.max(0, 1 - (x / 0.9) ** 4)), top = (x) => 1.8 - 0.22 * Math.max(0, Math.abs(x) - 0.3) - (Math.abs(x) < 0.32 ? 0.7 * (1 - Math.abs(x) / 0.32) : 0);
  m.part('shirt', () => { sheet((u, v) => { const y = 1.8 - 2.1 * v, w = 0.76 + 0.05 * v, x = (u * 2 - 1) * w; return [x, Math.min(y, top(x)), z(x) + 0.012 * Math.sin(y * 5 + x * 6)]; }, stripe, 20, 61); });
  m.part('trim', () => { tube(m, [[0, 1.08, 0.33], [0, 0.4, 0.33], [0, -0.28, 0.33]], 0.022, navy, { n: 8 }); tube(m, Array.from({ length: 21 }, (_, i) => { const x = (i / 10 - 1) * 0.8; return [x, -0.29, z(x)]; }), 0.035, navy, { n: 8 }); for (const s of [-1, 1]) m.ext({ pts: [[s * 0.02, 1.08], [s * 0.34, 1.82], [s * 0.52, 1.72], [s * 0.46, 1.42], [s * 0.34, 1.44]], from: 0.3, to: 0.35, bevel: 0.015, mat: navy }); for (let i = 0; i < 4; i++) m.ext({ pts: circle(0.055, 22, 0.08, 0.86 - i * 0.32), from: 0.33, to: 0.37, bevel: 0.012, mat: button }); });
  m.part('pocket', () => { m.ext({ pts: [[0.28, 0.98], [0.62, 0.96], [0.62, 0.62], [0.45, 0.54], [0.28, 0.62]], from: 0.29, to: 0.32, bevel: 0.01, mat: paint('#1c3f7c', 0.08) }); const moon = [...Array.from({ length: 15 }, (_, i) => { const a = (60 + i * (240 / 14)) * Math.PI / 180; return [0.45 + 0.1 * Math.cos(a), 0.77 + 0.1 * Math.sin(a)]; }), ...Array.from({ length: 13 }, (_, i) => { const a = (285 - i * (210 / 12)) * Math.PI / 180; return [0.49 + 0.085 * Math.cos(a), 0.77 + 0.085 * Math.sin(a)]; })]; m.marks([moon], 0.32, paint('#f5d25a', 0.1)); });
  return m;
}
