/** A motor scooter. Metres divided by 0.6; it faces left. */
import { at, circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { Laid, arc } from '../../kit/laid.mjs';
import { vertsOf } from '../../kit/solids.mjs';
import { battery, cog, hoses, stepOf, tank } from '../../kit/workings.mjs';

export const view = { from: [-5, 3.2, 9], to: [0, 1.0, 0], fov: 24, size: 1000 };

/** `loop`: the wheels turn, and dark holes in them show it. The stand is folded up. */
export function build({ t = 0, loop } = {}) {
  const m = new Laid(), red = paint('#c42530', 0.8), cream = paint('#e6dfcc', 0.5), black = paint('#232a37', 0.35);
  const tyre = (x) => m.part('wheels', () => { m.ext({ pts: circle(0.44, 52, x, 0.44), from: -0.13, to: 0.13, bevel: 0.05, mat: M.rubber, crease: 60 }); m.ext({ pts: circle(0.25, 40, x, 0.44), from: 0.13, to: 0.16, bevel: 0.02, mat: M.chrome, crease: 60 }); if (loop) for (let i = 0; i < 5; i++) m.move(at(x, 0.44, 0, i * 72 + stepOf(t, loop, 5)), () => m.ext({ pts: circle(0.034, 14, 0.158, 0), from: 0.16, to: 0.162, mat: black, loop })); m.ext({ pts: circle(0.08, 24, x, 0.44), from: 0.16, to: 0.21, bevel: 0.02, mat: M.steel }); });
  tyre(1.15);
  m.part('stand', () => m.rod([0.1, 0.42, 0.1], loop ? [0.5, 0.36, 0.3] : [0.22, 0.02, 0.3], 0.035, M.steel, { n: 10 }));
  tyre(-1.3);
  m.part('fork', () => m.rod([-1.3, 0.46, 0.18], [-1.08, 1.1, 0.1], 0.05, M.chrome, { n: 12 }));
  m.part('mudguard', () => m.ext({ pts: [...arc(-1.3, 0.44, 0.56, 20, 165, 16), ...arc(-1.3, 0.44, 0.47, 165, 20, 16)], from: -0.18, to: 0.18, bevel: 0.03, mat: red, crease: 50 }));
  m.part('floor', () => m.ext({ pts: round([[-0.85, 0.36], [0.55, 0.36], [0.55, 0.52], [-0.78, 0.52]], 0.05), from: -0.3, to: 0.3, bevel: 0.03, mat: black }));
  m.part('body', () => { m.ext({ pts: round([[0.35, 0.42], [0.8, 0.5], [1.05, 0.9], [1.75, 0.98], [1.68, 1.25], [0.35, 1.3], [0.28, 0.9]], [0.05, 0.2, 0.2, 0.1, 0.15, 0.1, 0.1]), from: -0.28, to: 0.28, bevel: 0.1, mat: red }); m.ext({ pts: round(rect(1.68, 1.02, 1.8, 1.16), 0.03), from: -0.12, to: 0.12, bevel: 0.03, mat: { color: '#e0342a', glow: 0.5, gloss: 0.7 } }); });
  m.part('seat', () => m.ext({ pts: round([[0.25, 1.28], [1.68, 1.24], [1.72, 1.44], [1.2, 1.5], [0.75, 1.42], [0.3, 1.45]], 0.09), from: -0.24, to: 0.24, bevel: 0.08, mat: paint('#6b3d1e', 0.35) }));
  m.part('shield', () => m.ext({ pts: round([[-0.95, 0.4], [-0.78, 0.4], [-0.72, 1.55], [-0.92, 1.62], [-1.12, 1.0]], [0.05, 0.05, 0.1, 0.1, 0.1]), from: -0.36, to: 0.36, bevel: 0.07, mat: red }));
  m.part('handlebars', () => { m.rod([-0.84, 1.5, 0], [-0.76, 1.85, 0], 0.07, M.steel, { n: 14 }); m.rod([-0.7, 1.9, -0.52], [-0.7, 1.9, 0.52], 0.04, M.chrome, { n: 12 }); m.ext({ pts: round([[-1.02, 1.68], [-0.66, 1.68], [-0.64, 1.98], [-0.95, 2.0]], 0.1), from: -0.17, to: 0.17, bevel: 0.05, mat: red }); m.rod([-1.0, 1.85, 0], [-1.08, 1.84, 0], 0.14, M.lamp, { n: 30, bevel: 0.03 }); m.rod([-0.7, 1.9, 0.32], [-0.68, 1.9, 0.6], 0.062, black, { n: 14, bevel: 0.02 }); m.rod([-0.78, 1.95, 0.24], [-0.86, 2.3, 0.4], 0.018, M.chrome, { n: 8 }); m.move(at(-0.86, 2.36, 0.42), () => m.ext({ pts: circle(0.12, 28), from: -0.02, to: 0.03, bevel: 0.015, mat: M.chrome })); });
  return m;
}
export const motion = { seconds: 6, frames: 24, build: (t) => build({ t, loop: 20 }) };

// ── Views ────────────────────────────────────────────────────────────────────
/** The engine is under the seat, and a belt takes its turning to the back wheel. Laid far to near. */
function inside(m) {
  battery(m, { x: [-0.62, -0.2], y: [0.4, 0.5], z: [-0.18, 0.18], cells: 4, posts: false });
  hoses(m, 'battery', [[[-0.62, 0.48, 0], [-0.86, 0.7, 0], [-0.84, 1.4, 0], [-0.9, 1.82, 0]]], 0.022);
  tank(m, { x: [0.45, 1.45], y: [0.98, 1.2], z: [-0.18, 0.2], part: 'fuel', straps: 0 });
  hoses(m, 'fuel', [[[0.6, 1.0, 0.14], [0.56, 0.9, 0.16], [0.62, 0.82, 0.16]]], 0.022);
  m.part('engine', () => { m.box({ x: [0.42, 0.9], y: [0.46, 0.72], z: [-0.18, 0.18], bevel: 0.04, r: 0.08, mat: M.steel }); for (let i = 0; i < 4; i++) m.box({ x: [0.48, 0.8], y: [0.73 + i * 0.055, 0.765 + i * 0.055], z: [-0.15, 0.15], bevel: 0.008, mat: M.worn }); });
  const z = 0.21, wheelOf = (x, y, r, n) => m.move(at(x, y), () => m.ext({ pts: cog(r, n), holes: [circle(r * 0.35, 18)], from: z, to: z + 0.05, bevel: 0.006, crease: 10, mat: M.steel }));
  m.part('belt', () => { wheelOf(0.66, 0.58, 0.1, 14); wheelOf(1.15, 0.44, 0.17, 24); });
  hoses(m, 'belt', [[[0.67, 0.685, z + 0.03], [1.18, 0.61, z + 0.03]], [[0.64, 0.475, z + 0.03], [1.12, 0.27, z + 0.03]]], 0.024);
}
export const views = {
  topics: ['motor scooter', 'moped'],
  whole: { says: 'A motor scooter has two small wheels and a little engine.' },
  parts: {
    says: 'The rider sits on the seat and rests their feet on the floor.',
    shows: [
      { name: 'Mirror', hue: 'pink', of: [(s) => s.part === 'handlebars' && s.mat === M.chrome && Math.max(...vertsOf(s).map(p => p[1])) > 2.2], at: [-0.86, 2.36, 0.45], tells: 'It shows what is behind you.' },
      { name: 'Handlebars', hue: 'purple', of: ['handlebars'], at: [-0.69, 1.9, 0.58], tells: 'They steer the front wheel.' },
      { name: 'Seat', hue: 'amber', of: ['seat'], at: [1.0, 1.4, 0.24], tells: 'It is where the rider sits.' },
      { name: 'Body', hue: 'blue', of: ['body', 'shield', 'mudguard'], at: [1.2, 1.1, 0.28], tells: 'It covers the engine.' },
      { name: 'Floor', hue: 'orange', of: ['floor'], at: [-0.2, 0.52, 0.2], tells: 'It is where your feet go.' },
      { name: 'Wheels', hue: 'cyan', of: ['wheels'], at: [1.15, 0.12, 0.13], tells: 'They roll along the road.' },
    ],
  },
  inside: {
    says: 'The little engine turns a belt, and the belt turns the back wheel.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Fuel', hue: 'blue', of: ['fuel'], at: [1.1, 1.1, 0.2], tells: 'It burns to make the engine go.' },
      { name: 'Engine', hue: 'orange', of: ['engine'], at: [0.5, 0.82, 0.15], put: [48, 36], tells: 'It makes the scooter go.' },
      { name: 'Belt', hue: 'cyan', of: ['belt'], at: [1.15, 0.34, 0.26], tells: 'It turns the back wheel.' },
      { name: 'Battery', hue: 'amber', of: ['battery'], at: [-0.4, 0.45, 0.19], tells: 'It lights the lamp.' },
    ],
  },
};
