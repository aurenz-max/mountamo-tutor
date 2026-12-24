/** A wind turbine facing left. Metres. The tower is drawn half as tall as a real one, so that the machine at its top can be seen. */
import { Model, at, circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { gearbox, hoses, motor, shaft, without } from '../../kit/workings.mjs';

export const view = { from: [-34, 15, 44], to: [0.3, 14.6, 0], fov: 37, size: 1100 };
const white = paint('#dfe6ee', 0.6), grey = paint('#9aa6b5', 0.5), red = paint('#c8322f', 0.55), H = 19, TILT = 0;
export const motion = { seconds: 4, frames: 12, build };

/** One blade: wide near the hub, thin at the tip, a little twisted. Its root is at the hub. */
function blade(m, deg) {
  const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), at2 = (r, w) => [c * r - s * w, H + s * r + c * w];
  const line = [[0.75, -0.3], [1.7, -0.36], [2.6, -0.62], [4.4, -0.52], [7.4, -0.3], [9.7, -0.12], [9.95, 0.02], [9.7, 0.12], [7.4, 0.2], [4.4, 0.3], [2.6, 0.36], [1.7, 0.34], [0.75, 0.3]];
  m.ext({ pts: line.map(p => at2(...p)), axis: 'x', from: -3.18, to: -2.92, bevel: 0.08, mat: white, loop: 3 });
  m.ext({ pts: [[8.3, -0.24], [9.0, -0.18], [9.0, 0.145], [8.3, 0.165]].map(p => at2(...p)), axis: 'x', from: -3.2, to: -3.19, mat: red, loop: 3 });
}
export function build(t = 0) {
  const m = new Model(); m.time = t;
  m.part('tower', () => {
    m.lathe({ line: [[2.1, 0], [2.1, 0.35]], mat: grey, n: 48 });
    m.lathe({ line: [[1.35, 0.35], [0.78, 17.9]], mat: white, n: 48, tag: 'tower' });
    for (const y of [6.2, 12.1]) m.lathe({ line: [[1.37 - y * 0.0325, y], [1.37 - y * 0.0325, y + 0.09]], mat: grey, n: 48, on: 'tower' });
    m.ext({ pts: round(rect(-0.42, 0.6, 0.42, 2.5), [0.02, 0.02, 0.4, 0.4]), from: 1.3, to: 1.42, bevel: 0.03, mat: grey, on: 'tower' });
  });
  m.part('housing', () => {
    m.rod([0, 17.9, 0], [0, 18.0, 0], 0.95, grey, { n: 40 });
    m.ext({ pts: round([[-2.3, 18.0], [3.9, 18.0], [4.3, 18.6], [4.2, 20.0], [3.6, 20.3], [-1.8, 20.2], [-2.3, 19.8]], [0.3, 0.4, 0.3, 0.3, 0.3, 0.3, 0.3]), from: -1.05, to: 1.05, bevel: 0.2, mat: white });
    m.rod([3.2, 20.3, 0], [3.2, 21.0, 0], 0.04, grey, { n: 10 }); m.box({ x: [2.9, 3.6], y: [21.0, 21.12], z: [-0.03, 0.03], mat: red });
  });
  const turn = 90 + (t * 3 % 1) * 120;
  m.part('blades', () => { for (let i = 0; i < 3; i++) blade(m, turn + i * 120); });
  m.part('hub', () => { m.rod([-2.9, H, 0], [-2.3, H, 0], 0.74, grey, { n: 40, bevel: 0.05 }); m.move(at(-3.2, H, 0, 90), () => m.lathe({ line: [[0.74, 0], [0.7, 0.3], [0.52, 0.66], [0.25, 0.86], [0, 0.92]], mat: white, n: 40 })); });
  return m;
}

// ── Views ────────────────────────────────────────────────────────────────────
function inside(m) {
  shaft(m, [-2.2, H, 0], [-0.9, H, 0], 0.17);
  gearbox(m, { x: [-0.75, 0.75], y: H, r: 0.72 });
  shaft(m, [0.85, H, 0], [1.45, H, 0], 0.09);
  motor(m, { from: [1.7, H, 0], to: [3.6, H, 0], r: 0.68, part: 'generator', ribs: 5 });
  hoses(m, 'wires', [[[2.3, 18.35, 0.3], [1.4, 18.2, 0.3], [0.5, 18.15, 0.2], [0.1, 17.4, 0.1], [0.1, 0.6, 0.1]]], 0.13);
}
export const views = {
  whole: { says: 'A wind turbine is a tall machine that makes electricity from the wind.' },
  parts: {
    says: 'The wind pushes the long blades round. The tower holds them up high, where it is windy.',
    shows: [
      { name: 'Blades', hue: 'cyan', of: ['blades'], at: [-3.2, 24, 0], tells: 'They catch the wind and turn.' },
      { name: 'Hub', hue: 'pink', of: ['hub'], at: [-3.9, 19, 0.3], put: [10, 26], tells: 'It holds the three blades together.' },
      { name: 'Machine room', hue: 'amber', of: ['housing'], at: [2.4, 19.1, 1.05], tells: 'It hides the parts that make electricity.' },
      { name: 'Tower', hue: 'blue', of: ['tower'], at: [0.2, 8.5, 1.08], tells: 'It holds the blades up high.' },
    ],
  },
  inside: {
    says: 'The blades turn a shaft. Gears make it spin faster, and the generator turns that spin into electricity.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Shaft', hue: 'pink', of: ['shaft'], at: [-1.6, 19.05, 0.17], put: [22, 20], tells: 'It turns when the blades turn.' },
      { name: 'Gears', hue: 'purple', of: ['gears'], at: [0, 19.3, 0.6], put: [66, 14], tells: 'They make it spin faster.' },
      { name: 'Generator', hue: 'amber', of: ['generator'], at: [2.7, 19.1, 0.68], tells: 'It turns spinning into electricity.' },
      { name: 'Wires', hue: 'cyan', of: ['wires'], at: [0.1, 9, 0.2], tells: 'They carry electricity down to homes.' },
    ],
  },
};
