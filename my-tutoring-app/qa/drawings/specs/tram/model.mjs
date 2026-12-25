/** A tram car. Metres; it faces left. */
import { circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { Laid, arc } from '../../kit/laid.mjs';
import { flow, hoses, motor, seat, stepOf } from '../../kit/workings.mjs';

export const view = { from: [-9, 4.8, 15], to: [0, 1.9, 0], fov: 25, size: 1050 };

/** `loop`: the wheels turn, and bolts on them show it. */
export function build({ t = 0, loop } = {}) {
  const m = new Laid(), W = 1.15, green = paint('#1f7a5a', 0.6), cream = paint('#e9dfc6', 0.4), dk = paint('#2a3240', 0.35), g = paint('#5fb4dc', 0.85), L = 3.6;
  m.part('rails', () => { for (const z of [-0.75, 0.75]) m.box({ x: [-4.4, 4.4], y: [0, 0.08], z: [z - 0.05, z + 0.05], mat: M.steel }); });
  m.part('wheels', () => { for (const x of [-2.3, -1.3, 1.3, 2.3]) { m.ext({ pts: circle(0.36, 40, x, 0.42), from: -0.85, to: -0.72, mat: M.dark }); m.ext({ pts: circle(0.36, 40, x, 0.42), from: 0.72, to: 0.87, bevel: 0.03, mat: M.dark }); m.ext({ pts: circle(0.13, 24, x, 0.42), from: 0.87, to: 0.92, bevel: 0.02, mat: M.steel }); if (loop) for (let i = 0; i < 5; i++) { const a = ((i * 72 + stepOf(t, loop, 5)) * Math.PI) / 180; m.ext({ pts: circle(0.045, 12, x + 0.24 * Math.cos(a), 0.42 + 0.24 * Math.sin(a)), from: 0.87, to: 0.89, mat: M.steel, loop }); } } });
  m.part('frame', () => { m.box({ x: [-3.2, 3.2], y: [0.5, 0.72], z: [-0.95, 0.95], bevel: 0.03, mat: dk }); });
  m.part('body', () => { m.box({ x: [-L, L], y: [0.7, 1.75], z: [-W, W], r: 0.05, bevel: 0.05, mat: green }); m.lines([[[-L + 0.1, 1.5], [L - 0.1, 1.5]], [[-L + 0.1, 0.95], [L - 0.1, 0.95]]], W, 0.05, paint('#e8b43a', 0.4)); m.box({ x: [-L, L], y: [1.75, 3.0], z: [-W, W], r: 0.04, bevel: 0.04, mat: cream });
    const X = [-2.35, -1.45, -0.55, 0.55 - 0.2, 1.25, 2.15]; X.forEach(x => m.marks([round(rect(x, 1.95, x + 0.72, 2.75), 0.08)], W, g)); for (const z of [-0.62, 0.62]) m.paint({ p: [[-L, 1.95, z - 0.42], [-L, 1.95, z + 0.42], [-L, 2.75, z + 0.42], [-L, 2.75, z - 0.42]], n: [-1, 0, 0], mat: g });
    for (const x of [-3.42, 2.98]) { m.box({ x: [x, x + 0.52], y: [0.85, 2.85], z: [W, W + 0.03], bevel: 0.01, mat: green }); m.marks([rect(x + 0.08, 1.6, x + 0.44, 2.7)], W + 0.03, g); } });
  m.part('lamp', () => { m.rod([-L, 1.3, 0], [-L - 0.1, 1.3, 0], 0.2, M.chrome, { n: 32, bevel: 0.03 }); m.rod([-L - 0.1, 1.3, 0], [-L - 0.13, 1.3, 0], 0.15, M.lamp, { n: 30 }); m.box({ x: [-L - 0.18, -L], y: [0.62, 0.82], z: [-0.95, 0.95], bevel: 0.03, mat: dk }); });
  m.part('roof', () => { m.ext({ pts: [...arc(0, 3.0, 1.28, 0, 180, 20, 0.34)], axis: 'x', from: -L - 0.15, to: L + 0.15, bevel: 0.05, mat: dk, crease: 50 }); m.rod([0.6, 3.3, 0], [2.6, 4.3, 0], 0.035, M.steel, { n: 8 }); m.box({ x: [2.45, 2.75], y: [4.26, 4.36], z: [-0.4, 0.4], bevel: 0.02, mat: M.steel }); });
  return m;
}
export const motion = { seconds: 6, frames: 24, build: (t) => build({ t, loop: 15 }) };

// ── Views ────────────────────────────────────────────────────────────────────
/** Electricity comes down the pole from a wire above the street, and goes to a motor by each pair of wheels. Laid far to near. */
const pole = (s) => s.part === 'roof' && s.mat === M.steel;
function inside(m, { t, loop } = {}) {
  for (const z of [[-0.95, -0.25], [0.25, 0.95]]) for (let i = 0; i < 5; i++) seat(m, { x: 2.3 - i * 1.0, y: 1.2, z, s: 1.05 });
  for (const x of [-1.8, 1.8]) motor(m, { from: [x - 0.42, 0.46, 0.05], to: [x + 0.42, 0.46, 0.05], r: 0.27, part: 'motor' });
  // The bolts on the end of each motor show that it turns.
  m.part('motor', () => { for (const x of [-1.8, 1.8]) for (let i = 0; i < 5; i++) { const a = ((i * 72 + stepOf(t, loop, 5)) * Math.PI) / 180, y = 0.46 + 0.15 * Math.sin(a), z = 0.05 + 0.15 * Math.cos(a); m.rod([x - 0.42, y, z], [x - 0.46, y, z], 0.035, M.dark, { n: 10, loop }); } });
  hoses(m, 'wires', [[[0.6, 3.25, 0], [0.6, 2.95, 0.4], [0.6, 2.9, 1.0], [0.6, 0.95, 1.02], [0.9, 0.82, 0.9], [1.7, 0.72, 0.3]], [[0.6, 0.95, 1.02], [0.2, 0.82, 0.9], [-1.5, 0.72, 0.3]]], 0.045);
  for (const path of [[[2.6, 4.3, 0.05], [0.6, 3.3, 0.05], [0.6, 2.95, 0.42], [0.6, 2.9, 1.05], [0.6, 0.95, 1.07], [0.9, 0.82, 0.95], [1.7, 0.72, 0.35]], [[0.6, 0.95, 1.07], [0.2, 0.82, 0.95], [-1.5, 0.72, 0.35]]]) flow(m, 'wires', path, { t, loop, gap: 0.42, r: 0.06 });
  m.part('control', () => { m.box({ x: [-3.3, -2.95], y: [0.8, 1.75], z: [-0.45, 0.45], bevel: 0.05, mat: M.steel }); m.rod([-3.1, 1.75, 0.2], [-3.02, 2.1, 0.2], 0.04, M.steel, { n: 12 }); m.ball({ at: [-3.02, 2.12, 0.2], r: 0.08, mat: M.steel }); });
}
export const views = {
  whole: { says: 'A tram is a bus that rolls on rails in the street.' },
  parts: {
    says: 'The wheels follow the rails, so the tram always knows the way.',
    shows: [
      { name: 'Pole', hue: 'amber', of: [pole], at: [1.9, 3.95, 0], tells: 'It takes electricity from a wire above.' },
      { name: 'Roof', hue: 'purple', of: ['roof'], at: [-1.6, 3.3, 0.6], tells: 'It keeps the rain off.' },
      { name: 'Body', hue: 'blue', of: ['body'], at: [-0.7, 1.2, 1.15], tells: 'It is where the people ride.' },
      { name: 'Light', hue: 'pink', of: ['lamp'], at: [-3.73, 1.3, 0], tells: 'It lights up the street ahead.' },
      { name: 'Wheels', hue: 'cyan', of: ['wheels'], at: [1.3, 0.2, 0.87], tells: 'They roll on the rails.' },
      { name: 'Rails', hue: 'orange', of: ['rails'], at: [0, 0.08, 0.75], tells: 'They show the tram where to go.' },
    ],
  },
  inside: {
    says: 'Electricity comes down the pole and along the wires. It turns the motors, and they turn the wheels.',
    build: () => { const m = build(); inside(m); return m; },
    motion: { seconds: 6, frames: 24, build: (t) => { const m = build({ t, loop: 15 }); inside(m, { t, loop: 15 }); return m; } },
    shows: [
      { name: 'Pole', hue: 'amber', of: [pole], at: [1.9, 3.95, 0], tells: 'It takes electricity from a wire above.' },
      { name: 'Wires', hue: 'cyan', of: ['wires'], at: [0.6, 2.4, 1.02], tells: 'They carry electricity to the motors.' },
      { name: 'Motors', hue: 'purple', of: ['motor'], at: [-1.8, 0.46, 0.3], tells: 'They turn the wheels.' },
      { name: 'Seats', hue: 'blue', of: ['seats'], at: [-0.8, 1.35, 0.95], tells: 'They are where people sit.' },
      { name: 'Controls', hue: 'pink', of: ['control'], at: [-3.1, 1.3, 0.45], tells: 'They make it start and stop.' },
    ],
  },
};
