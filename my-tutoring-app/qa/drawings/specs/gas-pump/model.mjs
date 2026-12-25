/** A fuel pump. */
import { at, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { smooth, tube } from '../../kit/shapes.mjs';
import { Laid, facing, written } from '../../kit/laid.mjs';
import { flow, motor, pipe, stepOf, tank } from '../../kit/workings.mjs';
import { circle } from '../../kit/solids.mjs';

export const view = facing(1.8, { up: 0.9, side: 1.6 });

export function build() {
  const m = new Laid(), red = paint('#c8242c', 0.6), dark = paint('#262d3a', 0.4), white = paint('#e6e9ee', 0.4), D = 0.55;
  m.part('base', () => m.box({ x: [-1.2, 1.2], y: [0, 0.18], z: [-0.75, 0.75], bevel: 0.03, mat: paint('#8a939f', 0.2) }));
  m.part('pump', () => { m.box({ x: [-0.98, 0.98], y: [0.18, 3.3], z: [-D, D], r: 0.16, bevel: 0.07, mat: red }); m.marks([round(rect(-0.74, 0.45, 0.74, 1.3), 0.06)], D, paint('#9c1720', 0.4)); });
  m.part('screen', () => { m.box({ x: [-0.76, 0.76], y: [1.85, 3.0], z: [D, D + 0.06], bevel: 0.02, mat: dark }); m.marks([round(rect(-0.64, 2.5, 0.64, 2.88), 0.04)], D + 0.06, { color: '#6fd0e8', glow: 0.4, gloss: 0 }); m.lines(written('25', 0, 2.69, 0.24), D + 0.06, 0.05, dark); for (let i = 0; i < 6; i++) m.marks([round(rect(-0.6 + (i % 3) * 0.44, 1.98 + (i > 2 ? 0.23 : 0), -0.28 + (i % 3) * 0.44, 2.14 + (i > 2 ? 0.23 : 0)), 0.03)], D + 0.06, white); });
  m.part('hose', () => { tube(m, smooth([[0.9, 0.75, 0.25], [1.35, 0.55, 0.35], [1.75, 0.9, 0.4], [1.72, 1.7, 0.4], [1.48, 2.35, 0.4]], 36), 0.085, dark, { n: 14 }); });
  m.part('nozzle', () => { m.box({ x: [0.98, 1.2], y: [1.9, 2.75], z: [0.1, 0.45], bevel: 0.03, mat: dark }); m.move(at(1.46, 2.42, 0.42, 0), () => { m.ext({ pts: round([[-0.16, -0.12], [0.16, -0.12], [0.2, 0.42], [0.04, 0.62], [-0.2, 0.5]], 0.08), from: -0.1, to: 0.1, bevel: 0.04, mat: white }); tube(m, smooth([[0.02, 0.5, 0], [-0.12, 0.78, 0], [-0.42, 0.72, 0]], 12), 0.06, M.chrome, { n: 12 }); }); });
  return m;
}

// ── Views ────────────────────────────────────────────────────────────────────
/** The fuel is kept in a tank under the ground. A real tank is much bigger and lies farther away. Laid far to near. */
function inside(m, { t, loop } = {}) {
  const bolts = (part, n, r, big, put, more) => m.part(part, () => { for (let i = 0; i < n; i++) { const a = ((i * (360 / n) + stepOf(t, loop, n)) * Math.PI) / 180; m.rod(...put(r * Math.cos(a), r * Math.sin(a)), big, M.dark, { n: 12, loop, ...more }); } });
  tank(m, { x: [-1.5, 1.5], y: [-1.75, -0.55], z: [-0.5, 0.5], part: 'under' });
  pipe(m, 'pipe', [[-0.45, -0.55, 0], [-0.45, 0.62, 0]], 0.08); pipe(m, 'pipe', [[0.1, 0.95, 0], [0.1, 1.45, 0]], 0.08); pipe(m, 'pipe', [[0.1, 1.95, 0], [0.1, 2.2, 0], [0.72, 2.2, 0], [0.72, 0.75, 0.1], [0.95, 0.72, 0.22]], 0.08);
  motor(m, { from: [0.78, 0.52, -0.1], to: [0.2, 0.52, -0.1], r: 0.2, part: 'motor' });
  // The bolts on the motor and the pump show that they turn.
  bolts('motor', 5, 0.11, 0.025, (u, v) => [[0.2, 0.52 + u, -0.1 + v], [0.17, 0.52 + u, -0.1 + v]]);
  m.part('pumper', () => { m.rod([-0.18, 0.72, -0.3], [-0.18, 0.72, 0.2], 0.32, M.steel, { n: 40, bevel: 0.05 }); m.rod([-0.18, 0.72, 0.2], [-0.18, 0.72, 0.27], 0.14, M.worn, { n: 28, bevel: 0.02 }); });
  bolts('pumper', 6, 0.23, 0.035, (u, v) => [[-0.18 + u, 0.72 + v, 0.2], [-0.18 + u, 0.72 + v, 0.23]]);
  m.part('meter', () => { m.box({ x: [-0.2, 0.4], y: [1.45, 1.95], z: [-0.2, 0.2], bevel: 0.04, r: 0.06, mat: M.steel }); m.ext({ pts: circle(0.17, 32, 0.1, 1.7), from: 0.2, to: 0.25, bevel: 0.02, mat: M.worn }); });
  if (t === undefined) return;
  // The meter's hand goes round, and the fuel goes up from the tank, through the pump and the meter, and out by the hose.
  m.part('meter', () => m.move(at(0.1, 1.7, 0.26, -360 * t), () => m.box({ x: [-0.018, 0.018], y: [-0.03, 0.14], z: [0, 0.02], mat: M.dark })));
  for (const path of [[[-0.45, -0.5, 0.09], [-0.45, 0.6, 0.09]], [[0.1, 0.97, 0.09], [0.1, 1.43, 0.09]], [[0.1, 1.97, 0.09], [0.1, 2.2, 0.09], [0.72, 2.2, 0.09], [0.72, 0.75, 0.19], [0.95, 0.72, 0.31]], smooth([[0.95, 0.75, 0.35], [1.35, 0.55, 0.45], [1.75, 0.9, 0.5], [1.72, 1.7, 0.5], [1.48, 2.35, 0.5]], 24)]) flow(m, 'pipe', path, { t, loop, gap: 0.26, r: 0.05 });
}
export const views = {
  topics: ['gas pump', 'gas station', 'fuel pump', 'petrol station'],
  whole: { says: 'A gas pump fills a car with fuel.' },
  parts: {
    says: 'The driver puts the nozzle in the car. The screen shows how much fuel went in.',
    shows: [
      { name: 'Screen', hue: 'cyan', of: ['screen'], at: [-0.4, 2.7, 0.61], tells: 'It shows how much fuel went in.' },
      { name: 'Nozzle', hue: 'amber', of: ['nozzle'], at: [1.46, 2.6, 0.52], tells: 'It goes into the car.' },
      { name: 'Hose', hue: 'pink', of: ['hose'], at: [1.75, 1.2, 0.46], tells: 'It carries the fuel to the car.' },
      { name: 'Case', hue: 'blue', of: ['pump', 'base'], at: [-0.3, 0.9, 0.55], tells: 'It covers the parts that pump.' },
    ],
  },
  inside: {
    says: 'The fuel is in a tank under the ground. A motor turns a pump, and the pump lifts the fuel up.',
    build: () => { const m = build(); inside(m); return m; },
    motion: { seconds: 7, frames: 42, build: (t) => { const m = build(); inside(m, { t, loop: 14 }); return m; } },
    shows: [
      { name: 'Meter', hue: 'purple', of: ['meter'], at: [0.1, 1.7, 0.25], tells: 'It counts how much goes by.' },
      { name: 'Pump', hue: 'amber', of: ['pumper'], at: [-0.32, 0.8, 0.2], tells: 'It lifts the fuel up.' },
      { name: 'Motor', hue: 'orange', of: ['motor'], at: [0.5, 0.52, 0.1], tells: 'It turns the pump.' },
      { name: 'Pipe', hue: 'cyan', of: ['pipe', 'hose', 'nozzle'], at: [1.75, 1.2, 0.46], tells: 'It carries the fuel to the car.' },
      { name: 'Fuel tank', hue: 'blue', of: ['under'], at: [0.6, -1.1, 0.5], tells: 'It holds the fuel under the ground.' },
    ],
  },
};
