/** A cement mixer truck with its drum turning. Metres; it faces left. */
import { Model, at, circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { cabOver, chassis, face, wheel } from '../../kit/parts.mjs';

export const view = { from: [-12.5, 5.0, 15.5], to: [0.45, 1.95, 0], fov: 30, size: 1000 };
const D = Math.PI / 180, white = paint('#e4eaf1', 0.6, 0.2), blue = paint('#1f63c6', 0.6, 0.25), shell = paint('#dfe5ec', 0.5, 0.2), TILT = 11, STARTS = 3;
/** The drum's outline: distance along its axis and radius there. */
const LINE = [[0, 0.72], [0.35, 0.98], [1.15, 1.2], [2.05, 1.24], [2.9, 0.98], [3.75, 0.62], [4.05, 0.56]];
const wide = (l) => { const i = Math.max(1, LINE.findIndex(p => p[0] >= l)), [a, r] = LINE[i - 1], [b, q] = LINE[i]; return r + (q - r) * ((l - a) / (b - a)); };
export const motion = { seconds: 5, frames: 24, turn: 7.6, build };

export function build(t = 0) {
  const m = new Model();
  m.time = t;
  chassis(m, -2.9, 4.6);
  for (const side of [-1, 1]) { wheel(m, { x: -2.35, z: 1.12, side, width: 0.32 }); for (const x of [2.1, 3.3]) wheel(m, { x, z: 1.18, side, width: 0.55, dual: true }); }
  cabOver(m, { F: -3.4, B: -1.5, lo: 0.72, hi: 2.75, w: 1.1, belt: 1.72, mat: blue, trim: white, arch: { x: -2.35, y: 0.5, r: 0.62 } });
  face(m, { F: -3.4, w: 1.1, y0: 0.98, y1: 1.44, bumper: [0.5, 0.86] });
  m.part('frame', () => {
    m.box({ x: [-1.3, -0.75], y: [1.04, 2.3], z: [-0.62, 0.62], bevel: 0.04, mat: M.graphite });
    m.rod([-1.05, 2.42, 0.75], [-1.05, 2.42, -0.75], 0.3, blue, { n: 36, bevel: 0.05 });
    for (const [a, b] of [[-1.2, -0.62], [0.62, 1.22]]) m.ext({ pts: [[1.42, 0.95], [1.55, 1.18], [3.85, 1.18], [3.98, 0.95], [3.92, 0.92], [3.8, 1.11], [1.6, 1.11], [1.48, 0.92]], from: a, to: b, bevel: 0.015, mat: blue, convex: false, crease: 40 });
    m.box({ x: [-0.6, 0.9], y: [0.62, 1.0], z: [0.6, 1.12], bevel: 0.04, r: 0.06, mat: M.steel });
    // The frame that carries the drum's mouth.
    for (const z of [-0.72, 0.62]) m.ext({ pts: round([[3.35, 1.04], [3.6, 1.04], [3.75, 2.4], [3.55, 2.4]], 0.04), from: z, to: z + 0.1, bevel: 0.02, mat: blue });
    m.box({ x: [3.5, 4.55], y: [1.04, 1.12], z: [-0.7, 0.7], bevel: 0.02, mat: blue });
  });
  drum(m, t);
  m.part('chute', () => {
    m.ext({ pts: round([[-0.42, 0], [0.42, 0], [0.62, 0.6], [0.55, 0.6], [0.36, 0.06], [-0.36, 0.06], [-0.55, 0.6], [-0.62, 0.6]], 0.02).map(p => [p[0], p[1] + 2.55]), axis: 'x', from: 3.85, to: 4.5, mat: M.steel, convex: false });
    m.move(at(4.25, 2.35, 0, -48), () => m.ext({ pts: round([[-0.24, 0], [0.24, 0], [0.3, 0.2], [0.26, 0.2], [0.2, 0.04], [-0.2, 0.04], [-0.26, 0.2], [-0.3, 0.2]], 0.02), axis: 'x', from: 0, to: 1.7, mat: blue, convex: false }));
    for (let i = 0; i < 6; i++) m.box({ x: [4.5, 4.55], y: [1.2 + i * 0.26, 1.24 + i * 0.26], z: [0.42, 0.78], mat: M.steel });
  });
  return m;
}

function drum(m, t) {
  m.move(at(-0.6, 1.72, 0, TILT), () => {
    m.part('drum', () => {
      m.move(at(0, 0, 0, -90), () => m.lathe({ line: LINE.map(([l, r]) => [r, l]), n: 40, mat: shell, tag: 'drum' }));
      // Raised spiral bands: they are what shows that it turns.
      const N = 26, L = LINE.at(-1)[0] - 0.12, spin = t * (360 / STARTS);
      for (let k = 0; k < STARTS; k++) {
        const quads = [], spot = (l, a) => { const r = wide(l) + 0.03; return m.point([l, r * Math.cos(a), r * Math.sin(a)]); };
        for (let i = 0; i < N; i++) {
          const l0 = 0.06 + (i / N) * L, l1 = 0.06 + ((i + 1) / N) * L, a = (l) => (spin + k * (360 / STARTS)) * D + l * 1.55, w = 0.3;
          const p = [spot(l0, a(l0)), spot(l1, a(l1)), spot(l1, a(l1) + w), spot(l0, a(l0) + w)], mid = a((l0 + l1) / 2) + w / 2, slope = (wide(l1) - wide(l0)) / (l1 - l0), n = m.dir([-slope, Math.cos(mid), Math.sin(mid)]);
          quads.push({ p, n });
        }
        m.keep({ faces: quads.map(q => ({ kind: 'side', quads: [q], p: q.p, n: q.n })), mat: blue, over: 'drum', noShadow: true, unshaded: true });
      }
    });
  });
}
