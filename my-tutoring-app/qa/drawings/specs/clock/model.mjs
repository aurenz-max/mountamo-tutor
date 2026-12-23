/** A red alarm clock. Decimetres divided by two. */
import { Model, at, circle, turnX, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.8, 1.9, 8.6], to: [0, 1.32, 0], fov: 23, size: 850 };
const red = paint('#bf1420', 0.75), steel = paint('#a5b0bd', 0.85), face = paint('#e2e4e6', 0.3), ink = paint('#1b222d', 0.2);

export function build(t = 0) {
  const m = new Model(), Y = 1.2, R = 1.0;
  m.part('legs', () => { for (const s of [-1, 1]) for (const z of [-0.2, 0.2]) m.hose({ pts: [[s * 0.5, 0.42, z * 0.6], [s * 0.72, 0.06, z]], r: 0.055, mat: steel, tag: 'leg' }); });
  m.part('bells', () => { for (const s of [-1, 1]) m.move(at(s * 0.5, Y + 0.92, 0, s * -28), () => { m.rod([0, -0.1, 0], [0, 0.2, 0], 0.04, steel, { tag: 'post' }); turned(m, smooth([[0.36, 0.12], [0.35, 0.2], [0.26, 0.36], [0.1, 0.44], [0.001, 0.45]], 22), { n: 48, mat: steel, over: ['post', 'hammer'], tag: 'bell' }); m.ball({ at: [0, 0.47, 0], r: 0.045, mat: steel, over: 'bell' }); }); m.rod([0, Y + 0.9, 0], [0, Y + 1.26, 0], 0.03, steel, { tag: 'hammer' }); m.box({ x: [-0.1, 0.1], y: [Y + 1.22, Y + 1.36], z: [-0.05, 0.05], bevel: 0.02, mat: steel, over: ['hammer', 'bell'], tag: 'hammer' }); });
  m.move(at(0, Y, 0).multiply(turnX(90)), () => {
    const o = ['leg', 'post', 'hammer', 'bell'];
    m.part('case', () => { turned(m, smooth([[0.7, -0.34], [0.9, -0.3], [R, -0.14], [R, 0.2], [0.96, 0.3], [0.88, 0.3], [0.85, 0.22]], 34), { n: 84, mat: red, over: o, tag: 'case' }); });
    const flat = (p, h, mat, tag, over) => m.keep({ faces: p.map(q => ({ kind: 'cap', holes: [], n: m.dir([0, 1, 0]), p: q.map(([x, y]) => m.point([x, h, -y])) })), mat, tag, over: [...o, 'case', ...over], noShadow: true });
    m.part('face', () => { flat([circle(0.87, 72)], 0.225, face, 'face', []); const box = (a, r0, r1, w) => [[r0, -w], [r1, -w], [r1, w], [r0, w]].map(([r, d]) => [r * Math.sin(a) + d * Math.cos(a), r * Math.cos(a) - d * Math.sin(a)]).reverse(); flat(Array.from({ length: 60 }, (_, i) => i).filter(i => i % 5).map(i => box((i / 60) * 2 * Math.PI, 0.78, 0.82, 0.006)), 0.228, ink, 'marks', ['face']); flat(Array.from({ length: 12 }, (_, i) => box((i / 12) * 2 * Math.PI, i % 3 ? 0.7 : 0.62, 0.82, i % 3 ? 0.018 : 0.032)), 0.228, ink, 'hours', ['face']);
      // The hands show ten past ten, and the red one ticks once round.
      const hand = (a, L, w, h, mat, tag, over) => m.move(turnY(-a), () => m.ext({ pts: [[-w, -0.12], [w, -0.12], [w * 0.8, L * 0.8], [0, L], [-w * 0.8, L * 0.8]].map(([x, y]) => [x, y]), axis: 'y', from: h, to: h + 0.02, mat, tag, over: [...o, 'case', 'face', 'marks', 'hours', ...over] })), tick = Math.floor(t * 12 + 1e-6) + Math.min(1, ((t * 12 + 1e-6) % 1) * 3) - 1;
      hand(305, 0.42, 0.042, 0.24, ink, 'h1', []); hand(60, 0.64, 0.032, 0.27, ink, 'h2', ['h1']); hand(180 + tick * 30, 0.7, 0.012, 0.3, paint('#d01a26', 0.4), 'h3', ['h1', 'h2']); m.lathe({ line: [[0.06, 0.3], [0.06, 0.34], [0.03, 0.36]], n: 24, mat: steel, over: [...o, 'case', 'face', 'marks', 'hours', 'h1', 'h2', 'h3'] }); });
  });
  return m;
}
export const motion = { seconds: 12, frames: 36, build };
