/** A light bulb, lit. Centimetres divided by three. */
import { paint } from '../../kit/materials.mjs';
import { smooth, turned, linear, mix } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(1.6, { up: 1, side: 1.5 }), ground = false;

export function build() {
  const m = new Laid(), hot = linear('#fff6cf'), warm = linear('#f0ab2c'), steel = { color: '#9aa4b2', metal: 1, gloss: 0.7 };
  m.part('screw', () => { turned(m, [[0.001, 0], [0.16, 0.02], [0.2, 0.1]], { n: 32, mat: paint('#262c38', 0.5) }); turned(m, Array.from({ length: 60 }, (_, i) => { const y = 0.1 + (i / 59) * 0.72; return [0.38 + (y < 0.18 ? (y - 0.18) * 2 : 0) + 0.035 * Math.sin(y * 42), y]; }), { n: 48, mat: steel }); });
  m.part('glass', () => turned(m, smooth([[0.38, 0.8], [0.42, 1.0], [0.62, 1.4], [0.98, 1.95], [1.08, 2.45], [0.9, 2.98], [0.5, 3.3], [0.001, 3.4]], 44), { n: 72, mat: { color: '#f6c95a', glow: 0.75, gloss: 0.6, skin: ([x, y]) => mix(hot, warm, Math.hypot(x, (y - 2.35) * 0.8) * 1.05 - 0.15) } }));
  const wire = { color: '#8a5a10', gloss: 0.3 }, line = { color: '#e06a08', glow: 0.8, gloss: 0 };
  m.part('wire', () => { for (const s of [-1, 1]) m.hose({ pts: smooth([[s * 0.13, 1.35, 0.72], [s * 0.16, 1.8, 0.95], [s * 0.36, 2.3, 1.05]], 12), r: 0.024, mat: wire, noShadow: true }); m.hose({ pts: Array.from({ length: 41 }, (_, i) => [-0.36 + (i / 40) * 0.72, 2.32 + 0.11 * Math.sin((i / 40) * Math.PI * 9), 1.06]), r: 0.036, mat: line, noShadow: true }); });
  return m;
}
