/** A radio. */
import { circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { smooth, tube } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';
import { at, turnX } from '../../kit/solids.mjs';
import { battery, hoses } from '../../kit/workings.mjs';

export const view = facing(1.1, { up: 1, side: 1.4 });

export function build() {
  const m = new Laid(), red = paint('#c23a2a', 0.5), cream = paint('#e9dfc8', 0.3), dk = paint('#2b3342', 0.3), D = 0.5;
  m.part('antenna', () => { m.rod([1.3, 2.1, -0.25], [0.3, 3.6, -0.25], 0.035, M.chrome, { n: 10 }); m.ball({ at: [0.3, 3.62, -0.25], r: 0.08, mat: M.chrome }); });
  m.part('handle', () => tube(m, smooth([[-1.2, 2.05, 0], [-1.05, 2.5, 0], [0, 2.6, 0], [0.8, 2.5, 0], [0.95, 2.05, 0]], 30), 0.085, dk, { n: 14 }));
  m.part('case', () => m.box({ x: [-1.8, 1.8], y: [0, 2.1], z: [-D, D], r: 0.25, bevel: 0.09, mat: red }));
  m.part('speaker', () => { m.ext({ pts: circle(0.78, 60, -0.8, 1.02), from: D, to: D + 0.07, bevel: 0.03, mat: cream, crease: 60 }); m.ext({ pts: circle(0.64, 52, -0.8, 1.02), from: D + 0.07, to: D + 0.08, mat: dk, crease: 60 }); const d = []; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) if (Math.hypot(i, j) < 4.3) d.push(circle(0.038, 10, -0.8 + i * 0.13, 1.02 + j * 0.13)); m.marks(d, D + 0.08, paint('#93a0b2', 0.4)); });
  m.part('dial', () => { m.ext({ pts: round(rect(0.2, 1.25, 1.55, 1.8), 0.08), from: D, to: D + 0.05, bevel: 0.02, mat: { color: '#f4dc9a', glow: 0.35, gloss: 0.3 } }); m.lines(Array.from({ length: 9 }, (_, i) => [[0.34 + i * 0.135, 1.42], [0.34 + i * 0.135, i % 2 ? 1.54 : 1.64]]), D + 0.05, 0.022, dk); m.lines([[[1.0, 1.32], [1.0, 1.73]]], D + 0.05, 0.035, paint('#d0281e')); });
  m.part('knobs', () => { for (const x of [0.52, 1.23]) { m.ext({ pts: circle(0.27, 40, x, 0.68), from: D, to: D + 0.16, bevel: 0.05, mat: cream, crease: 60 }); m.lines([[[x, 0.72], [x + 0.08, 0.88]]], D + 0.16, 0.04, dk); } });
  return m;
}

// ── Views ────────────────────────────────────────────────────────────────────
/** The antenna catches a signal, the board picks one station, and the speaker shakes the air. Laid far to near. */
function inside(m) {
  hoses(m, 'antenna', [[[1.3, 2.1, -0.25], [1.3, 1.7, -0.2], [1.1, 1.65, 0]]], 0.045);
  hoses(m, 'wires', [[[0.45, 0.42, 0], [0.3, 0.7, 0], [0.4, 1.2, 0]], [[0.3, 1.5, 0], [-0.1, 1.55, 0], [-0.35, 1.2, 0]]], 0.04);
  m.part('board', () => { m.box({ x: [0.25, 1.55], y: [1.15, 1.85], z: [-0.1, 0], bevel: 0.02, mat: M.steel }); for (const [x, y, r] of [[0.45, 1.65, 0.09], [0.72, 1.65, 0.09], [1.35, 1.35, 0.13]]) m.rod([x, y, 0], [x, y, 0.22], r, M.worn, { n: 20, bevel: 0.02 }); m.box({ x: [0.45, 0.95], y: [1.25, 1.48], z: [0, 0.08], bevel: 0.02, mat: M.dark }); });
  for (const y of [0.2, 0.56]) m.part('battery', () => { m.rod([0.35, y + 0.12, 0.05], [1.45, y + 0.12, 0.05], 0.15, M.steel, { n: 28, bevel: 0.03 }); m.rod([1.45, y + 0.12, 0.05], [1.53, y + 0.12, 0.05], 0.06, M.chrome, { n: 18 }); });
  m.part('speaker', () => { m.move(at(-0.8, 1.02, 0).multiply(turnX(90)), () => { m.lathe({ line: [[0.34, -0.38], [0.34, -0.12]], mat: M.steel, n: 40 }); }); m.ext({ pts: circle(0.68, 56, -0.8, 1.02), holes: [circle(0.58, 52, -0.8, 1.02)], from: 0.34, to: 0.42, bevel: 0.02, mat: M.steel, convex: false }); m.ext({ pts: circle(0.57, 52, -0.8, 1.02), from: 0.3, to: 0.36, bevel: 0.05, mat: M.dark }); m.ext({ pts: circle(0.22, 36, -0.8, 1.02), from: 0.36, to: 0.46, bevel: 0.07, mat: M.worn }); });
}
export const views = {
  whole: { says: 'A radio plays music and voices that travel through the air.' },
  parts: {
    says: 'Pull up the antenna and turn a knob to find some music.',
    shows: [
      { name: 'Antenna', hue: 'pink', of: ['antenna'], at: [0.6, 3.15, -0.25], tells: 'It catches the music from the air.' },
      { name: 'Handle', hue: 'orange', of: ['handle'], at: [-0.7, 2.57, 0.05], tells: 'It is for carrying the radio.' },
      { name: 'Speaker', hue: 'purple', of: ['speaker'], at: [-0.9, 0.7, 0.58], tells: 'It is where the sound comes out.' },
      { name: 'Dial', hue: 'cyan', of: ['dial'], at: [1.3, 1.5, 0.55], tells: 'It shows which station you picked.' },
      { name: 'Knobs', hue: 'amber', of: ['knobs'], at: [1.23, 0.6, 0.66], tells: 'They change the station and the sound.' },
      { name: 'Case', hue: 'blue', of: ['case'], at: [-1.6, 0.2, 0.5], tells: 'It keeps the parts safe.' },
    ],
  },
  inside: {
    says: 'The antenna catches a signal. The speaker shakes very fast, and that makes the sound.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Antenna', hue: 'pink', of: [(s) => s.part === 'antenna'], at: [0.6, 3.15, -0.25], tells: 'It catches the signal from the air.' },
      { name: 'Station finder', hue: 'cyan', of: ['board'], at: [1.0, 1.7, 0.02], tells: 'It picks out one station.' },
      { name: 'Batteries', hue: 'amber', of: ['battery'], at: [1.0, 0.32, 0.2], tells: 'They give the radio power.' },
      { name: 'Speaker', hue: 'purple', of: ['speaker'], at: [-0.95, 0.75, 0.36], tells: 'It shakes to make the sound.' },
      { name: 'Wires', hue: 'orange', of: ['wires'], at: [-0.1, 1.55, 0.04], tells: 'They join the parts together.' },
    ],
  },
};
