/** A calendar page on a ring binding, the days in rows of seven, one circled. Decimetres. */
import { at, circle, rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { facing, Laid, written, arc } from '../../kit/laid.mjs';

export const view = facing(0, { up: 1.5, side: 2, far: 10 }), ground = false;
const white = paint('#eceff3', 0.3), red = paint('#c22230', 0.35), ink = paint('#1f2937', 0.2), grid = paint('#b7c0cc', 0.1), steel = { color: '#c3c9d2', metal: 1, gloss: 0.8 };

export function build() {
  const m = new Laid(), X = 1.6, top = 0.78, w = (2 * X - 0.24) / 7, h = 0.44;
  m.part('pages', () => { m.ext({ pts: round(rect(-X + 0.07, -1.72, X + 0.07, 1.5), 0.06), from: -0.12, to: -0.06, bevel: 0.01, mat: paint('#c9d0d9', 0.2) }); m.ext({ pts: round(rect(-X, -1.65, X, 1.5), 0.06), from: -0.06, to: 0, bevel: 0.015, mat: white }); });
  m.part('header', () => { m.marks([[[-X + 0.02, 0.98], [X - 0.02, 0.98], [X - 0.02, 1.48], [-X + 0.02, 1.48]]], 0, red); });
  m.part('days', () => { const x0 = -X + 0.12;
    m.lines([...Array.from({ length: 6 }, (_, r) => [[x0, top - r * h], [-x0, top - r * h]]), ...Array.from({ length: 8 }, (_, c) => [[x0 + c * w, top], [x0 + c * w, top - 5 * h]])], 0, 0.014, grid);
    for (let d = 1; d <= 31; d++) { const i = d + 1, c = i % 7, r = Math.floor(i / 7), cx = x0 + (c + 0.5) * w, cy = top - (r + 0.5) * h; if (r > 4) continue; m.lines(written(String(d), cx, cy, 0.19, { gap: 0.26 }), 0, 0.034, c ? ink : red); }
    const [cx, cy] = [x0 + 4.5 * w, top - 2.5 * h]; m.lines([arc(cx, cy, 0.24, 70, 445, 36, 0.21)], 0, 0.045, red); });
  m.part('rings', () => { for (let i = 0; i < 9; i++) { const x = -1.32 + i * 0.33; m.marks([circle(0.05, 16, x, 1.38)], 0, paint('#5e0f17'), m.solids.find(s => s.part === 'pages' && s.mat === white)); m.hose({ pts: Array.from({ length: 11 }, (_, k) => { const a = -0.6 + (k / 10) * 3.9; return [x, 1.5 + 0.13 * Math.sin(a), 0.03 + 0.1 * Math.cos(a)]; }), r: 0.026, mat: steel }); } });
  return m;
}
