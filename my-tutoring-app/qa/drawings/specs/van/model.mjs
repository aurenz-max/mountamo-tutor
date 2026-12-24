/** A delivery van, standing. Its side door slides back and shows the parcels. Metres; it faces left. */
import { Model, at, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { glassDark, line, patch, through, wheel } from '../../kit/parts.mjs';
import { axle, battery, hoses, motor } from '../../kit/workings.mjs';

export const view = { from: [-9.2, 3.3, 11.6], to: [0.05, 1.18, 0], fov: 31, size: 1000 };
const white = paint('#e6ebf2', 0.7, 0.08), blue = paint('#1f6fe0', 0.65, 0.05), D = Math.PI / 180;
const W = 0.99, IN = 0.42, FX = -1.98, RX = 1.95, R = 0.38, DOOR = [-0.72, 0.42]; // W: half the width; IN: the wall behind the parcels
const slide = (t) => through(t, [[0.08, 0], [0.38, 1], [0.68, 1], [0.94, 0]]);
export const motion = { seconds: 8, frames: 48, build };

const arch = (cx, r, lo, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI - (i / n) * Math.PI; return [cx + r * Math.cos(a), Math.max(lo, R + r * Math.sin(a))]; });
const SIDE = [[-2.86, 0.34], ...arch(FX, 0.46, 0.34), ...arch(RX, 0.46, 0.34), [2.9, 0.34], ...round([[2.9, 0.34], [2.94, 2.42], [-1.2, 2.42], [-2.12, 1.32], [-2.8, 1.08], [-2.92, 0.7], [-2.86, 0.34]], [0, 0.16, 0.24, 0.12, 0.2, 0.12, 0]).slice(1, -1)];

export function build(t = 0.52) {
  const m = new Model();
  m.time = t;
  m.part('frame', () => m.box({ x: [-2.6, 2.7], y: [0.24, 0.4], z: [-0.6, 0.6], bevel: 0.02, mat: M.frame }));
  for (const side of [-1, 1]) for (const x of [FX, RX]) wheel(m, { x, r: R, z: 0.97, side, width: 0.24, rim: M.steel, dish: M.chrome, bolts: 10 });
  // The dark of the wheel wells, behind the wheels.
  m.part('wells', () => { for (const x of [FX, RX]) m.ext({ pts: [...arch(x, 0.455, 0.36), [x - 0.4, 0.36]], from: W - 0.3, to: W - 0.2, mat: paint('#141a26', 0.1), over: 'shell', tag: `well${x}` }); });
  body(m); front(m); parcels(m); door(m, slide(t));
  return m;
}

function body(m) {
  const [a, b] = DOOR;
  m.part('body', () => {
    m.ext({ pts: SIDE, from: -W, to: IN, bevel: 0.1, mat: white, crease: 20, tag: 'inner' });
    m.paint({ p: rect(a - 0.05, 0.4, b + 0.05, 2.28).map(p => [...p, IN]), n: [0, 0, 1], mat: paint('#46536a', 0.15) });
    m.ext({ pts: SIDE, holes: [round(rect(a + 0.08, 0.58, b - 0.08, 2.08), 0.05).reverse()], from: IN, to: W, bevel: 0.1, mat: white, crease: 20, tag: 'shell', over: 'inner', convex: false });
    // The band along the side, and the seams of the panels.
    for (const [x0, x1] of [[-1.55, a - 0.05], [b + 0.03, 2.86]]) patch(m, x0, 1.0, x1, 1.22, W, blue);
    line(m, [[b + 0.02, 1.36], [2.7, 1.36]], W, 0.03, M.gap); // the rail the door runs on
    line(m, [[-1.52, 0.52], [-1.52, 1.4], [-0.84, 1.4]], W); line(m, [[-0.8, 0.5], [-0.8, 2.2]], W);
    // The driver's window.
    const pane = round([[-1.82, 1.42], [-0.9, 1.42], [-0.9, 2.08], [-1.3, 2.08]], [0.05, 0.05, 0.06, 0.08]);
    m.ext({ pts: pane, from: W, to: W + 0.01, bevel: 0.004, mat: M.black, on: 'shell' });
    m.ext({ pts: round([[-1.74, 1.46], [-0.94, 1.46], [-0.94, 2.04], [-1.28, 2.04]], 0.05), from: W + 0.01, to: W + 0.014, mat: glassDark, on: 'shell' });
    m.box({ x: [-1.06, -0.9], y: [1.26, 1.3], z: [W, W + 0.03], bevel: 0.008, mat: M.black, on: 'shell' });
    m.box({ x: [2.8, 3.02], y: [0.32, 0.52], z: [-0.92, 0.92], bevel: 0.03, mat: M.black });
    m.box({ x: [2.86, 2.95], y: [1.1, 1.6], z: [W - 0.12, W - 0.02], bevel: 0.02, mat: M.red });
  });
}

