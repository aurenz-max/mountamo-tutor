/** A screen on a stand, with a keyboard. */
import { circle, rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { cushion } from '../../kit/shapes.mjs';
import { Laid, arc } from '../../kit/laid.mjs';

export const view = { from: [-2.4, 3, 9.5], to: [0, 1.4, 0.3], fov: 24, size: 950 };

export function build() {
  const m = new Laid(), steel = paint('#c3cad4', 0.6), black = paint('#1d2431', 0.6);
  m.part('stand', () => { m.box({ x: [-0.65, 0.65], y: [0, 0.07], z: [-0.45, 0.4], r: 0.02, bevel: 0.02, mat: steel }); m.ext({ pts: [[-0.32, 0.07], [0.32, 0.07], [0.24, 1.0], [-0.24, 1.0]], from: -0.25, to: -0.15, bevel: 0.02, mat: steel }); });
  m.part('screen', () => { m.box({ x: [-1.85, 1.85], y: [0.75, 3.0], z: [-0.16, 0], r: 0.1, bevel: 0.04, mat: black }); m.flat(round(rect(-1.72, 1.0, 1.72, 2.88), 0.04), 0.004, { color: '#1c68b8', glow: 0.35, gloss: 0.3 }); m.marks([[[-1.72, 1.0], [-1.72, 1.5], ...arc(-0.6, 1.0, 1.0, 140, 40, 12, 0.85), ...arc(1.0, 0.9, 1.0, 130, 45, 10, 0.9), [1.72, 1.0]]], 0.004, { color: '#2f9a68', glow: 0.3, gloss: 0 }); m.marks([circle(0.24, 30, 1.0, 2.4)], 0.004, { color: '#ffd55a', glow: 0.8, gloss: 0 }); for (let i = 0; i < 3; i++) m.marks([round(rect(-1.55, 2.5 - i * 0.36, -1.3, 2.75 - i * 0.36), 0.05)], 0.004, { color: ['#f0a030', '#e8e8f0', '#e05a7a'][i], glow: 0.4, gloss: 0 }); m.marks([circle(0.04, 16, 0, 0.87)], 0, paint('#aeb8c6')); });
  m.part('keyboard', () => { m.box({ x: [-1.5, 1.05], y: [0, 0.1], z: [0.95, 1.85], bevel: 0.03, mat: steel }); for (let r = 0; r < 4; r++) for (let c = 0; c < 12; c++) { if (r === 3 && c > 3 && c < 9) { if (c === 4) m.box({ x: [-1.42 + 4 * 0.2, -1.42 + 9 * 0.2 - 0.04], y: [0.1, 0.14], z: [1.03 + r * 0.2, 1.19 + r * 0.2], bevel: 0.01, mat: paint('#eef1f5', 0.3), noShadow: true }); continue; } m.box({ x: [-1.42 + c * 0.2, -1.26 + c * 0.2], y: [0.1, 0.14], z: [1.03 + r * 0.2, 1.19 + r * 0.2], bevel: 0.01, mat: paint('#eef1f5', 0.3), noShadow: true }); } });
  m.part('mouse', () => cushion(m, { x: [1.3, 1.62], y: [0, 0.2], z: [1.1, 1.65], sq: 2.6, edge: 2.4, mat: paint('#e6eaef', 0.5), n: 28, rows: 12 }));
  return m;
}

// ── Views ────────────────────────────────────────────────────────────────────
/** This kind keeps the whole computer behind its screen. Laid far to near. */
function inside(m) {
  const box = (part, x, y, z, more = {}) => m.part(part, () => m.box({ x, y, z, bevel: 0.015, mat: STEEL, ...more })), run = (part, ps, r = 0.028) => m.part(part, () => { for (const p of ps) m.hose({ pts: p, r, mat: STEEL }); });
  run('wires', [[[-0.18, 1.72, -0.06], [-0.6, 1.72, -0.06], [-0.95, 1.5, -0.06], [-1.3, 1.5, -0.06]], [[0.42, 1.95, -0.06], [0.95, 1.95, -0.06]], [[0.12, 2.24, -0.06], [0.12, 2.55, -0.06], [-0.2, 2.55, -0.06]], [[0.12, 1.62, -0.06], [0.12, 0.9, -0.06], [0.1, 0.3, 0.1], [-0.1, 0.05, 0.55], [-0.2, 0.05, 0.95]]]);
  box('chip', [-0.18, 0.42], [1.65, 2.24], [-0.12, -0.05]); box('chip', [-0.04, 0.28], [1.79, 2.1], [-0.05, -0.02]);
  for (let i = 0; i < 8; i++) for (const [a, b] of [[2.24, 2.3], [1.59, 1.65]]) box('chip', [-0.14 + i * 0.068, -0.11 + i * 0.068], [a, b], [-0.1, -0.07], { bevel: 0 });
  for (let i = 0; i < 3; i++) box('memory', [-1.05 + i * 0.32, -0.83 + i * 0.32], [2.4, 2.76], [-0.12, -0.05]);
  box('store', [-1.55, -0.95], [1.3, 1.95], [-0.12, -0.04]); m.part('store', () => m.ext({ pts: circle(0.2, 36, -1.25, 1.65), from: -0.04, to: -0.02, bevel: 0.008, mat: STEEL }));
  m.part('fan', () => { m.ext({ pts: circle(0.42, 48, 1.36, 1.95), holes: [circle(0.36, 44, 1.36, 1.95)], from: -0.12, to: -0.03, bevel: 0.012, mat: STEEL, convex: false }); for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * Math.PI, q = (r, d) => [1.36 + r * Math.cos(a + d), 1.95 + r * Math.sin(a + d)]; m.ext({ pts: [q(0.09, -0.4), q(0.33, 0.05), q(0.34, 0.55), q(0.1, 0.4)], from: -0.09, to: -0.06, bevel: 0.006, mat: STEEL }); } m.ext({ pts: circle(0.11, 28, 1.36, 1.95), from: -0.08, to: -0.03, bevel: 0.01, mat: STEEL }); });
}
const STEEL = { color: '#c3cad4', metal: 1, gloss: 0.6 };
export const views = {
  topics: ['desktop computer', 'computer keyboard', 'computer mouse'],
  whole: { says: 'This computer has a big screen, a keyboard and a mouse.' },
  parts: {
    says: 'Type with the keyboard and point with the mouse. The screen shows you what happens.',
    shows: [
      { name: 'Screen', hue: 'blue', of: ['screen'], at: [0.3, 2.2, 0.01], tells: 'It shows you words and pictures.' },
      { name: 'Stand', hue: 'purple', of: ['stand'], at: [0.45, 0.07, 0.2], put: [88, 60], tells: 'It holds the screen up.' },
      { name: 'Keyboard', hue: 'amber', of: ['keyboard'], at: [-0.8, 0.14, 1.5], tells: 'It is for typing letters.' },
      { name: 'Mouse', hue: 'pink', of: ['mouse'], at: [1.46, 0.19, 1.35], tells: 'It moves the arrow on the screen.' },
    ],
  },
  inside: {
    says: 'A chip does all the thinking. Wires carry messages to and from it.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Memory', hue: 'purple', of: ['memory'], at: [-0.94, 2.6, -0.05], tells: 'It holds what you are using now.' },
      { name: 'Chip', hue: 'amber', of: ['chip'], at: [0.12, 1.95, -0.02], tells: 'It does all the thinking.' },
      { name: 'Fan', hue: 'cyan', of: ['fan'], at: [1.36, 1.95, -0.03], tells: 'It blows air to keep it cool.' },
      { name: 'Storage', hue: 'blue', of: ['store'], at: [-1.25, 1.65, -0.02], tells: 'It keeps your pictures and games.' },
      { name: 'Wires', hue: 'orange', of: ['wires'], at: [0.12, 1.1, -0.04], tells: 'They carry messages.' },
    ],
  },
};
