/** A front-loading washing machine, 60 cm wide and 85 cm tall. Centimetres; it stands on y = 0 and faces the child. */
import { Model, at, circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { through } from '../../kit/parts.mjs';
import { flow, hoses, motor, pump, stepOf, without } from '../../kit/workings.mjs';

export const view = { from: [-82, 112, 190], to: [0, 41.5, 0], fov: 28, size: 900 };
const white = paint('#e3e9f0', 0.65), pale = paint('#c4cfdb', 0.55), dark = paint('#26303f', 0.6), glass = { color: '#6fb7df', gloss: 1, clear: true };
const C = [0, 38], F = 30;
const cloth = [['#e2574c', -7, -5, 8], ['#3f7fd6', 6, -6, 8.5], ['#f0b429', -1, -9.5, 7], ['#3fae7a', 1, 1, 7.5]];

export function build() {
  const m = new Model();
  m.part('feet', () => { for (const x of [-25, 25]) for (const z of [-24, 24]) m.rod([x, 0, z], [x, 3, z], 2.6, dark, { n: 20 }); });
  m.part('body', () => {
    m.box({ x: [-30, 30], y: [3, 84], z: [-F, F], bevel: 1.2, mat: white, tag: 'body' });
    m.paint({ p: [[-29, 69.5, F], [29, 69.5, F]], n: [0, 0, 1], mat: M.gap, width: 0.5 });
    m.box({ x: [-30.6, 30.6], y: [84, 86], z: [-F - 0.5, F + 0.8], bevel: 0.8, mat: pale });
  });
  m.part('panel', () => {
    m.box({ x: [-27.5, -9], y: [72, 81.5], z: [F, F + 1], bevel: 0.4, r: 1, mat: pale, tag: 'drawer' });
    m.box({ x: [-22, -14.5], y: [74, 75.8], z: [F + 1, F + 1.6], bevel: 0.2, r: 0.6, mat: dark });
  });
  m.part('knob', () => { m.rod([1, 76.8, F], [1, 76.8, F + 1], 5, pale, { n: 36, bevel: 0.3 }); m.rod([1, 76.8, F + 1], [1, 76.8, F + 4], 3.7, M.steel, { n: 32, bevel: 0.6 }); m.box({ x: [0.6, 1.4], y: [77.2, 80.2], z: [F + 4, F + 4.3], mat: dark }); });
  m.part('buttons', () => { m.box({ x: [9.5, 19], y: [74, 79.6], z: [F, F + 0.6], bevel: 0.2, r: 0.8, mat: dark }); for (const x of [11.4, 13.8, 16.2]) m.box({ x: [x, x + 1.4], y: [75.6, 78], z: [F + 0.6, F + 0.75], mat: { color: '#5de0c5', glow: 0.8, gloss: 0.4 } }); m.rod([24, 76.8, F], [24, 76.8, F + 1.2], 2.2, { color: '#35c2a0', glow: 0.25, gloss: 0.6 }, { n: 28, bevel: 0.4 }); });
  m.part('door', () => m.move(at(...C), () => {
    m.ext({ pts: circle(21.5, 60), from: F, to: F + 1.2, bevel: 0.5, mat: pale });
    m.ext({ pts: circle(15.2, 52), from: F + 1.2, to: F + 1.3, mat: paint('#16202e', 0.3), tag: 'dark' });
  }));
  m.part('clothes', () => m.move(at(...C), () => { for (const [c, x, y, r] of cloth) m.ext({ pts: circle(r, 24, x, y).map(([u, v]) => { const d = Math.hypot(u, v), k = Math.min(1, 14.2 / d); return [u * k, v * k]; }), from: F + 1.3, to: F + 1.6, bevel: 0.2, mat: paint(c, 0.3), over: 'dark' }); }));
  m.part('door', () => m.move(at(...C), () => {
    m.ext({ pts: circle(15.2, 52), from: F + 2.2, to: F + 2.4, mat: glass });
    m.ext({ pts: circle(20, 60), holes: [circle(15, 52)], from: F + 1.2, to: F + 4, bevel: 1, mat: M.steel, convex: false });
    m.box({ x: [16.2, 18.8], y: [-4, 4], z: [F + 4, F + 5.4], bevel: 0.4, r: 1, mat: dark });
  }));
  return m;
}

// ── Views ────────────────────────────────────────────────────────────────────
/** Where a thing in the drum is: it rides up the side that goes up, then falls back to the bottom. `u` goes up by 1 each time round. */
function tumble(u, far) {
  const k = u - Math.floor(u), up = 0.62, at0 = -1.9, top = 0.75, on = (a) => [far * Math.cos(a), far * Math.sin(a)];
  if (k < up) return on(at0 + ((top - at0) * k) / up);
  const f = (k - up) / (1 - up), a = on(top), b = on(at0);
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f * f + 4 * f * (1 - f)];
}
/** The motor turns the drum with a belt round a big wheel. That wheel is at the back in a real one, and stays there here. */
function inside(m, t) {
  const [x, y] = C, z = -20;
  // The drum goes round `turns` times while it washes. The wheel has five holes and the drum three ribs, so each has steps of its own.
  const turns = 4, runs = t !== undefined, wheelLoop = runs ? turns * 5 : undefined, drumLoop = runs ? turns * 3 : undefined;
  const level = runs ? through(t, [[0.56, -10], [0.72, -18.6], [0.84, -18.6], [1, -10]]) : -10;
  m.part('wheel', () => m.move(at(x, y, 0, stepOf(t, wheelLoop, 5)), () => { m.ext({ pts: circle(17, 48), holes: [0, 1, 2, 3, 4].map(i => circle(4.4, 20, 10 * Math.cos(i * 1.2566 + 0.3), 10 * Math.sin(i * 1.2566 + 0.3))), from: z - 3, to: z - 1, bevel: 0.4, mat: M.steel, loop: wheelLoop }); }));
  motor(m, { from: [14, 9.4, -2], to: [14, 9.4, 17], r: 5.4, ribs: 5 });
  m.part('motor', () => m.rod([14, 9.4, -20], [14, 9.4, -5], 1.1, M.chrome, { n: 14 }));
  hoses(m, 'belt', [[[x + 17, y - 1, z], [x + 19.4, 9.4, z]], [[x - 8, y - 15.6, z], [13, 4.4, z]]], 0.8);
  for (const path of [[[x + 17, y - 1, z], [x + 19.4, 9.4, z]], [[13, 4.4, z], [x - 8, y - 15.6, z]]]) flow(m, 'belt', path, { t, loop: wheelLoop, gap: 9, r: 1.1, over: ['body', 'belt'] });
  // The body stands round all of this, so what is inside says that it is painted over it.
  m.part('drum', () => {
    m.move(at(x, y), () => { m.ext({ pts: circle(21, 56), holes: [circle(19.6, 56)], from: -14, to: 20, bevel: 0.4, mat: M.steel, convex: false, over: ['body', 'belt bead'], tag: 'drum' });  });
    // The front ends of the ribs that carry the clothes up. A real rib runs to the back; a long one cannot be turned as a flat drawing.
    for (let i = 0; i < 3; i++) m.move(at(x, y, 0, 30 + i * 120 + stepOf(t, drumLoop, 3)), () => m.ext({ pts: [[-2.6, -19.6], [2.6, -19.6], [0.8, -15.4], [-0.8, -15.4]], from: 16, to: 19, bevel: 0.4, mat: M.steel, over: ['body', 'drum'], tag: 'rib', loop: drumLoop }));
  });
  m.part('water', () => m.move(at(x, y), () => { const p = [], end = Math.asin(level / 19.4); for (let i = 0; i <= 24; i++) { const a = Math.PI - end + ((Math.PI + 2 * end) * i) / 24; p.push([19.4 * Math.cos(a), 19.4 * Math.sin(a)]); } m.ext({ pts: p, from: -12, to: 19, bevel: 0.4, mat: M.steel, over: ['body', 'drum', 'rib', 'belt bead'], tag: 'water' }); }));
  if (runs) { flow(m, 'water', [[-14, 72, 14], [-9, 54, 14], [-7, 26, 14]], { t, during: [0.8, 0.99], takes: 0.05, gap: 9, r: 1.2, over: ['body', 'drum', 'rib', 'water'] }); }
  m.part('clothes', () => { [[0.05, 6.5, 10], [0.3, 7, 9], [0.55, 6, 13], [0.8, 5.5, 4]].forEach(([k, r, cz]) => { const [cx, cy] = tumble(k + (t ?? 0) * turns * 2, 19 - r); m.ball({ at: [x + cx, y + cy, cz], r, mat: M.white, over: ['body', 'drum', 'rib', 'water'] }); }); });
  pump(m, { x: [-22, -8], y: 9, z: 10, r: 4.4 });
  hoses(m, 'pump', [[[-2, 16.5, 8], [-3, 12, 9], [-7.5, 9.2, 10]], [[-22, 9, 10], [-26.5, 11, 6], [-27, 30, -10], [-27, 60, -24]]], 1.5);
  if (runs) flow(m, 'pump', [[-22, 9, 10], [-26.5, 11, 6], [-27, 30, -10], [-27, 60, -24]], { t, during: [0.56, 0.76], takes: 0.09, gap: 9, r: 1.9, over: ['body', 'pump', 'drum', 'rib', 'water'] });
}
export const views = {
  topics: ['washing machine'],
  whole: { says: 'A washing machine is a box that washes your dirty clothes.' },
  parts: {
    says: 'Clothes go in the round door, and soap goes in the drawer. Then you choose with the knob.',
    shows: [
      { name: 'Soap drawer', hue: 'cyan', of: ['panel'], at: [-20, 79.4, 31], tells: 'It is where the soap goes.' },
      { name: 'Knob', hue: 'amber', of: ['knob'], at: [1, 76.8, 34], tells: 'It chooses how to wash.' },
      { name: 'Buttons', hue: 'pink', of: ['buttons'], at: [24, 76.8, 31.2], tells: 'They start and stop the washing.' },
      { name: 'Door', hue: 'purple', of: ['door'], at: [-12.5, 25.6, 34], tells: 'It keeps the water in.' },
      { name: 'Body', hue: 'blue', of: ['body'], at: [22, 10, 30], tells: 'It covers all the moving parts.' },
    ],
  },
  inside: {
    says: 'Water fills the drum. A motor spins it so the clothes tumble. Then a pump takes the dirty water away.',
    build: () => { const m = without(build(), 'clothes'); inside(m); return m; },
    motion: { seconds: 9, frames: 72, slip: 3, build: (t) => { const m = without(build(), 'clothes'); inside(m, t); return m; } },
    shows: [
      { name: 'Drum', hue: 'purple', of: ['drum'], at: [-14, 52.7, 20], tells: 'It spins the clothes round.' },
      { name: 'Clothes', hue: 'pink', of: ['clothes'], at: [2, 42, 22], put: [66, 18], tells: 'They tumble in the soapy water.' },
      { name: 'Water', hue: 'cyan', of: ['water'], at: [5, 24, 19], tells: 'It washes the dirt away.' },
      { name: 'Motor', hue: 'orange', of: ['motor', 'belt', 'wheel'], at: [14, 9.4, 17], tells: 'It turns the drum.' },
      { name: 'Pump', hue: 'amber', of: ['pump'], at: [-15, 9, 14.4], tells: 'It pushes the dirty water out.' },
    ],
  },
};
