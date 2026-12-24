/** An electric desk fan with blue blades that spin behind a wire guard. Decimetres. */
import { Model, at, circle, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { smooth, mesh, tube } from '../../kit/shapes.mjs';

export const view = { from: [-3.2, 3.0, 9], to: [0, 1.75, 0.1], fov: 26, size: 1000 };
const white = paint('#d5dbe4', 0.6), blade = paint('#2f8fd8', 0.65), wire = { color: '#c9d1dc', metal: 1, gloss: 0.8 }, C = 2.35, R = 1.25;

export function build(t = 0) {
  const m = new Model(), ring = (r, z, n = 48) => circle(r, n).map(([x, y]) => [x, C + y, z]), hoop = (r, z, w, o) => tube(m, ring(r, z), w, wire, { loop: true, n: 8, ...o });
  m.part('base', () => {
    m.lathe({ line: smooth([[0.95, 0], [0.97, 0.06], [0.9, 0.13], [0.6, 0.2], [0.3, 0.26], [0.16, 0.36]], 18), n: 56, mat: white, tag: 'base' });
    m.rod([0, 0.3, -0.12], [0, C - 0.25, -0.12], 0.095, M.chrome, { n: 24, over: 'base', tag: 'pole' });
    for (const [i, c] of ['#1f6fd6', '#94a3b8', '#94a3b8'].entries()) m.rod([-0.3 + i * 0.3, 0.13, 0.62], [-0.3 + i * 0.3, 0.24, 0.66], 0.075, paint(c, 0.6), { n: 20, bevel: 0.02, over: 'base' });
  });
  m.part('motor', () => { m.rod([0, C, -0.85], [0, C, -0.12], 0.36, white, { n: 36, bevel: 0.1, over: 'pole', tag: 'motor' }); });
  const spokes = (z0, z1, tag, over) => { for (let i = 0; i < 28; i++) { const a = (i / 28) * 2 * Math.PI, p = (r, z) => [r * Math.cos(a), C + r * Math.sin(a), z]; m.hose({ pts: [p(0.24, z1), p(0.7, z1), p(1.08, z0 + (z1 - z0) * 0.72), p(R, z0)], r: 0.014, mat: wire, over, tag, noShadow: true }); } };
  m.part('guard', () => { spokes(0.06, -0.22, 'back', 'motor'); });
  m.part('blades', () => m.move(at(0, C, 0, -120 * t), () => {
    for (let i = 0; i < 3; i++) m.move(at(0, 0, 0, i * 120), () => m.ext({ pts: round([[0.1, -0.12], [0.5, -0.36], [1.0, -0.42], [1.13, -0.02], [0.92, 0.36], [0.45, 0.24], [0.1, 0.12]], [0, 0.3, 0.3, 0.3, 0.3, 0.3, 0]), from: 0.08, to: 0.12, bevel: 0.012, mat: blade, over: 'back', tag: 'blade', loop: 9 }));
  }));
  m.part('guard', () => {
    m.rod([0, C, 0.13], [0, C, 0.26], 0.2, paint('#1c4f8f', 0.7), { n: 32, bevel: 0.05, over: 'blade' });
    spokes(0.1, 0.42, 'front', 'blade');
    hoop(R, 0.08, 0.04, { over: 'blade' }); hoop(0.75, 0.42, 0.014, { over: 'front' });
    m.rod([0, C, 0.4], [0, C, 0.47], 0.27, white, { n: 36, bevel: 0.03, over: 'front' });
  });
  return m;
}
export const motion = { seconds: 9, frames: 9, build: (t) => build(t * 9) };

// ── Views ────────────────────────────────────────────────────────────────────
/** Electricity goes up the pole to coils of wire. They become magnets that pull the rotor round, and the blades are on its shaft. */
function inside(m) {
  m.move(at(0, C, 0), () => {
    m.part('coils', () => { for (let i = 0; i < 6; i++) m.move(at(0, 0, 0, i * 60 + 30), () => { m.box({ x: [0.17, 0.32], y: [-0.12, 0.12], z: [-0.72, -0.24], bevel: 0.03, r: 0.04, mat: M.chrome }); for (const z of [-0.6, -0.48, -0.36]) m.box({ x: [0.155, 0.335], y: [-0.135, 0.135], z: [z, z + 0.05], bevel: 0.01, r: 0.04, mat: M.steel }); }); });
    m.rod([0, 0, -0.78], [0, 0, -0.18], 0.13, M.worn, { n: 28, bevel: 0.02 }); m.solids.at(-1).part = 'shaft'; m.rod([0, 0, -0.18], [0, 0, 0.4], 0.05, M.chrome, { n: 18 }); m.solids.at(-1).part = 'shaft';
  });
  m.part('wires', () => { for (const x of [-0.035, 0.035]) m.hose({ pts: [[x * 4, 0.2, 0.45], [x * 2, 0.24, 0.1], [x, 0.4, -0.12], [x, 1.2, -0.12], [x, C - 0.42, -0.14], [x, C - 0.28, -0.4]], r: 0.014, mat: M.steel }); m.hose({ pts: [[0.2, 0.08, -0.6], [0.7, 0.05, -1.05], [1.15, 0.04, -0.95], [1.45, 0.04, -0.5]], r: 0.022, mat: M.steel }); });
}
const buttons = (s) => s.part === 'base' && s.over === 'base' && s.tag !== 'pole';
export const views = {
  whole: { says: 'A fan blows air to keep you cool.' },
  parts: {
    says: 'The blades spin and push the air. The guard keeps your fingers safe.',
    plain: (s) => s.tag === 'pole',
    shows: [
      { name: 'Blades', hue: 'orange', of: ['blades'], at: [-0.42, C + 0.8, 0.12], tells: 'They spin and push the air.' },
      { name: 'Guard', hue: 'cyan', of: ['guard'], at: [0.88, C + 0.88, 0.08], tells: 'It keeps your fingers safe.' },
      { name: 'Buttons', hue: 'pink', of: [buttons], at: [0.3, 0.24, 0.68], tells: 'They turn it on and off.' },
      { name: 'Base', hue: 'blue', of: ['base'], at: [-0.7, 0.16, 0.3], tells: 'It stops the fan falling over.' },
    ],
  },
  inside: {
    says: 'Electricity goes up the wires to the motor. The motor spins the shaft, and the blades spin with it.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Motor', hue: 'purple', of: ['coils'], at: [0.24, C + 0.13, -0.24], put: [88, 14], tells: 'It turns when electricity comes in.' },
      { name: 'Shaft', hue: 'amber', of: ['shaft'], at: [0, C, 0.38], put: [10, 14], tells: 'It spins the blades.' },
      { name: 'Wires', hue: 'cyan', of: ['wires'], at: [0.0, 1.1, -0.1], tells: 'They carry the electricity.' },
      { name: 'Buttons', hue: 'pink', of: [buttons], at: [0.3, 0.24, 0.68], tells: 'They turn it on and off.' },
    ],
  },
};
