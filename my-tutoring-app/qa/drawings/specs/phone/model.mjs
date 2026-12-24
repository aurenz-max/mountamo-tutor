/** A smartphone. */
import { at, circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.5, side: 1.5 }), ground = false;

export function build() {
  const m = new Laid(), app = ['#e0483a', '#f0a828', '#2fa860', '#2f8ae0', '#8a58d8', '#e06aa0', '#28b0b8', '#f0d040', '#6078e0', '#e87a30', '#48b048', '#d04a70'];
  m.move(at(0, 0, 0, -6), () => { m.part('phone', () => { m.ext({ pts: round(rect(-0.95, -1.9, 0.95, 1.9), 0.26), from: -0.12, to: 0.1, bevel: 0.05, mat: paint('#2a3242', 0.7) }); for (const y of [0.9, 0.5]) m.box({ x: [-0.99, -0.94], y: [y - 0.15, y + 0.15], z: [-0.06, 0.04], bevel: 0.01, mat: M.steel }); m.flat(round(rect(-0.84, -1.79, 0.84, 1.79), 0.2), 0.104, { color: '#173f8c', glow: 0.4, gloss: 0.4 }); });
    m.part('screen', () => { app.forEach((c, i) => m.flat(round(rect(-0.13, -0.13, 0.13, 0.13), 0.06).map(([x, y]) => [-0.5 + (i % 3) * 0.5 + x * 1.25, 1.1 - Math.floor(i / 3) * 0.55 + y * 1.25]), 0.108, { color: c, glow: 0.35, gloss: 0.2 })); m.flat(round(rect(-0.68, -1.6, 0.68, -1.08), 0.14), 0.106, { color: '#3a68b8', glow: 0.3, gloss: 0 }); m.flat(circle(0.18, 30, 0, -1.34), 0.11, { color: '#38c060', glow: 0.5, gloss: 0 }); m.flat(round(rect(-0.2, 1.55, 0.2, 1.66), 0.05), 0.108, paint('#10151f', 0.4)); }); });
  return m;
}

// ── Views ────────────────────────────────────────────────────────────────────
/** Most of a phone is battery. The chip and the camera are at the top, the speaker at the bottom. */
const TILT = -6 * Math.PI / 180, on = (x, y, z = 0.1) => [x * Math.cos(TILT) - y * Math.sin(TILT), x * Math.sin(TILT) + y * Math.cos(TILT), z];
function inside(m) {
  m.move(at(0, 0, 0, -6), () => {
    const box = (part, x, y, z, more = {}) => m.part(part, () => m.box({ x, y, z, bevel: 0.02, r: 0.04, mat: M.steel, ...more }));
    m.part('wires', () => { for (const p of [[[0, 0.72, 0], [0, 0.55, 0], [0, 0.4, 0]], [[0.55, 0.85, 0], [0.72, 0.6, 0], [0.74, -1.2, 0], [0.45, -1.45, 0]], [[0.25, 1.3, 0], [0.35, 1.35, 0]]]) m.hose({ pts: p, r: 0.035, mat: M.steel }); });
    box('battery', [-0.66, 0.6], [-1.0, 0.42], [-0.05, 0.06]); for (let i = 0; i < 2; i++) box('battery', [-0.56, 0.5], [-0.86 + i * 0.62, -0.32 + i * 0.62], [0.06, 0.075], { mat: M.dark });
    box('chip', [-0.62, 0.62], [0.72, 1.0], [-0.05, 0.02]); box('chip', [-0.3, 0.25], [0.9, 1.42], [-0.05, 0.05]); box('chip', [-0.2, 0.15], [1.0, 1.32], [0.05, 0.08], { mat: M.dark });
    m.part('camera', () => { for (const [x, y] of [[-0.55, 1.42], [0.55, 1.42]]) { m.ext({ pts: circle(0.19, 36, x, y), from: -0.05, to: 0.06, bevel: 0.03, mat: M.steel }); m.ext({ pts: circle(0.09, 28, x, y), from: 0.06, to: 0.08, bevel: 0.01, mat: M.dark }); } });
    box('speaker', [0.1, 0.62], [-1.62, -1.32], [-0.05, 0.05]); for (let i = 0; i < 4; i++) m.part('speaker', () => m.ext({ pts: circle(0.035, 14, 0.2 + i * 0.11, -1.47), from: 0.05, to: 0.06, mat: M.dark }));
    box('shaker', [-0.62, -0.1], [-1.62, -1.32], [-0.05, 0.05]);
  });
}
export const views = {
  topics: ['smartphone', 'cell phone', 'mobile phone', 'phone', 'telephone'],
  whole: { says: 'A phone lets you talk to people who are far away.' },
  parts: {
    says: 'Touch a picture on the screen and the phone opens it.',
    shows: [
      { name: 'Screen', hue: 'blue', of: [(s) => s.part === 'phone' && s.noShadow], at: on(0.6, -0.8, 0.11), tells: 'It shows pictures and feels your finger.' },
      { name: 'Apps', hue: 'amber', of: [(s) => s.part === 'screen'], at: on(0, 0.55, 0.11), tells: 'They are things the phone can do.' },
      { name: 'Buttons', hue: 'pink', of: [(s) => s.part === 'phone' && s.mat === M.steel], at: on(-0.985, 0.9, 0.02), tells: 'They make the sound louder or softer.' },
      { name: 'Case', hue: 'purple', of: ['phone'], at: on(0, -1.85, 0.08), tells: 'It keeps the parts safe.' },
    ],
  },
  inside: {
    says: 'A chip does the thinking, and a big battery gives it power.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Cameras', hue: 'pink', of: ['camera'], at: on(-0.6, 1.42, 0.08), tells: 'They take pictures.' },
      { name: 'Chip', hue: 'purple', of: ['chip'], at: on(0.4, 0.86, 0.03), tells: 'It does all the thinking.' },
      { name: 'Battery', hue: 'amber', of: ['battery'], at: on(-0.3, -0.3, 0.08), tells: 'It gives the phone power.' },
      { name: 'Buzzer', hue: 'cyan', of: ['shaker'], at: on(-0.36, -1.47, 0.05), tells: 'It shakes to make the phone buzz.' },
      { name: 'Speaker', hue: 'blue', of: ['speaker'], at: on(0.45, -1.4, 0.06), tells: 'It makes the sounds.' },
    ],
  },
};
