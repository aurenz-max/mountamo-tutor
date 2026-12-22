/** A thick blue book standing up. Decimetres. */
import { Model, at, rect, round, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh } from '../../kit/shapes.mjs';

export const view = { from: [-3.2, 5.8, 7], to: [0, 1.12, 0], fov: 22, size: 1000 };
const cover = paint('#1558a8', 0.4), gold = { color: '#dba520', metal: 0.6, gloss: 0.7 }, page = paint('#e6dcc0', 0.05);

export function build() {
  const m = new Model(), W = 1.6, H = 2.2, T = 0.52;
  m.move(at(-0.72, 0, 0.35).multiply(turnY(-8)), () => {
    m.part('back', () => m.box({ x: [0, W], y: [0, H], z: [-T, -T + 0.07], bevel: 0.02, mat: cover, tag: 'back' }));
    m.part('pages', () => {
      m.box({ x: [0.05, W - 0.1], y: [0.05, H - 0.04], z: [-T + 0.07, -0.07], mat: page, over: 'back', tag: 'pages' });
      for (let i = 1; i < 15; i++) { const z = -T + 0.07 + (i / 15) * (T - 0.14); m.paint({ p: [[0.05, H - 0.04, z], [W - 0.1, H - 0.04, z]], n: [0, 1, 0], mat: paint('#a89c7c'), width: 0.007, opacity: 0.7 }); }
    });
    // The spine is a rounded strip that joins the two boards.
    m.part('spine', () => {
      const arc = Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * Math.PI; return [-0.13 * Math.sin(a), -T / 2 + (T / 2) * Math.cos(a)]; });
      mesh(m, [0, 0.02, 0.5, 1, 1.5, H - 0.02, H].map(y => arc.map(([x, z]) => [x + 0.01, y, z])), { mat: cover, ring: false, over: ['pages', 'back'], tag: 'spine' });
    });
    m.part('front', () => {
      m.box({ x: [0, W], y: [0, H], z: [-0.07, 0], bevel: 0.02, mat: cover, over: ['pages', 'spine', 'back'], tag: 'front' });
      const on = (pts, mat, width) => m.paint({ p: pts.map(([x, y]) => [x, y, 0]), n: [0, 0, 1], mat, width });
      on([[0.13, 0.03], [0.13, H - 0.03]], paint('#0a2a57'), 0.03);
      const frame = round(rect(0.27, 0.14, W - 0.13, H - 0.14), 0.08); on([...frame, frame[0]], gold, 0.028);
      const c = [0.87, 1.25]; on(Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.18 : 0.44; return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]; }), gold);
      for (const [y, l] of [[0.52, 0.36], [0.36, 0.24]]) on(rect(c[0] - l, y - 0.03, c[0] + l, y + 0.03), gold);
    });
  });
  return m;
}
