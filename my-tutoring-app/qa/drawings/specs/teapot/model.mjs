/** A blue teapot. Decimetres. */
import { add, at, circle, cross, Model, sub, unit } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { flow } from '../../kit/workings.mjs';
import { mesh, smooth, tube, turned } from '../../kit/shapes.mjs';
import { dice, through } from '../../kit/parts.mjs';

export const view = { from: [-1.4, 2.8, 8], to: [0.02, 0.88, 0], fov: 24, size: 900 };
const blue = { color: '#1a66b8', gloss: 0.85 }, white = paint('#dde3ea', 0.7);

export function build(m = new Model()) {
  const body = smooth([[0.001, 0.05], [0.5, 0], [0.56, 0.05], [0.56, 0.1], [0.86, 0.34], [1.02, 0.76], [0.9, 1.16], [0.62, 1.38], [0.5, 1.42]], 50);
  m.part('handle', () => tube(m, smooth([[0.8, 1.22, 0], [1.22, 1.32, 0], [1.52, 1.08, 0], [1.46, 0.68, 0], [1.16, 0.42, 0], [0.86, 0.4, 0]], 40), 0.095, blue, { n: 22, tag: 'handle' }));
  m.part('spout', () => { const p = smooth([[-0.7, 0.5, 0], [-1.12, 0.62, 0], [-1.32, 0.98, 0], [-1.5, 1.36, 0], [-1.68, 1.5, 0]], 34); tube(m, p, (u) => 0.27 - 0.17 * u ** 0.7, blue, { n: 30, ends: false, tag: 'spout' }); const e = p.at(-1), n = unit(sub(p.at(-1), p.at(-3))), u = [0, 0, 1], v = cross(n, u); m.keep({ faces: [{ kind: 'cap', holes: [], n, p: circle(0.075, 24).map(([a, b]) => add(add(add(e, n, 0.004), u, a), v, b)) }], mat: paint('#0a2444', 0.1), over: 'spout', tag: 'mouth' }); });
  m.part('pot', () => turned(m, body, { n: 84, mat: blue, over: ['handle', 'spout'], tag: 'pot' }));
  m.part('band', () => { for (const [r, y] of [[1.028, 0.72], [1.024, 0.84]]) turned(m, [[r - 0.012, y - 0.025], [r, y], [r - 0.012, y + 0.025]], { n: 84, mat: white, over: ['pot', 'handle', 'spout'], tag: 'band', noShadow: true }); });
  m.part('lid', () => { turned(m, smooth([[0.55, 1.4], [0.56, 1.44], [0.4, 1.56], [0.16, 1.64], [0.08, 1.67]], 22), { n: 64, mat: blue, over: 'pot', tag: 'lid' }); turned(m, smooth([[0.07, 1.64], [0.07, 1.7], [0.15, 1.78], [0.14, 1.88], [0.06, 1.94], [0.001, 1.95]], 20), { n: 36, mat: white, over: ['lid', 'pot'], tag: 'knob' }); });
  return m;
}

