/** A box truck. Metres; it faces left. */
import { rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { wheel, cabOver, face, chassis } from '../../kit/parts.mjs';
import { Laid } from '../../kit/laid.mjs';
import { axle, engine, gearbox, seat, shaft, steering } from '../../kit/workings.mjs';
import { M } from '../../kit/materials.mjs';

export const view = { from: [-9, 4.6, 14], to: [0, 1.5, 0], fov: 24, size: 1000 };

/** `loop`: the wheels turn, one bolt at a time. */
export function build({ t = 0, loop } = {}) {
  const m = new Laid(), W = 1.1, cab = paint('#d9620f', 0.7), box = paint('#dfe4ea', 0.35);
  for (const x of [-1.95, 1.75]) wheel(m, { x, r: 0.48, z: W, side: -1 });
  chassis(m, -2.6, 3.0, 0.5, 0.78);
  m.part('box', () => { m.box({ x: [-1.05, 3.05], y: [0.78, 3.25], z: [-W - 0.05, W + 0.05], bevel: 0.05, mat: box }); m.marks([rect(-0.98, 1.2, 2.98, 1.62)], W + 0.05, cab); m.lines([rect(-0.96, 0.86, 2.96, 3.17).concat([[-0.96, 0.86]])], W + 0.05, 0.03, paint('#8a95a5')); m.marks([round(rect(0.45, 1.9, 1.55, 2.85), 0.06)], W + 0.05, paint('#b98246', 0.1)); m.marks([rect(0.93, 1.9, 1.07, 2.85)], W + 0.05, paint('#dcb27a', 0.1)); });
  cabOver(m, { F: -3.0, B: -1.12, lo: 0.55, hi: 2.45, w: W, belt: 1.45, mat: cab, arch: { x: -1.95, y: 0.48, r: 0.62 } });
  face(m, { F: -3.0, w: W, y0: 0.85, y1: 1.2, bumper: [0.42, 0.7], half: 0.55 });
  for (const x of [-1.95, 1.75]) wheel(m, { x, r: 0.48, z: W + 0.02, t, loop });
  return m;
}
export const motion = { seconds: 6, frames: 24, build: (t) => build({ t, loop: 30 }) };

// ── Views ────────────────────────────────────────────────────────────────────
/** The engine sits under the cab. Laid far to near. */
function inside(m) {
  const at0 = [[-0.7, 0.8, 1.0, 0.9], [0.4, 0.8, 1.3, 1.1], [1.85, 0.8, 0.95, 0.75], [-0.6, 1.72, 0.8, 0.6], [1.9, 1.57, 0.8, 0.9], [0.55, 1.92, 0.9, 0.7]];
  axle(m, { x: 1.75, y: 0.48, w: 0.85, r: 0.06 });
  shaft(m, [-0.7, 0.62, 0], [1.6, 0.5, 0], 0.05);
  for (const [x, y, w, h] of at0) m.part('load', () => { m.box({ x: [x, x + w], y: [y, y + h], z: [-0.4, 0.6], bevel: 0.03, mat: M.steel }); m.box({ x: [x + w * 0.42, x + w * 0.58], y: [y + 0.02, y + h - 0.02], z: [0.6, 0.62], mat: M.dark }); });
  gearbox(m, { x: [-1.4, -0.8], y: 0.66, r: 0.22 });
  engine(m, { x: [-2.5, -1.45], y: [0.42, 1.05], w: 0.55, n: 4 });
  seat(m, { x: -1.75, y: 1.2, z: [0.1, 0.75], s: 1.1 });
  steering(m, { at: [-2.25, 1.7, 0.42], foot: [-2.45, 0.7, 0.5], r: 0.22 });
}
export const views = {
  topics: ['delivery truck', 'delivery van', 'mail truck', 'box truck'],
  whole: { says: 'A delivery truck brings boxes to homes and stores.' },
  parts: {
    says: 'The driver sits in front. The big box behind keeps the packages dry.',
    shows: [
      { name: 'Cargo box', hue: 'blue', of: ['box'], at: [2.3, 2.4, 1.15], tells: 'It keeps the packages dry.' },
      { name: 'Cab', hue: 'purple', of: ['cab'], at: [-1.5, 1.2, 1.1], tells: 'It is where the driver sits.' },
      { name: 'Lights', hue: 'pink', of: ['lights'], at: [-3.05, 1.02, 0.83], tells: 'They light up the road.' },
      { name: 'Mirror', hue: 'amber', of: ['mirrors'], at: [-3.1, 1.95, 1.3], tells: 'It shows what is behind the truck.' },
      { name: 'Wheels', hue: 'cyan', of: ['wheels'], at: [1.75, 0.14, 1.12], tells: 'They roll along the road.' },
    ],
  },
  inside: {
    says: 'The engine turns a long shaft, and the shaft turns the back wheels.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Packages', hue: 'blue', of: ['load'], at: [1.1, 1.5, 0.62], tells: 'They are going to somebody’s home.' },
      { name: 'Seat', hue: 'pink', of: ['seats', 'steering'], at: [-1.75, 1.3, 0.76], tells: 'It is where the driver sits.' },
      { name: 'Engine', hue: 'amber', of: ['engine'], at: [-2.1, 0.7, 0.32], tells: 'It makes the truck go.' },
      { name: 'Gears', hue: 'purple', of: ['gears'], at: [-1.1, 0.66, 0.2], tells: 'They help it start and go faster.' },
      { name: 'Shaft', hue: 'cyan', of: ['shaft'], at: [0.5, 0.56, 0.05], tells: 'It turns the back axle.' },
      { name: 'Axle', hue: 'orange', of: ['axle'], at: [1.75, 0.48, 0.6], tells: 'It turns the back wheels.' },
    ],
  },
};
