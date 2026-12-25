/** A white bathtub full of bubbles. Decimetres divided by five. */
import { at, Model } from '../../kit/solids.mjs';
import { mesh, oval, smooth, tube } from '../../kit/shapes.mjs';
import { flow } from '../../kit/workings.mjs';
import { dice, through } from '../../kit/parts.mjs';
import { paint } from '../../kit/materials.mjs';

export const view = { from: [-2.4, 3.6, 8.6], to: [0, 0.85, 0], fov: 25, size: 900 };
const china = { color: '#d2d9e2', gloss: 0.8 }, gold = { color: '#d8a834', metal: 1, gloss: 0.8 }, foam = [{ color: '#d3deea', gloss: 0.15 }, { color: '#c3d6e8', gloss: 0.2 }];

export function build() {
  const m = new Model(), N = 80, oval2 = (k, y, up = 0) => Array.from({ length: N }, (_, j) => { const a = (j / N) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), e = 2 / 2.6; return [1.7 * k * Math.sign(c) * Math.abs(c) ** e, y + up * Math.abs(c) ** 3, 0.86 * k * Math.sign(s) * Math.abs(s) ** e]; });
  m.part('feet', () => { for (const [x, z] of [[-1.05, -0.4], [1.05, -0.4], [-1.05, 0.5], [1.05, 0.5]]) { oval(m, [x, 0.1, z], [0.13, 0.1, 0.13], gold, { n: 20, rows: 12, tag: 'foot' }); tube(m, smooth([[x, 0.12, z], [x * 1.04, 0.24, z * 1.05], [x * 0.97, 0.4, z * 0.95]], 8), 0.08, gold, { n: 12, tag: 'foot' }); } });
  m.part('inside', () => mesh(m, [[0.94, 1.22], [0.92, 1.05], [0.88, 0.85]].map(([k, y]) => oval2(k, y, 0.14 * (y > 1.2 ? 1 : 0.8))), { mat: china, flip: true, over: 'foot', tag: 'inside' }));
  m.part('tub', () => mesh(m, smooth([[0.001, 0.26], [0.55, 0.27], [0.74, 0.4], [0.88, 0.7], [0.95, 1.0], [0.98, 1.22]], 26).map(([k, y]) => oval2(k, y, 0.14 * Math.max(0, (y - 0.5) / 0.72))), { mat: china, over: ['inside', 'foot', 'foam'], tag: 'tub' }));
  const rnd = dice(41), all = [];
  for (let i = 0; i < 62; i++) { const a = i * 2.39996, r = Math.sqrt((i + 0.5) / 62), x = 1.4 * r * Math.cos(a), z = 0.62 * r * Math.sin(a); all.push([x, 1.1 + 0.36 * (1 - r * r) + 0.12 * rnd() + 0.05 * Math.abs(x), z, 0.17 + 0.1 * rnd(), i]); }
  m.part('bubbles', () => { all.sort((p, q) => p[2] - q[2]).forEach(([x, y, z, r, i]) => oval(m, [x, y, z], [r, r, r], foam[i % 2], { n: 16, rows: 10, over: ['inside', 'foot'], tag: 'foam' })); });
  m.part('rim', () => tube(m, oval2(0.985, 1.25, 0.14), 0.075, china, { n: 14, loop: true, up: [0, 1, 0], over: ['tub', 'inside'], tag: 'rim' }));
  m.part('tap', () => { const o = { over: ['rim', 'tub', 'foam', 'inside'] }; tube(m, smooth([[1.78, 1.35, 0], [1.8, 1.85, 0], [1.62, 2.05, 0], [1.38, 1.98, 0], [1.33, 1.82, 0]], 20), 0.075, gold, { n: 16, ...o, tag: 'tap' }); for (const s of [-1, 1]) { m.rod([1.79, 1.6, 0], [1.79, 1.6, s * 0.24], 0.035, gold, { ...o }); oval(m, [1.79, 1.6, s * 0.28], [0.075, 0.1, 0.075], china, { n: 16, rows: 10, ...o }); } });
  m.part('loose', () => { for (const [x, y, z, r] of [[-1.1, 2.0, 0.1, 0.13], [-0.7, 2.3, 0, 0.09], [0.5, 2.15, 0.1, 0.11]]) { m.ball({ at: [x, y, z], r, mat: { color: '#b8d8ee', gloss: 0.8 }, tag: 'pop' }); m.ball({ at: [x - r * 0.35, y + r * 0.4, z + r * 0.75], r: r * 0.17, mat: { color: '#ffffff', glow: 1, gloss: 0 }, over: 'pop', noShadow: true }); } });
  return m;
}