/** The tea, as high in the spout as in the pot, and the holes that keep the leaves back. */
function inside(m, { tip = 0, level = 1.0 } = {}) {
  const tea = { color: '#b8621a', gloss: 0.8 }, rnd = dice(4), leaf = paint('#4a3a1c', 0.1);
  // The top of the tea stays flat however the pot is tipped: what would stand above it is brought straight down to it.
  const c = Math.cos(tip), s = Math.sin(tip), high = ([x, y]) => x * s + (y - MID) * c, flat = level - MID, under = (p) => { const over = high(p) - flat; return over > 0 ? [p[0] - over * s, p[1] - over * c, p[2]] : p; };
  const spout = smooth([[-0.7, 0.5, 0], [-1.12, 0.62, 0], [-1.32, 0.98, 0], [-1.5, 1.36, 0], [-1.68, 1.5, 0]], 34), n = spout.findIndex(p => high(p) > flat) < 0 ? spout.length - 1 : spout.findIndex(p => high(p) > flat);
  const filled = Array.from({ length: 20 }, (_, i) => { const u = (i / 19) * (n - 1), k = Math.floor(u), a = spout[k], b = spout[Math.min(k + 1, spout.length - 1)]; return a.map((v, j) => v + (b[j] - v) * (u - k)); });
  // The pot stands round all of this, so what is inside says that it is painted over it.
  const round = tip ? 36 : 60, shell = ['pot', 'spout', 'handle', 'lid', 'band', 'mouth', 'knob'];
  m.part('tea', () => { tube(m, filled, (u) => 0.22 - 0.09 * u, tea, { n: 28, over: shell, tag: 'in spout' }); const line = tip ? smooth([[0.001, 0.12], [0.5, 0.13], [0.78, 0.36], [0.94, 0.76], [0.85, 1.12], [0.6, 1.33]], 14).concat([[0.001, 1.34]]) : smooth([[0.001, 0.12], [0.5, 0.13], [0.78, 0.36], [0.94, 0.76], [0.9, level]], 24).concat([[0.001, level + 0.002]]); mesh(m, line.map(([r, y]) => Array.from({ length: round }, (_, j) => { const a = (j / round) * 2 * Math.PI; return under([Math.max(1e-4, r) * Math.cos(a), y, Math.max(1e-4, r) * Math.sin(a)]); })), { mat: tea, over: [...shell, 'in spout'], tag: 'tea' }); });
  m.part('holes', () => { for (const [y, z] of [[0, 0], [0.09, 0], [-0.09, 0], [0.045, 0.08], [-0.045, 0.08], [0.045, -0.08], [-0.045, -0.08], [0, 0.16], [0, -0.16]]) m.ball({ at: [-0.86, 0.57 + y, 0.32 + z * 0.6], r: 0.028, mat: paint('#e8edf5'), over: [...shell, 'tea', 'in spout'] }); });
  // The leaves lie at the bottom, against the near side, where the child can see them.
  m.part('leaves', () => { for (let i = 0; i < 22; i++) { const a = Math.PI * (0.12 + 0.76 * ((i * 0.618) % 1)), y = 0.17 + 0.2 * rnd(), r = 0.57 + 1.15 * (y - 0.13); m.move(at(r * Math.cos(a), y, r * Math.sin(a), rnd() * 180), () => m.box({ x: [-0.06, 0.06], y: [-0.015, 0.015], z: [-0.02, 0.02], mat: leaf, over: [...shell, 'tea'] })); } });
}

/** The height of the middle of the pot, which it is tipped about. */
const MID = 0.76;
/** It is lifted, tipped until the tea runs out of the spout into a cup, and put down. The cup has no name, so it stays pale. */
function pour(t) {
  const deg = through(t, [[0.04, 0], [0.3, 25], [0.66, 25], [0.9, 0]]) + 0.01, lift = through(t, [[0, 0], [0.2, 0.55], [0.76, 0.55], [0.96, 0]]), level = through(t, [[0.26, 1.0], [0.66, 0.8], [0.86, 0.8], [1, 1.0]]), m = new Model(), tip = (deg * Math.PI) / 180;
  m.move(at(0, MID + lift, 0, deg).multiply(at(0, -MID)), () => { build(m); inside(m, { tip, level }); });
  // Where the spout ends when the pot is tipped.
  const [x, y] = [-1.88, 1.22];
  m.part('cup', () => m.move(at(x - 0.1, 0), () => turned(m, smooth([[0.001, 0.02], [0.24, 0], [0.34, 0.2], [0.42, 0.56]], 14), { n: 40, mat: white, noShadow: true })));
  flow(m, 'tea', [[x, y, 0.05], [x - 0.1, y - 0.2, 0.05], [x - 0.13, 0.12, 0.05]], { t, during: [0.29, 0.7], takes: 0.07, gap: 0.12, r: 0.06, over: [] });
  return m;
}

export const views = {
  topics: ['teapot', 'teapots'],
  whole: { says: 'A teapot keeps tea hot and pours it.' },
  parts: {
    says: 'Lift the lid to fill it. Hold the handle and tip it to pour.',
    shows: [
      { name: 'Lid', hue: 'pink', of: ['lid'], tells: 'It keeps the heat in.', at: [0, 1.51, 0.04] },
      { name: 'Spout', hue: 'cyan', of: ['spout'], tells: 'It is where the tea comes out.', at: [-1.23, 0.81, 0.15] },
      { name: 'Handle', hue: 'orange', of: ['handle'], tells: 'It stays cool enough to hold.', at: [1.37, 1.26, -0.06] },
      { name: 'Pot', hue: 'blue', of: ['pot', 'band'], tells: 'It holds the hot tea.', at: [0.01, 0.57, 0.04] },
    ],
  },
  inside: {
    says: 'The tea is just as high in the spout as in the pot. Tip the pot, and tea runs out of the spout.',
    build: () => { const m = build(); inside(m); return m; },
    motion: { seconds: 8, frames: 40, turn: 30, slip: 4, travels: true, build: pour },
    shows: [
      { name: 'Tea', hue: 'amber', of: ['tea'], tells: 'It fills the pot and the spout.', at: [0.03, 0.6, 0.09] },
      { name: 'Leaves', hue: 'purple', of: ['leaves'], tells: 'They turn the hot water into tea.', at: [0.46, 0.06, 0.09] },
    ],
  },
};
