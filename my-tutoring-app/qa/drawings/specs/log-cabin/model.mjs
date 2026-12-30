/** A log cabin in deep snow: round logs crossed at the corners, a white roof, a stone chimney with smoke. Metres. */
import { at, rect } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { oval } from '../../kit/shapes.mjs';
import { Laid, ellipse } from '../../kit/laid.mjs';

export const view = { from: [-6.6, 5.0, 13.5], to: [0, 1.9, 0], fov: 25, size: 1000 };
const log = paint('#9a5f2e', 0.12), end = paint('#d2a062', 0.08), dark = paint('#4d2c13', 0.05), snow = paint('#e9f0f8', 0.15), stone = paint('#7d838d', 0.08), lit = { color: '#ffcf6a', glow: 0.9, gloss: 0 }, trim = paint('#5b3719', 0.15), smoke = { color: '#b7c0cc', gloss: 0.02 };

export function build() {
  const m = new Laid(), W = 1.85, D = 1.3, H = 1.85, P = 3.05, L = Math.hypot(W, P - H), deg = (Math.atan2(P - H, W) * 180) / Math.PI, R = 0.13;
  m.part('snow', () => m.ext({ pts: ellipse(0, 0, 3.05, 2.35, 72), axis: 'y', from: -0.16, to: 0, bevel: 0.07, mat: snow, crease: 60 }));
  m.part('chimney', () => { m.box({ x: [0.75, 1.35], y: [2.1, 3.7], z: [-0.75, -0.15], bevel: 0.03, mat: stone, tag: 'stack' }); for (let r = 0; r < 6; r++) { const y = 2.4 + r * 0.24; m.lines([[[0.75, y], [1.35, y]], [[0.95 + (r % 2) * 0.2, y], [0.95 + (r % 2) * 0.2, y + 0.24]]], -0.15, 0.03, paint('#4b515b')); } m.box({ x: [0.7, 1.4], y: [3.7, 3.84], z: [-0.8, -0.1], bevel: 0.05, mat: snow }); });
  m.part('smoke', () => { for (const [x, y, r] of [[1.1, 4.02, 0.16], [1.26, 4.3, 0.23], [1.52, 4.62, 0.3]]) oval(m, [x, y, -0.45], [r * 1.15, r * 0.9, r], smoke, { n: 28, rows: 14, noShadow: true }); });
  m.part('walls', () => { m.ext({ pts: [[-W + 0.14, 0], [W - 0.14, 0], [W - 0.14, H], [0, P - 0.1], [-W + 0.14, H]], from: -D, to: D - 0.13, mat: dark });
    for (let i = 0; i < 7; i++) { const y = 0.26 + i * 0.255; m.rod([-W, y - 0.127 + 0.0, -D - 0.22], [-W, y - 0.127, D + 0.24], R, log, { bevel: 0.015 }); m.paint({ p: Array.from({ length: 18 }, (_, k) => { const a = (k / 18) * 2 * Math.PI; return [-W + 0.1 * Math.cos(a), y - 0.127 + 0.1 * Math.sin(a), D + 0.24]; }), n: [0, 0, 1], mat: end }); }
    for (let i = 0; i < 7; i++) { const y = 0.13 + i * 0.255; const x = i === 3 || i === 4 ? [W + 0.24, 1.12, 0, -1.12, -W - 0.24] : [W + 0.24, -W - 0.24]; for (let k = 0; k < x.length - 1; k++) m.rod([x[k], y, D + 0.02], [x[k + 1], y, D + 0.02], R, log); // joined behind the windows and the door
      m.paint({ p: Array.from({ length: 18 }, (_, k) => { const a = (k / 18) * 2 * Math.PI; return [-W - 0.24, y + 0.1 * Math.cos(a), D + 0.02 + 0.1 * Math.sin(a)]; }), n: [-1, 0, 0], mat: end }); }
    for (let y = H + 0.07; y < P - 0.2; y += 0.255) { const x = (W * (P - y)) / (P - H) - 0.05; m.rod([x, y, D + 0.02], [-x, y, D + 0.02], R, log); } });
  const F = D + 0.15;
  m.part('door', () => { m.box({ x: [-0.42, 0.42], y: [0, 1.5], z: [F, F + 0.06], bevel: 0.02, mat: trim }); m.ext({ pts: rect(-0.34, 0.02, 0.34, 1.42), from: F + 0.06, to: F + 0.09, bevel: 0.01, mat: paint('#a3231c', 0.25) }); m.lines([[[-0.11, 0.05], [-0.11, 1.4]], [[0.11, 0.05], [0.11, 1.4]]], F + 0.09, 0.02, paint('#5e100c')); m.ball({ at: [0.24, 0.7, F + 0.12], r: 0.035, mat: paint('#e3aa2f', 0.7) }); });
  m.part('windows', () => { for (const s of [-1, 1]) { const x = s * 1.12; m.box({ x: [x - 0.36, x + 0.36], y: [0.7, 1.36], z: [F, F + 0.06], bevel: 0.02, mat: trim }); m.marks([rect(x - 0.28, 0.78, x + 0.28, 1.28)], F + 0.06, lit); m.lines([[[x, 0.78], [x, 1.28]], [[x - 0.28, 1.03], [x + 0.28, 1.03]]], F + 0.06, 0.045, trim); m.box({ x: [x - 0.4, x + 0.4], y: [0.6, 0.7], z: [F, F + 0.14], bevel: 0.035, mat: snow }); } });
  m.part('roof', () => { for (const s of [1, -1]) m.move(at(0, P + 0.06, 0, s > 0 ? -deg : deg), () => { const E = L + 0.42; m.box({ x: s > 0 ? [0, E] : [-E, 0], y: [0, 0.09], z: [-D - 0.32, D + 0.45], bevel: 0.02, mat: trim, ...(s > 0 ? { over: [] } : {}) }); m.box({ x: s > 0 ? [0, E + 0.05] : [-E - 0.05, 0], y: [0.09, 0.33], z: [-D - 0.35, D + 0.48], bevel: 0.1, mat: snow }); }); });
  return m;
}
