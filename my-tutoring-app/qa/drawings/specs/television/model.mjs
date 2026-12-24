/** An old television set. */
import { at, circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { Laid, facing, arc } from '../../kit/laid.mjs';
import { turnX } from '../../kit/solids.mjs';

export const view = facing(1.4, { up: 0.8, side: 1.5 });

export function build() {
  const m = new Laid(), wood = paint('#a35c28', 0.4), dark = paint('#2a3140', 0.4);
  m.part('legs', () => { for (const x of [-1.2, 1.2]) for (const z of [-0.5, 0.4]) m.rod([x, 0.4, z], [x * 1.12, 0, z], 0.07, paint('#5e3214', 0.3), { n: 14 }); });
  m.part('antenna', () => { m.move(at(0, 2.72, -0.2), () => m.lathe({ line: arc(0, 0, 0.26, 0, 90, 8).map(([r, y]) => [Math.max(0, r), y * 0.7]), n: 32, mat: dark })); for (const s of [-1, 1]) { m.rod([0, 2.85, -0.2], [s * 0.95, 3.85, -0.2], 0.03, M.chrome, { n: 10 }); m.ball({ at: [s * 0.95, 3.87, -0.2], r: 0.07, mat: M.chrome }); } });
  m.part('case', () => m.box({ x: [-1.75, 1.75], y: [0.38, 2.75], z: [-0.7, 0.5], r: 0.24, bevel: 0.08, mat: wood }));
  m.part('screen', () => { m.ext({ pts: round(rect(-1.55, 0.6, 0.85, 2.53), 0.3), from: 0.5, to: 0.55, bevel: 0.03, mat: dark }); m.ext({ pts: round(rect(-1.4, 0.75, 0.7, 2.38), 0.32), from: 0.55, to: 0.58, bevel: 0.02, mat: { color: '#4aa6d8', glow: 0.35, gloss: 0.7 } }); m.lines([[[-1.18, 1.75], [-1.18, 2.1], [-0.75, 2.15]]], 0.58, 0.08, { color: '#ffffff', glow: 0.6, gloss: 0 }); });
  m.part('knobs', () => { for (const y of [2.2, 1.65]) { m.ext({ pts: circle(0.22, 36, 1.3, y), from: 0.5, to: 0.62, bevel: 0.04, mat: M.chrome }); m.lines([[[1.3, y], [1.3 + 0.1, y + 0.13]]], 0.62, 0.04, dark); } for (let i = 0; i < 5; i++) m.box({ x: [1.05, 1.55], y: [0.68 + i * 0.13, 0.74 + i * 0.13], z: [0.5, 0.53], mat: dark }); });
  return m;
}

// ── Views ────────────────────────────────────────────────────────────────────
/** An old set makes its picture in a glass tube: a beam from the back paints the front with light. Laid far to near. */
const MID = [-0.35, 1.57], BEAM = { color: '#ffd34d', glow: 1, gloss: 0.3 };
function inside(m) {
  m.part('wires', () => { m.hose({ pts: [[0, 2.75, -0.2], [0.1, 2.5, -0.3], [0.9, 2.4, -0.3], [1.3, 2.1, -0.2], [1.3, 1.6, -0.2]], r: 0.035, mat: M.steel }); m.hose({ pts: [[1.1, 1.35, -0.2], [0.6, 1.2, -0.5], [0.0, 1.5, -0.62]], r: 0.035, mat: M.steel }); });
  m.part('gun', () => { m.rod([...MID, -0.68], [...MID, -0.42], 0.17, M.steel, { n: 28, bevel: 0.02 }); m.rod([...MID, -0.42], [...MID, -0.32], 0.27, M.dark, { n: 32, bevel: 0.03 }); });
  // The tube is cut open, so that the beam shows: only its rim and the glass front's edge are drawn.
  m.part('tube', () => { m.ext({ pts: round(rect(-1.45, 0.7, 0.75, 2.43), 0.34), holes: [round(rect(-1.33, 0.82, 0.63, 2.31), 0.28)], from: 0.36, to: 0.5, bevel: 0.03, mat: M.steel, convex: false }); for (const [x, y] of [[-1.36, 0.8], [0.66, 0.8], [-1.36, 2.33], [0.66, 2.33]]) m.rod([MID[0] + Math.sign(x - MID[0]) * 0.18, MID[1] + Math.sign(y - MID[1]) * 0.18, -0.3], [x, y, 0.4], 0.035, M.steel, { n: 10 }); });
  m.part('beam', () => { for (const [x, y] of [[-1.05, 2.1], [-0.35, 1.57], [0.35, 1.1]]) { m.rod([...MID, -0.3], [x, y, 0.44], 0.035, BEAM, { n: 10 }); m.ball({ at: [x, y, 0.46], r: 0.09, mat: BEAM }); } });
  m.part('board', () => { m.box({ x: [1.0, 1.6], y: [1.3, 1.58], z: [-0.3, 0.2], bevel: 0.03, mat: M.steel }); for (const x of [1.12, 1.32, 1.5]) m.rod([x, 1.58, 0], [x, 1.85, 0], 0.07, M.worn, { n: 18, bevel: 0.02 }); });
  m.part('speaker', () => m.move(at(1.3, 0.92, 0).multiply(turnX(90)), () => m.lathe({ line: [[0.2, -0.2], [0.2, 0.05], [0.12, 0.05], [0.31, 0.4], [0.34, 0.44]], mat: M.steel, n: 36 })));
}
export const views = {
  whole: { says: 'This is an old television. It shows moving pictures and plays sounds.' },
  parts: {
    says: 'The antenna catches the show from the air. Turn a knob to choose what to watch.',
    shows: [
      { name: 'Antenna', hue: 'pink', of: ['antenna'], at: [-0.6, 3.48, -0.2], tells: 'It catches the show from the air.' },
      { name: 'Screen', hue: 'blue', of: ['screen'], at: [-0.35, 1.4, 0.58], tells: 'It shows the moving pictures.' },
      { name: 'Knobs', hue: 'amber', of: ['knobs'], at: [1.3, 2.2, 0.62], tells: 'They change the show and the sound.' },
      { name: 'Case', hue: 'purple', of: ['case'], at: [-0.2, 0.48, 0.5], tells: 'It holds all the parts together.' },
    ],
  },
  inside: {
    says: 'A beam shoots from the back and hits the screen. Where it hits, the screen glows.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Antenna', hue: 'pink', of: ['antenna', 'wires'], at: [-0.6, 3.48, -0.2], tells: 'It catches the show from the air.' },
      { name: 'Beam', hue: 'amber', of: ['beam'], at: [-1.05, 2.1, 0.54], tells: 'It paints the picture with light.' },
      { name: 'Beam maker', hue: 'orange', of: ['gun'], at: [-0.5, 1.5, -0.3], tells: 'It shoots the beam at the screen.' },
      { name: 'Picture tube', hue: 'blue', of: ['tube'], at: [-0.6, 0.76, 0.5], put: [32, 100], tells: 'It glows where the beam hits.' },
      { name: 'Speaker', hue: 'purple', of: ['speaker'], at: [1.4, 0.72, 0.4], tells: 'It makes the sounds.' },
      { name: 'Circuits', hue: 'cyan', of: ['board'], at: [1.3, 1.44, 0.2], tells: 'They sort out sound and picture.' },
    ],
  },
};
