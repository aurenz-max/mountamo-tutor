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

/** Pages are folded into small bundles, sewn through their folds and glued to a strip along the spine. */
function inside(m) {
  const H = 2.2, T = 0.52, white2 = paint('#e8edf5', 0.1);
  m.move(at(-0.72, 0, 0.35).multiply(turnY(-8)), () => {
    m.part('bundles', () => { for (let i = 0; i < 5; i++) { const z = -T + 0.1 + i * 0.067; m.ext({ pts: round([[0.05, -z - 0.054], [1.5, -z - 0.054], [1.5, -z], [0.05, -z]], [0.026, 0, 0, 0.026]), axis: 'y', from: 0.05, to: H - 0.05, mat: page, tag: `bundle${i}`, over: Array.from({ length: i }, (_, k) => `bundle${k}`) }); } });
    const all = Array.from({ length: 5 }, (_, k) => `bundle${k}`);
    m.part('glue', () => m.box({ x: [-0.01, 0.04], y: [0.05, H - 0.05], z: [-T + 0.09, -0.09], mat: white2, over: all, tag: 'glue' }));
    m.part('thread', () => { for (const y of [0.3, 0.55, 0.98, 1.23, 1.66, 1.91]) m.hose({ pts: [[-0.03, y, -T + 0.09], [-0.045, y, -T / 2], [-0.03, y, -0.09]], r: 0.022, mat: white2, over: ['glue', ...all] }); });
  });
}

export const views = {
  topics: ['parts of a book', 'books are made', 'book is made', 'inside a book', 'making a book'],
  whole: { says: 'A book holds stories and pictures on its pages.' },
  parts: {
    says: 'The covers keep the pages safe. The spine holds it all together.',
    shows: [
      { name: 'Front cover', hue: 'blue', of: ['front'], tells: 'It shows what the book is about.', at: [0.1, 1.27, 0.32] },
      { name: 'Pages', hue: 'amber', of: ['pages'], tells: 'They have the words and pictures.', at: [-0.36, 1.86, -0.5] },
      { name: 'Spine', hue: 'pink', of: ['spine'], tells: 'It holds the book together.', at: [-0.68, 1.3, -0.05] },
      { name: 'Back cover', hue: 'cyan', of: ['back'], tells: 'It keeps the last page safe.', at: [1.06, 2, -0.2] },
    ],
  },
  inside: {
    says: 'Sheets of paper are folded into bundles. Thread and glue join the bundles at the spine.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Page bundles', hue: 'amber', of: ['bundles'], tells: 'They are sheets folded together.', at: [0.12, 1.39, 0.19] },
      { name: 'Thread', hue: 'pink', of: ['thread'], tells: 'It sews the bundles together.', at: [-0.64, 1.51, -0.15] },
      { name: 'Glue', hue: 'purple', of: ['glue'], tells: 'It sticks the pages to the spine.', at: [-0.63, 1.31, -0.03] },
    ],
  },
};
