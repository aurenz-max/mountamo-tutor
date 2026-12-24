/** A blue teapot. Decimetres. */
import { add, at, circle, cross, Model, sub, unit } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube, turned } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';

export const view = { from: [-1.4, 2.8, 8], to: [0.02, 0.88, 0], fov: 24, size: 900 };
const blue = { color: '#1a66b8', gloss: 0.85 }, white = paint('#dde3ea', 0.7);

export function build() {
  const m = new Model(), body = smooth([[0.001, 0.05], [0.5, 0], [0.56, 0.05], [0.56, 0.1], [0.86, 0.34], [1.02, 0.76], [0.9, 1.16], [0.62, 1.38], [0.5, 1.42]], 50);
  m.part('handle', () => tube(m, smooth([[0.8, 1.22, 0], [1.22, 1.32, 0], [1.52, 1.08, 0], [1.46, 0.68, 0], [1.16, 0.42, 0], [0.86, 0.4, 0]], 40), 0.095, blue, { n: 22, tag: 'handle' }));
  m.part('spout', () => { const p = smooth([[-0.7, 0.5, 0], [-1.12, 0.62, 0], [-1.32, 0.98, 0], [-1.5, 1.36, 0], [-1.68, 1.5, 0]], 34); tube(m, p, (u) => 0.27 - 0.17 * u ** 0.7, blue, { n: 30, ends: false, tag: 'spout' }); const e = p.at(-1), n = unit(sub(p.at(-1), p.at(-3))), u = [0, 0, 1], v = cross(n, u); m.keep({ faces: [{ kind: 'cap', holes: [], n, p: circle(0.075, 24).map(([a, b]) => add(add(add(e, n, 0.004), u, a), v, b)) }], mat: paint('#0a2444', 0.1), over: 'spout' }); });
  m.part('pot', () => turned(m, body, { n: 84, mat: blue, over: ['handle', 'spout'], tag: 'pot' }));
  m.part('band', () => { for (const [r, y] of [[1.028, 0.72], [1.024, 0.84]]) turned(m, [[r - 0.012, y - 0.025], [r, y], [r - 0.012, y + 0.025]], { n: 84, mat: white, over: ['pot', 'handle', 'spout'], noShadow: true }); });
  m.part('lid', () => { turned(m, smooth([[0.55, 1.4], [0.56, 1.44], [0.4, 1.56], [0.16, 1.64], [0.08, 1.67]], 22), { n: 64, mat: blue, over: 'pot', tag: 'lid' }); turned(m, smooth([[0.07, 1.64], [0.07, 1.7], [0.15, 1.78], [0.14, 1.88], [0.06, 1.94], [0.001, 1.95]], 20), { n: 36, mat: white, over: ['lid', 'pot'] }); });
  return m;
}

/** The tea, as high in the spout as in the pot, and the holes that keep the leaves back. */
function inside(m) {
  const tea = { color: '#b8621a', gloss: 0.8 }, rnd = dice(4), leaf = paint('#4a3a1c', 0.1), level = 1.0;
  const spout = smooth([[-0.7, 0.5, 0], [-1.12, 0.62, 0], [-1.32, 0.98, 0], [-1.5, 1.36, 0], [-1.68, 1.5, 0]], 34), n = spout.findIndex(p => p[1] > level);
  m.part('tea', () => { tube(m, spout.slice(0, n), (u) => 0.22 - 0.09 * u, tea, { n: 28, tag: 'in spout' }); turned(m, smooth([[0.001, 0.12], [0.5, 0.13], [0.78, 0.36], [0.94, 0.76], [0.9, level]], 24).concat([[0.001, level + 0.002]]), { n: 60, mat: tea, over: 'in spout', tag: 'tea' }); });
  m.part('holes', () => { for (const [y, z] of [[0, 0], [0.09, 0], [-0.09, 0], [0.045, 0.08], [-0.045, 0.08], [0.045, -0.08], [-0.045, -0.08], [0, 0.16], [0, -0.16]]) m.ball({ at: [-0.86, 0.57 + y, 0.32 + z * 0.6], r: 0.028, mat: paint('#e8edf5'), over: ['tea', 'in spout'] }); });
  m.part('leaves', () => { for (let i = 0; i < 26; i++) { const a = rnd() * 2 * Math.PI, r = 0.62 * Math.sqrt(rnd()); m.move(at(r * Math.cos(a), 0.2 + 0.2 * rnd(), r * Math.sin(a), rnd() * 180), () => m.box({ x: [-0.06, 0.06], y: [-0.015, 0.015], z: [-0.02, 0.02], mat: leaf, over: 'tea' })); } });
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
    shows: [
      { name: 'Tea', hue: 'amber', of: ['tea'], tells: 'It fills the pot and the spout.', at: [0.03, 0.6, 0.09] },
      { name: 'Leaves', hue: 'purple', of: ['leaves'], tells: 'They turn the hot water into tea.', at: [0.46, 0.06, 0.09] },
    ],
  },
};