function front(m) {
  m.part('front', () => {
    // The windshield lies on the slant above the hood.
    const [x0, y0, x1, y1] = [-2.12, 1.32, -1.2, 2.42], long = Math.hypot(x1 - x0, y1 - y0);
    m.move(at(x0, y0, 0, Math.atan2(y1 - y0, x1 - x0) / D - 90), () => {
      m.ext({ pts: round(rect(-0.88, 0.1, 0.88, long - 0.24), 0.1), axis: 'x', from: -0.012, to: 0.004, bevel: 0.005, mat: M.black, on: 'shell' });
      m.ext({ pts: round(rect(-0.83, 0.15, 0.83, long - 0.29), 0.08), axis: 'x', from: -0.018, to: -0.013, mat: glassDark, on: 'shell' });
      for (const z of [-0.45, 0.25]) m.rod([-0.03, 0.14, z], [-0.03, 0.62, z + 0.3], 0.012, M.black, { n: 8, on: 'shell' });
    });
    m.box({ x: [-3.0, -2.8], y: [0.3, 0.56], z: [-0.95, 0.95], bevel: 0.05, r: 0.04, mat: M.black, tag: 'bumper' });
    m.ext({ pts: round(rect(-0.5, 0.64, 0.5, 0.88), 0.05), axis: 'x', from: -2.95, to: -2.88, bevel: 0.012, mat: M.black, over: 'shell', tag: 'grille' });
    for (let i = 0; i < 3; i++) m.box({ x: [-2.962, -2.95], y: [0.68 + i * 0.065, 0.7 + i * 0.065], z: [-0.45, 0.45], mat: M.steel, on: 'grille' });
    for (const z of [-0.73, 0.73]) { m.ext({ pts: round(rect(z - 0.16, 0.68, z + 0.16, 0.94), 0.06), axis: 'x', from: -2.94, to: -2.84, bevel: 0.015, mat: M.chrome, over: 'shell', tag: `lamp${z}` }); m.ext({ pts: round(rect(z - 0.12, 0.72, z + 0.12, 0.9), 0.05), axis: 'x', from: -2.95, to: -2.941, mat: M.lamp, on: `lamp${z}` }); }
    for (const z of [-1, 1]) { m.rod([-1.72, 1.42, z * 0.98], [-1.78, 1.46, z * 1.16], 0.025, M.black, { n: 8 }); m.box({ x: [-1.84, -1.74], y: [1.36, 1.68], z: z > 0 ? [1.1, 1.32] : [-1.32, -1.1], bevel: 0.03, mat: M.black }); }
  });
}

/** Parcels on the floor and on a shelf, each with a strip of tape. They stand in the hole in the side. */
function parcels(m) {
  const card = [paint('#b98450', 0.12), paint('#a87443', 0.12), paint('#c6935d', 0.12)], tape = paint('#e9d3a4', 0.4);
  m.part('parcels', () => {
    m.box({ x: [DOOR[0], DOOR[1]], y: [1.3, 1.34], z: [IN, IN + 0.36], bevel: 0.005, mat: M.steel, on: 'inner' });
    [[-0.66, -0.2, 0.52, 0.94, 0.44], [-0.16, 0.18, 0.52, 0.8, 0.46], [0.22, 0.56, 0.52, 1.08, 0.42], [-0.6, -0.26, 0.94, 1.2, 0.4], [-0.62, -0.3, 1.34, 1.62, 0.32], [-0.24, 0.2, 1.34, 1.78, 0.34], [0.25, 0.54, 1.34, 1.56, 0.32]].forEach(([x0, x1, y0, y1, deep], i) => {
      [x0, x1] = [x0, x1].map(x => -0.68 + (x + 0.66) * 0.84);
      m.box({ x: [x0, x1], y: [y0, y1], z: [IN, IN + deep], bevel: 0.008, mat: card[i % 3], on: 'inner' });
      const x = (x0 + x1) / 2; m.paint({ p: rect(x - 0.025, y0 + 0.008, x + 0.025, y1 - 0.008).map(p => [...p, IN + deep]), n: [0, 0, 1], mat: tape });
    });
  });
}

