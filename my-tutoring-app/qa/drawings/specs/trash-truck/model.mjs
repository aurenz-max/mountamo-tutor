/** A front loading trash truck: its arms lift a dumpster over the cab and empty it into the hopper. Metres; it faces left. */
import { Model, at, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { cabOver, chassis, dice, face, line, lump, patch, pin, ram, through, wheel } from '../../kit/parts.mjs';
import { engine, hoses, pump, without } from '../../kit/workings.mjs';

export const view = { from: [-13.5, 5.6, 16.5], to: [0.3, 2.5, 0], fov: 33, size: 1050 };
const white = paint('#dfe6ee', 0.6, 0.2), green = paint('#12824a', 0.5, 0.35), rib = paint('#0d6a3b', 0.5, 0.35), bin = paint('#1d5fa8', 0.45, 0.25), binRib = paint('#174f8d', 0.45, 0.25), lid = paint('#1b2230', 0.35), arm = paint('#e8a40c', 0.5, 0.2);
const BAGS = [paint('#23262e', 0.75), paint('#e8ecf0', 0.5), paint('#2f3b52', 0.75), paint('#b98a55', 0.1)];
const D = Math.PI / 180, P = [-0.75, 1.2], END = [-3.05, -0.2];
const armOf = (t) => through(t, [[0.08, 10], [0.4, -112], [0.6, -112], [0.92, 10]]);
/** The dumpster stays level on the way up and turns over at the top. */
const binOf = (a) => (a > -62 ? 0 : (-150 * (-62 - a)) / 50);
export const motion = { seconds: 11, frames: 88, build };

export function build(t = 0.27) {
  const m = new Model(), a = armOf(t), turned = binOf(a);
  m.time = t;
  chassis(m, -2.9, 5.2);
  for (const side of [-1, 1]) { wheel(m, { x: -2.2, z: 1.12, side, width: 0.32 }); for (const x of [3.0, 4.15]) wheel(m, { x, z: 1.18, side, width: 0.55, dual: true }); }
  cabOver(m, { F: -3.2, B: -1.35, lo: 0.72, hi: 2.72, w: 1.08, belt: 1.7, mat: white, trim: green, arch: { x: -2.2, y: 0.5, r: 0.62 } });
  face(m, { F: -3.2, w: 1.08, y0: 0.98, y1: 1.42, bumper: [0.5, 0.86] });
  box(m);
  arms(m, a, turned, t);
  return m;
}

function box(m) {
  const W = 1.18;
  m.part('hopper', () => {
    m.box({ x: [-0.45, 1.6], y: [1.06, 1.2], z: [-W, W], bevel: 0.02, mat: rib });
    m.box({ x: [-0.45, 1.6], y: [1.2, 2.95], z: [-W, -W + 0.06], mat: green });
    m.box({ x: [-0.45, -0.37], y: [1.2, 2.95], z: [-W + 0.06, W - 0.06], bevel: 0.015, mat: green });
    m.box({ x: [-0.45, 1.6], y: [1.2, 2.95], z: [W - 0.06, W], bevel: 0.015, mat: green, tag: 'near-wall' });
    for (const x of [-0.42, 0.5, 1.42]) m.box({ x: [x, x + 0.12], y: [1.22, 2.86], z: [W, W + 0.07], bevel: 0.02, mat: rib });
    m.box({ x: [-0.47, 1.6], y: [2.86, 2.99], z: [W, W + 0.08], bevel: 0.02, mat: rib });
  });
  m.part('body', () => {
    m.ext({ pts: round([[-W, 1.06], [W, 1.06], [W + 0.04, 2.0], [W, 3.2], [W - 0.25, 3.4], [-W + 0.25, 3.4], [-W, 3.2], [-W - 0.04, 2.0]], [0, 0, 0.6, 0.15, 0.15, 0.15, 0.15, 0.6]), axis: 'x', from: 1.6, to: 5.0, bevel: 0.04, mat: green, crease: 40 });
    for (let i = 0; i < 5; i++) { const x = 1.66 + i * 0.79; m.box({ x: [x, x + 0.1], y: [1.1, 3.12], z: [W + 0.03, W + 0.1], bevel: 0.025, mat: rib }); }
    m.box({ x: [5.0, 5.5], y: [1.1, 3.35], z: [-W, W], bevel: 0.12, mat: rib });
    m.box({ x: [1.7, 5.4], y: [1.0, 1.1], z: [W + 0.0, W + 0.1], bevel: 0.02, mat: rib });
    // A sign with the recycling arrows' three sides would be small here; a plain white band is what reads.
    for (let i = 0; i < 4; i++) m.box({ x: [1.8 + i * 0.79, 2.41 + i * 0.79], y: [2.1, 2.3], z: [W + 0.03, W + 0.05], bevel: 0.006, mat: white });
  });
  m.part('lights', () => { m.box({ x: [5.5, 5.53], y: [1.2, 1.5], z: [0.8, 1.05], mat: M.red }); m.rod([-1.6, 2.72, 0.5], [-1.6, 2.86, 0.5], 0.09, M.amber, { bevel: 0.03 }); });
}

function arms(m, a, turned, t) {
  m.move(at(P[0], P[1], 0, a), () => {
    m.part('arms', () => {
      for (const z of [-1.4, 1.28]) m.ext({ pts: round([[-0.16, -0.16], [0.16, -0.16], [0.1, 1.9], [-0.25, 2.17], [-2.85, 2.13], [-3.17, 1.8], [-3.17, -0.32], [-2.93, -0.32], [-2.93, 1.65], [-2.72, 1.88], [-0.5, 1.92], [-0.14, 1.65]], [0.1, 0.1, 0.3, 0.3, 0.3, 0.3, 0.1, 0.1, 0.2, 0.2, 0.2, 0.2]), from: z, to: z + 0.12, bevel: 0.02, mat: arm, convex: false, crease: 30 });
      pin(m, 0, 0, 0.12, 1.4); pin(m, ...END, 0.09, 1.4);
    });
  });
  const c = Math.cos(a * D), s = Math.sin(a * D), hinge = [P[0] + END[0] * c - END[1] * s, P[1] + END[0] * s + END[1] * c], lug = [-0.02, 1.2], held = [P[0] + lug[0] * c - lug[1] * s, P[1] + lug[0] * s + lug[1] * c];
  m.part('arms', () => { for (const z of [-1.52, 1.52]) ram(m, [0.95, 0.95], held, z, 0.075, 0.95, M.graphite); });
  m.move(at(...hinge, 0, turned), () => {
    m.part('forks', () => { for (const z of [-1.24, 1.14]) m.box({ x: [-1.45, 0.1], y: [-0.08, 0.08], z: [z, z + 0.1], bevel: 0.02, mat: arm }); });
    const W = 0.98, shell = [[-1.42, -0.42], [-0.18, -0.42], [-0.1, 0.62], [-1.62, 0.82]];
    m.part('dumpster', () => {
      m.ext({ pts: shell, from: -W, to: -W + 0.05, mat: bin });
      m.ext({ pts: [[-1.42, -0.42], [-0.18, -0.42], [-0.18, -0.36], [-1.42, -0.36]], from: -W + 0.05, to: W - 0.05, mat: bin });
      m.ext({ pts: [[-1.42, -0.42], [-1.37, -0.42], [-1.57, 0.81], [-1.62, 0.82]], from: -W, to: W, bevel: 0.01, mat: bin });
      m.ext({ pts: [[-0.23, -0.42], [-0.18, -0.42], [-0.1, 0.62], [-0.15, 0.63]], from: -W, to: W, bevel: 0.01, mat: bin });
      m.ext({ pts: shell, from: W - 0.05, to: W, bevel: 0.01, mat: bin, tag: 'bin-side' });
      for (const x of [-1.2, -0.82, -0.44]) m.box({ x: [x, x + 0.09], y: [0.14, 0.66], z: [W, W + 0.05], bevel: 0.02, mat: binRib });
      m.box({ x: [-1.46, -0.14], y: [-0.13, 0.13], z: [W, W + 0.14], bevel: 0.03, mat: binRib });
      m.box({ x: [-1.46, -0.14], y: [-0.13, 0.13], z: [-W - 0.14, -W], bevel: 0.03, mat: binRib });
    });
    // The lid hangs from the edge away from the truck once the dumpster is upside down.
    m.part('lid', () => m.move(at(-1.62, 0.83, 0, turned < -90 ? -90 - turned - 8 * 0 : -7.6), () => { for (const [z0, z1] of [[-W - 0.03, -0.02], [0.02, W + 0.03]]) m.box({ x: [0, 1.56], y: [0, 0.05], z: [z0, z1], bevel: 0.015, mat: lid }); }));
  });
  // The trash: in the dumpster until it turns over, then down into the hopper.
  const rnd = dice(23);
  m.part('trash', () => {
    for (let i = 0; i < 16; i++) {
      const go = 0.395 + i * 0.006, fall = Math.max(0, Math.min(1, (t - go) / 0.06)), q = turned * D, x = -0.45 - (i % 4) * 0.27, y = -0.1 + Math.floor(i / 4) * 0.17, z = (rnd() - 0.5) * 1.4, r = 0.15 + rnd() * 0.09;
      const from = [hinge[0] + x * Math.cos(q) - y * Math.sin(q), hinge[1] + x * Math.sin(q) + y * Math.cos(q)], to = [0.1 + rnd() * 0.95, 1.9 + rnd() * 0.5];
      lump(m, [from[0] + (to[0] - from[0]) * fall, from[1] + (to[1] - from[1]) * fall ** 1.6, z], r, i, BAGS, turned + fall * 120, { loose: true, when: [0.36, 0.9] });
    }
  });
}

// ── Views ────────────────────────────────────────────────────────────────────
/** A steel wall in the hopper slides back and squashes the trash into the box behind it. The same oil lifts the arms. */
function inside(m) {
  engine(m, { x: [-2.95, -1.7], y: [0.8, 1.46], w: 0.72, n: 6 });
  pump(m, { x: [-1.3, -0.85], y: 1.0, r: 0.18 });
  hoses(m, 'pump', [-1, 1].map(s => [[-0.9, 1.0, 0], [-0.3, 0.85, s * 0.7], [0.4, 0.8, s * 1.3], [0.9, 0.92, s * 1.5]]), 0.04);
  hoses(m, 'pump', [[[-0.9, 1.05, 0.1], [-0.6, 1.3, 0.3], [-0.45, 1.7, 0.45], [-0.25, 1.85, 0.5]]], 0.04);
  for (const z of [-0.5, 0.5]) ram(m, [-0.3, 1.9], [1.05, 1.9], z, 0.1, 0.72, M.graphite);
  m.part('wall', () => { m.box({ x: [1.12, 1.24], y: [1.24, 2.8], z: [-1.06, 1.06], bevel: 0.03, mat: M.steel }); for (const z of [-0.6, 0.48]) m.box({ x: [1.04, 1.12], y: [1.3, 2.74], z: [z, z + 0.12], bevel: 0.02, mat: M.dark }); });
  const rnd = dice(31);
  m.part('squashed', () => { for (let i = 0; i < 70; i++) { const r = 0.2 + rnd() * 0.14; lump(m, [1.75 + rnd() * 3.0, 1.42 + rnd() * 1.4, (rnd() - 0.5) * 1.7], r, i, BAGS, 0, { noShadow: true }); } });
}
export const views = {
  whole: { says: 'A trash truck picks up trash and takes it away.' },
  parts: {
    says: 'The arms lift the dumpster over the cab. The trash drops into the hopper.',
    build: () => without(build(), 'trash'),
    plain: (s) => !!s.ram,
    shows: [
      { name: 'Dumpster', hue: 'purple', of: ['dumpster', 'lid'], tells: 'It is a big bin for trash.' },
      { name: 'Arms', hue: 'orange', of: ['arms', 'forks'], tells: 'They lift the dumpster up and over.' },
      { name: 'Cab', hue: 'blue', of: ['cab', 'grille'], at: [-2.25, 1.35, 1.1], tells: 'It is where the driver sits.' },
      { name: 'Hopper', hue: 'pink', of: ['hopper'], at: [-0.2, 1.75, 1.18], tells: 'It catches the trash as it falls.' },
      { name: 'Trash box', hue: 'amber', of: ['body'], at: [3.6, 2.7, 1.24], tells: 'It holds all the squashed trash.' },
      { name: 'Wheels', hue: 'cyan', of: ['wheels'], at: [3.0, 0.85, 1.18], tells: 'They roll the heavy truck along.' },
    ],
  },
  inside: {
    says: 'A sliding wall squashes the trash into the back, so that much more fits in.',
    build: () => { const m = build(); inside(m); return without(m, 'trash'); },
    shows: [
      { name: 'Engine', hue: 'amber', of: ['engine'], at: [-2.3, 1.3, 0.36], tells: 'It makes the power.' },
      { name: 'Oil pump', hue: 'pink', of: ['pump'], at: [-1.02, 1.02, 0.18], tells: 'It pushes oil to the rams.' },
      { name: 'Ram', hue: 'blue', of: [(s) => !!s.ram], at: [0.15, 1.92, 0.6], tells: 'It gets longer and pushes.' },
      { name: 'Sliding wall', hue: 'purple', of: ['wall'], at: [1.18, 2.4, 1.06], tells: 'It squashes the trash.' },
      { name: 'Trash', hue: 'cyan', of: ['squashed'], at: [3.4, 2.1, 0.95], tells: 'It is packed in very tight.' },
    ],
  },
};
{ const a = armOf(0.27) * D, on = (x, y, z) => [P[0] + x * Math.cos(a) - y * Math.sin(a), P[1] + x * Math.sin(a) + y * Math.cos(a), z], [x, y] = on(...END, 0); // where the arms are in the drawing
  views.parts.shows[0].at = [x - 0.75, y + 0.95, 1.0]; views.parts.shows[1].at = on(-1.6, 2.02, 1.4); }