/** The outline of the water, [how wide, how high], when it stands at `level`. */
function sides(level) {
  const wall = [[0.55, 0.32], [0.72, 0.44], [0.85, 0.7], [0.91, 1.0]], wide = (y) => { const i = Math.max(1, wall.findIndex(w => w[1] >= y - 1e-9)), [a, b] = [wall[i - 1], wall[i]]; return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]); };
  const rows = wall.map(([k, y]) => (y <= level ? [k, y] : [wide(level), level]));
  return [[0.001, 0.31], ...rows, [0.6, level + 0.005], [0.001, level + 0.01]];
}
/** Clean water comes up to the faucet. Used water goes down the drain and through a bend that holds back smells. */
function inside(m, { level = 1.0, up = 0 } = {}) {
  const pipe = paint('#c3ccd8', 0.6), skin = (k, y) => Array.from({ length: 80 }, (_, j) => { const a = (j / 80) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), e = 2 / 2.6; return [1.7 * k * Math.sign(c) * Math.abs(c) ** e, y, 0.86 * k * Math.sign(s) * Math.abs(s) ** e]; });
  m.part('drain', () => m.hose({ pts: smooth([[1.0, 0.26, 0.1], [1.0, 0.1, 0.1], [1.12, -0.06, 0.1], [1.28, 0.02, 0.1], [1.42, 0.12, 0.1], [1.6, 0.04, 0.1], [2.1, 0.02, 0.1]], 30), r: 0.06, mat: pipe, tag: 'drain' }));
  m.part('supply', () => { m.hose({ pts: [[2.1, 0.22, 0], [1.88, 0.22, 0], [1.8, 0.34, 0], [1.78, 1.35, 0]], r: 0.045, mat: pipe, over: 'drain', tag: 'supply' }); });
  m.part('water', () => mesh(m, sides(level).map(([k, y]) => skin(k, y)), { mat: { color: '#5fb6ea', gloss: 0.8 }, over: ['drain', 'supply', 'fall bead'], tag: 'water' }));
  m.part('plug', () => m.move(at(1.0, 0.33 + up, 0.1), () => m.lathe({ line: [[0.1, 0], [0.13, 0.08], [0.05, 0.1]], n: 28, mat: pipe, over: ['water', 'drain'] })));
}

/** The plug comes up and the water runs out. Then the plug goes back, and clean water fills the tub again. */
function empty(t) {
  const level = through(t, [[0.1, 1.0], [0.44, 0.36], [0.56, 0.36], [0.96, 1.0]]), up = through(t, [[0.03, 0], [0.09, 0.3], [0.46, 0.3], [0.51, 0]]), m = build(), all = ['drain', 'supply', 'water', 'tub', 'inside', 'rim', 'foot', 'tap'];
  m.solids = m.solids.filter(s => s.part !== 'bubbles' && s.part !== 'loose');
  inside(m, { level, up });
  flow(m, 'drain', smooth([[1.0, 0.26, 0.17], [1.0, 0.1, 0.17], [1.12, -0.06, 0.17], [1.28, 0.02, 0.17], [1.42, 0.12, 0.17], [1.6, 0.04, 0.17], [2.1, 0.02, 0.17]], 24), { t, during: [0.09, 0.47], full: true, takes: 0.12, gap: 0.14, r: 0.04, over: all });
  flow(m, 'supply', [[2.1, 0.22, 0.06], [1.88, 0.22, 0.06], [1.8, 0.34, 0.06], [1.78, 1.35, 0.06], ...smooth([[1.78, 1.35, 0.08], [1.8, 1.85, 0.08], [1.62, 2.05, 0.08], [1.38, 1.98, 0.08], [1.33, 1.82, 0.08]], 14)], { t, during: [0.54, 0.95], full: true, takes: 0.16, gap: 0.15, r: 0.036, over: all });
  // It falls as far as the bottom, and the water that stands there hides the rest.
  flow(m, 'water', [[1.33, 1.78, 0.05], [1.31, 0.42, 0.05]], { t, during: [0.56, 0.96], full: true, takes: 0.09, gap: 0.14, r: 0.05, over: all.filter(s => s !== 'water'), tag: 'fall bead' });
  m.solids.forEach((s, i) => { s.id = i; });
  return m;
}

export const views = {
  topics: ['bathtub', 'bathtubs', 'bath tub', 'a bath', 'bath time'],
  whole: { says: 'A bathtub holds warm water to wash in.' },
  parts: {
    says: 'Water comes out of the faucet. Soap makes the bubbles.',
    shows: [
      { name: 'Faucet', hue: 'amber', of: ['tap'], tells: 'It lets the water in.', at: [1.82, 1.56, 0.04] },
      { name: 'Bubbles', hue: 'cyan', of: ['bubbles', 'loose'], tells: 'They are soap and air.', at: [-0.04, 1.42, 0.02] },
      { name: 'Tub', hue: 'blue', of: ['tub', 'rim', 'inside'], tells: 'It holds the water.', at: [-0.75, 0.56, -0.06] },
      { name: 'Feet', hue: 'orange', of: ['feet'], tells: 'They hold the tub up.', at: [-0.95, -0.15, -0.11] },
    ],
  },
  inside: {
    says: 'One pipe brings clean water in. Pull the plug, and the used water runs out down the drain pipe.',
    build: () => { const m = build(); m.solids = m.solids.filter(s => s.part !== 'bubbles' && s.part !== 'loose'); inside(m); return m; },
    motion: { seconds: 9, frames: 72, slip: 3, travels: true, build: empty },
    shows: [
      { name: 'Clean water', hue: 'amber', of: ['supply', 'tap'], tells: 'It brings water to the faucet.', at: [1.85, 1.54, -0.01] },
      { name: 'Water', hue: 'cyan', of: ['water'], tells: 'It is held in by the plug.', at: [-0.35, 0.66, -0.09] },
      { name: 'Plug', hue: 'pink', of: ['plug'], tells: 'It stops the water running out.', at: [1.04, 0.36, 0.12] },
      { name: 'Drain pipe', hue: 'purple', of: ['drain'], tells: 'It takes the used water away.', at: [1.13, -0.06, 0.08] },
    ],
  },
};