function door(m, open) {
  const dx = open * 1.02, [a, b] = DOOR, z = W + 0.012 + 0.03 * Math.min(1, open * 8);
  m.part('door', () => m.move(at(dx, 0, 0), () => {
    m.ext({ pts: round(rect(a - 0.05, 0.46, b + 0.04, 2.2), 0.07), from: z, to: z + 0.03, bevel: 0.012, mat: white, over: 'shell', tag: 'door' });
    patch(m, a - 0.04, 1.0, b + 0.03, 1.22, z + 0.03, blue);
    m.box({ x: [a + 0.06, a + 0.1], y: [1.28, 1.5], z: [z + 0.03, z + 0.06], bevel: 0.01, mat: M.black, on: 'door' });
  }));
}

// ── Views ────────────────────────────────────────────────────────────────────
/** An electric van, as many delivery vans now are: a flat battery under the floor and a motor at the back wheels. No engine. */
function inside(m) {
  battery(m, { x: [-1.2, 0.95], y: [0.24, 0.46], z: [-0.66, 0.66], cells: 8, posts: false });
  axle(m, { x: RX, y: R, w: 0.7, r: 0.05 });
  motor(m, { from: [1.72, 0.42, 0], to: [1.15, 0.42, 0], r: 0.2, ribs: 4 });
  hoses(m, 'wires', [[[0.95, 0.42, 0.3], [1.1, 0.62, 0.28], [1.3, 0.64, 0.12]], [[0.95, 0.42, 0.42], [1.15, 0.7, 0.36], [1.45, 0.64, 0.1]], [[-1.2, 0.36, 0.3], [-1.6, 0.5, 0.4], [-2.3, 0.7, 0.7], [-2.56, 0.88, 0.9]]], 0.025);
  m.part('plug', () => { m.rod([-2.56, 0.9, 0.84], [-2.56, 0.9, 0.99], 0.1, M.steel, { n: 28, bevel: 0.015 }); m.rod([-2.56, 0.9, 0.99], [-2.56, 0.9, 1.01], 0.06, M.dark, { n: 24 }); });
}
const lamps = (s) => [s.tag, s.on].some(q => String(q).startsWith('lamp'));
export const views = {
  whole: { says: 'A delivery van brings parcels to people’s homes.' },
  parts: {
    says: 'The side door slides open. The parcels ride on the shelves inside.',
    shows: [
      { name: 'Side door', hue: 'orange', of: ['door'], at: [0.95, 1.75, 1.05], tells: 'It slides open to get parcels out.' },
      { name: 'Parcels', hue: 'amber', of: ['parcels'], at: [-0.35, 0.72, 0.9], put: [44, 103], tells: 'They are boxes for people.' },
      { name: 'Body', hue: 'blue', of: ['body'], at: [-1.2, 0.8, 0.99], tells: 'It keeps the parcels dry.' },
      { name: 'Wheels', hue: 'cyan', of: ['wheels'], at: [1.95, 0.1, 0.97], tells: 'They roll the van along.' },
      { name: 'Lights', hue: 'pink', of: [lamps], at: [-2.95, 0.81, 0.73], tells: 'They shine on the road at night.' },
    ],
  },
  inside: {
    says: 'This van runs on electricity. The battery feeds the motor, and the motor turns the back wheels.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Battery', hue: 'amber', of: ['battery'], at: [-0.3, 0.36, 0.68], tells: 'It holds the electricity.' },
      { name: 'Motor', hue: 'purple', of: ['motor'], at: [1.4, 0.48, 0.19], put: [84, 106], tells: 'It turns the back wheels.' },
      { name: 'Wires', hue: 'cyan', of: ['wires'], at: [-1.75, 0.56, 0.48], tells: 'They carry the electricity.' },
      { name: 'Plug', hue: 'orange', of: ['plug'], at: [-2.56, 0.9, 1.01], tells: 'It is where you charge the van.' },
      { name: 'Axle', hue: 'blue', of: ['axle'], at: [1.95, 0.38, 0.76], tells: 'It joins the two back wheels.' },
    ],
  },
};
