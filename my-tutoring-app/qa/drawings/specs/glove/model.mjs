/** A red knitted glove. Decimetres. */
import { Model, at, rad } from '../../kit/solids.mjs';
import { smooth, tube, cushion } from '../../kit/shapes.mjs';

export const view = { from: [-1.2, 2.0, 9], to: [0.05, 0.05, 0], fov: 21, size: 800 }, ground = false;
const wool = { color: '#b01324', gloss: 0.05 }, cuffMat = { color: '#d5dbe3', gloss: 0.05 };

export function build() {
  const m = new Model();
  m.move(at(0, 0, 0, -6), () => {
    const o = { n: 22, up: [0, 0, 1], flat: 0.8 };
    // Four fingers, a palm and a thumb, drawn so the palm covers where they join.
    m.part('fingers', () => [[-0.52, 0.98, -10, 0.17], [-0.18, 1.2, -3, 0.18], [0.17, 1.13, 3, 0.18], [0.5, 0.86, 10, 0.16]].forEach(([x, l, deg, r], i) => { const d = Math.sin(rad(deg)); tube(m, Array.from({ length: 12 }, (_, k) => { const u = k / 11; return [x + d * l * u * 1.15, 0.12 + l * u, 0.06 * Math.sin(u * 2)]; }), (u) => r * (1 - 0.08 * u), wool, { ...o, tag: `f${i}` }); }));
    m.part('thumb', () => tube(m, smooth([[0.35, -0.5, 0.08], [0.78, -0.22, 0.14], [1.02, 0.14, 0.14]], 12), (u) => 0.23 - 0.05 * u, wool, { ...o, tag: 'thumb' }));
    m.part('palm', () => cushion(m, { x: [-0.71, 0.69], y: [-0.98, 0.42], z: [-0.2, 0.24], sq: 3, edge: 4, mat: wool, n: 48, rows: 24, over: ['f0', 'f1', 'f2', 'f3', 'thumb'], tag: 'palm', shape: ([x, y, z]) => [x * (1 - 0.14 * Math.max(0, -y - 0.2)), y, z] }));
    // Knit stitches: rows of small Vs.
    m.part('knit', () => { for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) { const x = -0.52 + c * 0.13, y = -0.78 + r * 0.125, z = 0.235 - 0.09 * Math.abs(x / 0.6) ** 4; m.hose({ pts: [[x - 0.045, y + 0.06, z], [x, y, z + 0.012], [x + 0.045, y + 0.06, z]], r: 0.016, mat: { color: '#c92a3a', gloss: 0.03 }, over: 'palm', noShadow: true }); } });
    m.part('cuff', () => { for (let i = 0; i < 15; i++) { const a = (i / 14) * Math.PI; tube(m, [[-0.6 * Math.cos(a), -1.52, 0.24 * Math.sin(a)], [-0.6 * Math.cos(a), -1.2, 0.25 * Math.sin(a)], [-0.6 * Math.cos(a), -0.86, 0.24 * Math.sin(a)]], 0.078, cuffMat, { n: 12, over: ['palm', 'thumb'], tag: 'cuff' }); } });
  });
  return m;
}

export const views = {
  topics: ['a glove', 'gloves'],
  whole: { says: 'A glove keeps your hand warm.' },
  parts: {
    says: 'Each finger has its own place. The thumb has one too.',
    shows: [
      { name: 'Fingers', hue: 'cyan', of: ['fingers'], tells: 'They keep four fingers warm.', at: [0.26, 0.59, 0.07] },
      { name: 'Thumb', hue: 'pink', of: ['thumb'], tells: 'It lets you pick things up.', at: [0.88, -0.19, 0.13] },
      { name: 'Palm', hue: 'blue', of: ['palm', 'knit'], tells: 'It covers the flat of your hand.', at: [-0.01, -0.16, 0.21] },
      { name: 'Cuff', hue: 'amber', of: ['cuff'], tells: 'It hugs your wrist so snow stays out.', at: [-0.4, -1.2, 0.11] },
    ],
  },
};
