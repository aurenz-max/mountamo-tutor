/** A city in fog: each row of buildings is paler than the one before it, and the street is hidden. */
import { rect, round } from '../../kit/solids.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(1.6, { up: 0.35, side: 0.5 }), ground = false;

export function build() {
  const m = new Laid(), W = 2.1, H = 3.3, air = (color) => ({ color, gloss: 0, glow: 0.25 });
  const sheet = (y, amp, s, z, color) => m.flat([...round([[-W + 0.03, 0.03], [W - 0.03, 0.03]], 0), ...Array.from({ length: 121 }, (_, i) => { const x = W - 0.03 - (i / 120) * (2 * W - 0.06); return [x, y + amp * Math.sin(x * 1.6 + s) + amp * 1.5 * Math.abs(Math.sin(x * 2.6 + s * 2)) ** 0.7]; })], z, air(color));
  m.part('air', () => m.ext({ pts: rect(-W, 0, W, H), from: -0.3, to: -0.12, bevel: 0.03, mat: air('#c3ced8') }));
  const tower = (x, w, h, z, color, glass, mast) => { m.flat([[x - w, 0.3], [x + w, 0.3], [x + w, h], ...(mast ? [[x + 0.03, h], [x + 0.03, h + 0.35], [x - 0.03, h + 0.35], [x - 0.03, h]] : [[x + w, h + 0.1], [x, h + 0.1], [x, h]]), [x - w, h]], z, air(color)); const n = Math.round(w / 0.1); m.marks(Array.from({ length: n * 9 }, (_, i) => { const a = x - w + ((i % n) + 0.25) * (2 * w / n), y = h - 0.24 - Math.floor(i / n) * 0.24; return rect(a, y, a + w / n, y + 0.12); }).filter(q => q[0][1] > 0.4), z, air(glass)); };
  m.part('far buildings', () => { for (const [x, w, h] of [[-1.7, 0.26, 2.1], [-1.0, 0.24, 2.6], [-0.1, 0.28, 2.35], [0.75, 0.22, 2.75], [1.6, 0.28, 2.2]]) tower(x, w, h, -0.118, '#a9b7c3', '#b9c5cf', w < 0.23); });
  m.part('fog', () => sheet(1.45, 0.1, 0.5, -0.115, '#b7c3ce'));
  m.part('buildings', () => { for (const [x, w, h] of [[-1.42, 0.3, 1.95], [0.32, 0.3, 2.25], [1.28, 0.3, 1.9]]) tower(x, w, h, -0.11, '#7e93a3', '#9fb0bc'); });
  m.part('fog', () => sheet(1.05, 0.11, 2.2, -0.107, '#c4ced7'));
  m.part('near buildings', () => { tower(-0.6, 0.36, 2.05, -0.1, '#4a6076', '#e0c98a', true); tower(0.92, 0.32, 1.55, -0.1, '#4a6076', '#e0c98a'); });
  m.part('fog', () => { sheet(0.75, 0.13, 4.1, -0.097, '#d0d9e0'); sheet(0.32, 0.12, 1.2, -0.09, '#dfe6eb'); });
  m.part('mist', () => { const curl = (x, y, l, c = '#f4f7f9') => m.hose({ pts: Array.from({ length: 25 }, (_, i) => { const t = i / 24; return [x + l * t, y + 0.07 * Math.sin(t * 9), 0]; }), r: 0.035, mat: air(c), noShadow: true }); curl(-1.75, 0.98, 1.25); curl(0.2, 1.12, 1.5); curl(-1.0, 0.62, 1.7); curl(0.55, 0.3, 1.15); curl(-1.7, 0.27, 0.9); });
  return m;
}
