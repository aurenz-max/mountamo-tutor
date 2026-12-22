/** A farm tractor driving: its great back wheels turn. Metres; it faces left. */
import { Model, at, circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { glassDark, line, vents } from '../../kit/parts.mjs';

export const view = { from: [-8.4, 3.6, 10.8], to: [-0.05, 1.35, 0], fov: 28, size: 1000 };
const D = Math.PI / 180, red = paint('#c41a1f', 0.62, 0.25), rim = paint('#e6e9ee', 0.5, 0.2);
export const motion = { seconds: 6, frames: 24, build };

export function build(t = 0) {
  const m = new Model();
  m.time = t;
  for (const s of [-1, 1]) { tyre(m, { x: 1.05, r: 0.9, z: s > 0 ? 0.72 : -1.22, w: 0.5, side: s, lugs: 20, t, loop: 5 }); tyre(m, { x: -1.55, r: 0.56, z: s > 0 ? 0.62 : -0.98, w: 0.36, side: s, lugs: 16, t, loop: 6 }); }
  m.part('frame', () => {
    m.box({ x: [-2.0, 1.6], y: [0.6, 1.0], z: [-0.34, 0.34], bevel: 0.05, mat: M.frame });
    m.rod([-1.55, 0.56, -0.62], [-1.55, 0.56, 0.62], 0.09, M.frame, { n: 20 });
    m.rod([1.05, 0.9, -0.72], [1.05, 0.9, 0.72], 0.14, M.frame, { n: 24 });
    m.box({ x: [1.6, 2.05], y: [0.5, 0.66], z: [-0.3, 0.3], bevel: 0.03, mat: M.frame });
    for (const x of [-0.6, -0.09]) m.box({ x: [x, x + 0.04], y: [0.38, 1.0], z: [0.4, 0.7], bevel: 0.01, mat: M.frame });
    for (let i = 0; i < 3; i++) m.box({ x: [-0.55, -0.1], y: [0.42 + i * 0.24, 0.46 + i * 0.24], z: [0.42, 0.78], bevel: 0.01, mat: M.steel });
  });
  m.part('hood', () => {
    m.ext({ pts: round([[-2.25, 1.0], [-0.35, 1.0], [-0.35, 1.86], [-1.7, 1.74], [-2.2, 1.5]], [0.05, 0, 0, 0.3, 0.15]), from: -0.37, to: 0.37, bevel: 0.09, mat: red, crease: 20, tag: 'hood' });
    vents(m, -1.75, 1.12, -1.05, 1.5, 0.37, 7); line(m, [[-0.95, 1.05], [-0.95, 1.75]], 0.37);
    m.ext({ pts: round(rect(-0.26, 1.04, 0.26, 1.42), 0.05), axis: 'x', from: -2.27, to: -2.24, bevel: 0.01, mat: M.black, on: 'hood' });
    for (const z of [-0.15, 0.15]) m.rod([-2.27, 1.34, z], [-2.29, 1.34, z], 0.07, M.lamp, { n: 20, bevel: 0.006, on: 'hood' });
    m.rod([-0.75, 1.8, 0.28], [-0.75, 2.75, 0.28], 0.05, M.chrome, { n: 20 }); m.rod([-0.75, 1.95, 0.28], [-0.75, 2.4, 0.28], 0.075, M.dark, { n: 20, bevel: 0.015 });
  });
  const w = 0.66, y0 = 1.02, y1 = 2.72;
  m.part('cab', () => {
    m.ext({ pts: round([[-0.33, y0], [0.6, y0], [1.25, 1.75], [1.18, y1], [-0.2, y1]], [0.03, 0.1, 0.1, 0.08, 0.08]), from: -w, to: w, bevel: 0.04, mat: M.black, tag: 'cab' });
    for (const q of [[[-0.26, 1.2], [0.42, 1.2], [0.42, 2.6], [-0.14, 2.6]], [[0.52, 1.85], [1.14, 1.85], [1.1, 2.6], [0.52, 2.6]]]) m.ext({ pts: round(q, 0.06), from: w, to: w + 0.008, mat: glassDark, on: 'cab' });
    m.move(at(-0.33, y0, 0, Math.atan2(1.7, 0.13) / D - 90), () => m.ext({ pts: round(rect(-0.56, 0.75, 0.56, 1.6), 0.06), axis: 'x', from: -0.012, to: -0.003, mat: glassDark, on: 'cab' }));
    m.ext({ pts: round(rect(-0.4, -0.78, 1.36, 0.78), 0.14), axis: 'y', from: y1, to: y1 + 0.13, bevel: 0.05, mat: red });
    m.rod([1.1, y1 + 0.13, 0.5], [1.1, y1 + 0.28, 0.5], 0.05, M.amber, { bevel: 0.015 });
  });
  // Two halves, since the child sees the top of the front half (over the tyre) and the underside of the back half (behind it).
  m.part('fenders', () => {
    for (const [a, b, side] of [[-1.18, -0.68, -1], [0.68, 1.2, 1]]) for (const [q0, q1, front] of [[90, 152.4, true], [18, 90, false]]) {
      const arc = (r) => Array.from({ length: 9 }, (_, i) => { const q = (q0 + (i * (q1 - q0)) / 8) * D; return [1.05 + r * Math.cos(q), 0.9 + r * Math.sin(q)]; });
      m.ext({ pts: [...arc(1.06), ...arc(1.0).reverse()], from: a, to: b, mat: red, convex: false, crease: 40, ...(front && side > 0 && { over: 'tyre1.051' }) });
    }
  });
  return m;
}

/** A field tyre with bars that bite the soil. The bars and the holes in the rim go round. */
function tyre(m, { x, r, z, w, side, lugs, t, loop }) {
  const step = 360 / lugs, deg = ((t * loop * 2) % 1) * step;
  m.part('wheels', () => m.move(at(x, r), () => {
    m.ext({ pts: circle(r - 0.05, 48), from: z, to: z + w, bevel: 0.07, mat: M.rubber, crease: 60, tag: `tyre${x}${side}` });
    for (let i = 0; i < lugs; i++) m.move(at(0, 0, 0, i * step + deg), () => m.ext({ pts: [[r - 0.09, -0.05], [r, -0.035], [r, 0.035], [r - 0.09, 0.05]], from: z + 0.03, to: z + w - 0.03 + 0.02, bevel: 0.012, mat: M.rubber, loop: loop * 2, noShadow: true, tag: `tyre${x}${side}` }));
    if (side < 0) return;
    const f = z + w;
    m.ext({ pts: circle(r * 0.62, 44), from: f, to: f + 0.015, bevel: 0.008, mat: rim });
    m.ext({ pts: circle(r * 0.5, 40), from: f + 0.015, to: f + 0.02, mat: M.dark });
    m.ext({ pts: circle(r * 0.44, 40), from: f + 0.02, to: f + 0.035, bevel: 0.012, mat: rim });
    m.ext({ pts: circle(r * 0.17, 28), from: f + 0.035, to: f + 0.1, bevel: 0.025, mat: red });
    for (let i = 0; i < lugs; i += 2) { const a = (i + ((t * loop) % 1) * 2) * step * D; m.ext({ pts: circle(r * 0.035, 12, r * 0.32 * Math.cos(a), r * 0.32 * Math.sin(a)), from: f + 0.035, to: f + 0.038, mat: M.gap, loop }); }
  }));
}
