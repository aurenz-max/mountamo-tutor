/** A motorcycle, 2.1 m long, facing left. Metres; the road is y = 0. */
import { Model, at, circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { cushion, tube } from '../../kit/shapes.mjs';
import { battery, cog, flow, hoses, stepOf } from '../../kit/workings.mjs';

export const view = { from: [-2.6, 1.55, 4.3], to: [0.02, 0.52, 0], fov: 27, size: 1000 };
const red = paint('#c8262b', 0.85), dark = paint('#252c39', 0.5), seatMat = paint('#2a2f3b', 0.3), R = 0.32, FX = -0.74, BX = 0.72;

function wheel(m, x, t, loop) {
  m.move(at(x, R), () => {
    m.ext({ pts: circle(R, 56), holes: [circle(R - 0.085, 48)], from: -0.065, to: 0.065, bevel: 0.03, mat: M.rubber, convex: false });
    m.ext({ pts: circle(R - 0.087, 48), holes: [circle(R - 0.112, 48)], from: -0.05, to: 0.05, bevel: 0.008, mat: M.chrome, convex: false });
    for (let i = 0; i < 10; i++) { const a = ((i * 36 + stepOf(t, loop, 10)) * Math.PI) / 180; m.rod([0.045 * Math.cos(a), 0.045 * Math.sin(a), 0], [(R - 0.112) * Math.cos(a), (R - 0.112) * Math.sin(a), 0], 0.008, M.chrome, { n: 8, loop }); }
    m.ext({ pts: circle(0.05, 24), from: -0.06, to: 0.06, bevel: 0.01, mat: M.steel });
  });
}
/** `loop`: the wheels turn, one spoke at a time. */
export function build({ t = 0, loop } = {}) {
  const m = new Model();
  m.part('wheels', () => { wheel(m, FX, t, loop); wheel(m, BX, t, loop); });
  m.part('fork', () => { for (const z of [-0.1, 0.1]) { m.rod([FX, R, z], [-0.62, 0.62, z], 0.027, M.dark, { n: 18, bevel: 0.004 }); m.rod([-0.62, 0.62, z], [-0.47, 0.98, z], 0.02, M.chrome, { n: 16 }); } m.box({ x: [-0.53, -0.45], y: [0.9, 0.95], z: [-0.12, 0.12], bevel: 0.01, mat: M.steel }); });
  const guard = (x, a0, a1, z = 0.07) => m.move(at(x, R), () => { const p = [], q = []; for (let i = 0; i <= 16; i++) { const a = (a0 + (a1 - a0) * i / 16) * Math.PI / 180; p.push([(R + 0.045) * Math.cos(a), (R + 0.045) * Math.sin(a)]); q.unshift([(R + 0.025) * Math.cos(a), (R + 0.025) * Math.sin(a)]); } m.ext({ pts: [...p, ...q], from: -z, to: z, bevel: 0.006, mat: red, convex: false }); });
  m.part('guards', () => { guard(FX, 40, 145); guard(BX, 25, 120, 0.08); });
  m.part('frame', () => { m.rod([-0.44, 0.86, 0], [-0.3, 0.28, 0], 0.022, dark, { n: 14 }); m.rod([-0.3, 0.27, 0], [0.32, 0.27, 0], 0.022, dark, { n: 14 }); for (const z of [-0.1, 0.1]) m.rod([0.3, 0.33, z], [BX, R, z], 0.024, dark, { n: 14 }); for (const z of [-0.13, 0.13]) m.rod([0.42, 0.72, z], [BX - 0.02, R + 0.04, z], 0.02, M.chrome, { n: 14 }); });
  m.part('engine', () => {
    m.box({ x: [-0.24, 0.26], y: [0.29, 0.46], z: [-0.12, 0.12], bevel: 0.02, r: 0.05, mat: M.steel });
    m.rod([0.12, 0.38, 0.12], [0.12, 0.38, 0.15], 0.075, M.chrome, { n: 32, bevel: 0.01 });
    for (let i = 0; i < 6; i++) m.box({ x: [-0.2, 0.04], y: [0.465 + i * 0.036, 0.489 + i * 0.036], z: [-0.1, 0.1], bevel: 0.004, r: 0.01, mat: M.worn });
    m.box({ x: [-0.18, 0.02], y: [0.682, 0.73], z: [-0.08, 0.08], bevel: 0.01, r: 0.02, mat: M.steel });
  });
  m.part('tank', () => cushion(m, { x: [-0.4, 0.14], y: [0.755, 0.985], z: [-0.13, 0.13], sq: 2.6, edge: 2.4, mat: red, shape: ([x, y, z]) => [x, y - (x + 0.13) * 0.12, z * (1 - (x + 0.13) * 0.5)] }));
  m.part('tank', () => m.rod([-0.18, 0.985, 0], [-0.18, 1.0, 0], 0.03, M.chrome, { n: 24, bevel: 0.004 }));
  m.part('seat', () => cushion(m, { x: [0.15, 0.78], y: [0.76, 0.87], z: [-0.125, 0.125], sq: 4, edge: 3, mat: seatMat, shape: ([x, y, z]) => [x, y + 0.05 * Math.sin((x - 0.3) * 4), z] }));
  m.part('side', () => m.ext({ pts: round([[0.1, 0.52], [0.36, 0.5], [0.42, 0.71], [0.1, 0.73]], 0.04), from: -0.09, to: 0.09, bevel: 0.015, mat: red }));
  m.part('exhaust', () => { tube(m, [[-0.2, 0.6, 0.12], [-0.27, 0.55, 0.15], [-0.28, 0.42, 0.17], [-0.2, 0.27, 0.18], [0, 0.23, 0.18], [0.3, 0.23, 0.18]], 0.022, M.chrome); m.rod([0.3, 0.23, 0.18], [0.86, 0.29, 0.18], 0.045, M.chrome, { n: 28, bevel: 0.01 }); });
  m.part('light', () => { m.rod([-0.56, 0.87, 0], [-0.66, 0.87, 0], 0.075, dark, { n: 32, bevel: 0.02 }); m.rod([-0.66, 0.87, 0], [-0.68, 0.87, 0], 0.078, M.chrome, { n: 32, bevel: 0.005 }); m.rod([-0.68, 0.87, 0], [-0.69, 0.87, 0], 0.062, M.lamp, { n: 28 }); m.rod([0.86, 0.78, 0], [0.89, 0.78, 0], 0.035, M.red, { n: 20, bevel: 0.005 }); });
  m.part('handlebars', () => { tube(m, [[-0.27, 1.08, -0.36], [-0.36, 1.1, -0.24], [-0.45, 1.02, -0.1], [-0.46, 1.0, 0], [-0.45, 1.02, 0.1], [-0.36, 1.1, 0.24], [-0.27, 1.08, 0.36]], 0.013, M.chrome); for (const s of [-1, 1]) m.rod([-0.31, 1.09, s * 0.3], [-0.25, 1.075, s * 0.41], 0.02, M.rubber, { n: 16, bevel: 0.004 }); for (const s of [-1, 1]) { m.rod([-0.38, 1.1, s * 0.22], [-0.38, 1.22, s * 0.27], 0.006, M.chrome, { n: 8 }); m.rod([-0.385, 1.25, s * 0.28], [-0.37, 1.25, s * 0.28], 0.048, dark, { n: 24, bevel: 0.004 }); } });
  return m;
}
export const motion = { seconds: 6, frames: 24, build: (t) => build({ t, loop: 30 }) };

// ── Views ────────────────────────────────────────────────────────────────────
/** Petrol burns above the piston and pushes it down, that turns the gears, and a chain takes the turning to the back wheel. */
function inside(m, { t, turns } = {}) {
  // The engine goes round `turns` times. The first gear has 16 teeth, so all the wheels go on by 16 teeth in that time.
  const teeth = turns && turns * 16, a = (51 + ((((t ?? 0) * (turns ?? 0)) % 1) * 360)) * (Math.PI / 180), pin = [-0.09 + 0.05 * Math.cos(a), 0.38 + 0.05 * Math.sin(a)], top = pin[1] + Math.sqrt(0.1525 ** 2 - (pin[0] + 0.08) ** 2);
  m.part('fuel', () => cushion(m, { x: [-0.36, 0.1], y: [0.775, 0.9], z: [-0.105, 0.105], sq: 2.6, edge: 2.6, mat: M.steel, shape: ([x, y, z]) => [x, y - (x + 0.13) * 0.12, z] }));
  hoses(m, 'fuel', [[[0.04, 0.775, 0.05], [0.07, 0.72, 0.06], [0.04, 0.66, 0.05]]], 0.012);
  m.part('piston', () => { m.rod([-0.08, top, 0], [-0.08, top + 0.09, 0], 0.07, M.steel, { n: 32, bevel: 0.008, loop: turns }); m.rod([-0.08, top, 0], [...pin, 0], 0.018, M.steel, { n: 14, loop: turns }); });
  const wheelOf = (x, y, r, n, z, part, way = 1) => m.part(part, () => m.move(at(x, y, 0, way * stepOf(t, teeth, n)), () => m.ext({ pts: cog(r, n), holes: [circle(r * 0.3, 16)], from: z, to: z + 0.03, bevel: 0.004, crease: 10, mat: M.steel, loop: teeth })));
  wheelOf(-0.09, 0.38, 0.075, 16, 0.02, 'gears'); wheelOf(0.055, 0.38, 0.072, 15, 0.02, 'gears', -1); wheelOf(0.18, 0.38, 0.055, 12, 0.02, 'gears');
  // The chain is drawn on the near side, so that it shows.
  const z = 0.09, r0 = 0.05, r1 = 0.12;
  hoses(m, 'chain', [[[0.18, 0.38 + r0, z], [BX, R + r1, z]], [[0.18, 0.38 - r0, z], [BX, R - r1, z]]], 0.012);
  for (const run of [[[BX, R + r1, z], [0.18, 0.38 + r0, z]], [[0.18, 0.38 - r0, z], [BX, R - r1, z]]]) flow(m, 'chain', run, { t, loop: turns && turns * 8, gap: 0.052, r: 0.013 });
  flow(m, 'fuel', [[0.04, 0.775, 0.06], [0.07, 0.72, 0.07], [0.04, 0.66, 0.06]], { t, loop: turns && turns * 2, gap: 0.05, r: 0.016 });
  wheelOf(0.18, 0.38, r0, 12, 0.075, 'chain'); wheelOf(BX, R, r1, 30, 0.075, 'chain');
  battery(m, { x: [0.2, 0.4], y: [0.52, 0.67], z: [-0.07, 0.07], cells: 4 });
  hoses(m, 'battery', [[[0.24, 0.7, 0.02], [0.18, 0.745, 0.02], [-0.1, 0.752, 0.02], [-0.42, 0.8, 0.02], [-0.55, 0.87, 0]]], 0.008);
}
export const views = {
  whole: { says: 'A motorcycle has two wheels, like a bike. It has an engine to make it go.' },
  parts: {
    says: 'The rider sits on the seat and turns the handlebars. The engine is in the middle.',
    shows: [
      { name: 'Handlebars', hue: 'pink', of: ['handlebars'], at: [-0.28, 1.08, 0.36], tells: 'They steer the front wheel.' },
      { name: 'Fuel tank', hue: 'blue', of: ['tank'], at: [-0.12, 0.88, 0.13], tells: 'It holds fuel for the engine.' },
      { name: 'Seat', hue: 'purple', of: ['seat'], at: [0.5, 0.86, 0.12], tells: 'It is where the rider sits.' },
      { name: 'Engine', hue: 'amber', of: ['engine'], at: [-0.08, 0.6, 0.1], tells: 'It makes the motorcycle go.' },
      { name: 'Exhaust pipe', hue: 'orange', of: ['exhaust'], at: [0.6, 0.26, 0.22], tells: 'It lets the smoke out.' },
      { name: 'Wheels', hue: 'cyan', of: ['wheels'], at: [FX - 0.2, 0.13, 0.065], tells: 'They roll along the road.' },
    ],
  },
  inside: {
    says: 'Burning fuel pushes a piston up and down. That turns the gears, and a chain turns the back wheel.',
    build: () => { const m = build(); inside(m); return m; },
    motion: { seconds: 5, frames: 24, build: (t) => { const m = build({ t, loop: 16 }); inside(m, { t, turns: 3 }); return m; } },
    shows: [
      { name: 'Fuel', hue: 'blue', of: ['fuel'], at: [-0.2, 0.86, 0.1], tells: 'It burns to make the engine go.' },
      { name: 'Piston', hue: 'pink', of: ['piston'], at: [-0.1, 0.62, 0.07], tells: 'It goes up and down very fast.' },
      { name: 'Gears', hue: 'purple', of: ['gears'], at: [-0.11, 0.35, 0.05], tells: 'They change how fast it goes.' },
      { name: 'Battery', hue: 'amber', of: ['battery'], at: [0.32, 0.6, 0.08], tells: 'It lights the lamp.' },
      { name: 'Chain', hue: 'cyan', of: ['chain'], at: [BX + 0.09, R, 0.11], tells: 'It turns the back wheel.' },
    ],
  },
};
