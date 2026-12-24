/** A blue zip. Centimetres divided by two. */
import { at, mean, Model, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh } from '../../kit/shapes.mjs';

export const view = { from: [-1.0, 1.0, 9.4], to: [0, 0, 0], fov: 24, size: 780 }, ground = false;
const cloth = { color: '#1a5fb4', gloss: 0.08 }, brass = paint('#d0a02c', 0.85), pull = paint('#c4141e', 0.5);

export function build(t = 0) {
  const m = new Model(), S = 0.25 + 0.95 * Math.cos(2 * Math.PI * t), T = 1.8;
  // Above the slider the two sides part; below it their teeth are locked together.
  const open = (y) => { const d = Math.max(0, y - S - 0.1); return 0.075 + 0.36 * (d / (T - S)) ** 1.25 * Math.min(1, (T - S) / 1.3) + (d > 0 ? Math.min(0.05, d * 0.3) : 0); };
  m.part('cloth', () => { for (const s of [-1, 1]) { mesh(m, Array.from({ length: 41 }, (_, i) => { const y = T - (i / 40) * 2 * T; return [0, 0.3, 0.6, 0.85, 1].map(u => [s * (open(y) - 0.02 + 0.62 * u), y, 0.02 * Math.sin(y * 2 + u * 2)]); }), { mat: cloth, ring: false, tag: 'cloth' }); m.hose({ pts: Array.from({ length: 30 }, (_, i) => { const y = T - 0.03 - (i / 29) * (2 * T - 0.06); return [s * (open(y) + 0.5), y, 0.035]; }), r: 0.012, mat: paint('#8fb6e4', 0.1), over: 'cloth', noShadow: true, tag: 'stitch' }); } });
  m.part('teeth', () => { const n = 34; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const y = T - 0.1 - ((i + (s > 0 ? 0.5 : 0)) / n) * (2 * T - 0.25), o = open(y); m.box({ x: [s * (o - 0.02) - 0.085, s * (o - 0.02) + 0.085], y: [y - 0.026, y + 0.026], z: [0.02, 0.1], bevel: 0.01, mat: brass, over: ['cloth', 'stitch'], tag: 'tooth', noShadow: true }); } m.box({ x: [-0.16, 0.16], y: [-T + 0.02, -T + 0.14], z: [0.02, 0.12], bevel: 0.02, mat: brass, over: ['cloth', 'tooth'] }); });
  // It stands a little off the teeth, so it is painted after every tooth at every moment.
  m.part('slider', () => m.move(at(0, 0, 0.3), () => { const o = { over: ['cloth', 'tooth', 'stitch'] }; m.ext({ pts: [[-0.13, S - 0.26], [0.13, S - 0.26], [0.23, S + 0.1], [0.17, S + 0.2], [0, S + 0.12], [-0.17, S + 0.2], [-0.23, S + 0.1]], from: 0.03, to: 0.17, bevel: 0.03, mat: brass, ...o, tag: 'slider' }); m.box({ x: [-0.045, 0.045], y: [S - 0.14, S + 0.06], z: [0.17, 0.25], bevel: 0.02, mat: brass, over: [...o.over, 'slider'], tag: 'loop' }); m.ext({ pts: round([[-0.1, S - 0.78], [0.1, S - 0.78], [0.07, S - 0.02], [-0.07, S - 0.02]], 0.05), from: 0.2, to: 0.26, bevel: 0.018, mat: pull, over: [...o.over, 'slider', 'loop'] }); }));
  return m;
}
export const motion = { seconds: 4, frames: 24, build };

/** The wedge in the slider that pushes the teeth together or apart. */
function inside(m) {
  const S = 1.2;
  m.part('wedge', () => m.ext({ pts: round([[-0.09, S + 0.14], [0, S - 0.1], [0.09, S + 0.14]], 0.02), from: 0.3, to: 0.42, bevel: 0.015, mat: brass, over: 'tooth' }));
}
const side = (s) => (s.tag === 'tooth' ? Math.sign(mean(s.faces[0].p)[0]) : 0);

export const views = {
  topics: ['zipper', 'zippers', 'a zip', 'zips'],
  whole: { says: 'A zipper joins two pieces of cloth.' },
  parts: {
    says: 'Pull the tab up, and the teeth lock. Pull it down, and they let go.',
    shows: [
      { name: 'Pull tab', hue: 'pink', of: [(s) => s.part === 'slider' && s.over.includes('loop')], tells: 'It is the part you pull.', at: [0, 0.52, 0.56] },
      { name: 'Slider', hue: 'purple', of: ['slider'], tells: 'It pushes the teeth together.', at: [-0.11, 1.26, 0.44] },
      { name: 'Teeth', hue: 'amber', of: ['teeth'], tells: 'They hook onto each other.', at: [0.01, -1.67, 0.24] },
      { name: 'Cloth', hue: 'blue', of: ['cloth'], tells: 'It holds the teeth in a row.', at: [-0.4, 0.86, -0.12] },
    ],
  },
  inside: {
    says: 'A wedge hides in the slider. Going up, the slider squeezes the teeth together. Going down, the wedge splits them.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Wedge', hue: 'pink', of: ['wedge'], tells: 'It pushes the teeth apart.', at: [0, 1.27, 0.36] },
      { name: 'Left teeth', hue: 'cyan', of: [(s) => side(s) < 0], tells: 'They fit between the right teeth.', at: [-0.08, -1.51, 0.23] },
      { name: 'Right teeth', hue: 'orange', of: [(s) => side(s) > 0], tells: 'They fit between the left teeth.', at: [0.08, -1.56, 0.23] },
    ],
  },
};
