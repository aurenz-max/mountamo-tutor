/** An axe. Decimetres divided by two. */
import { Model, add, at, sub } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mesh, mix, smooth } from '../../kit/shapes.mjs';

export const view = { from: [-1.8, 1.6, 9], to: [0.02, 0.0, 0], fov: 23, size: 850 }, ground = false;
const wood = { color: '#b5793a', gloss: 0.35, skin: ([x, y, z]) => mix(linear('#c98d48'), linear('#9a5f26'), 0.4 + 0.35 * Math.sin(x * 34 + z * 20 + y * 3)) }, steel = paint('#8b97a6', 0.75), sharp = paint('#c9d1da', 0.85), red = paint('#b5121c', 0.5);

export function build() {
  const m = new Model();
  m.move(at(0, 0, 0, -28), () => {
    m.part('handle', () => { const p = smooth([[0.02, 1.62, 0], [0.0, 0.8, 0], [0.05, -0.2, 0], [0.02, -1.0, 0], [-0.1, -1.6, 0], [-0.04, -1.86, 0]], 50); mesh(m, p.map(([x, y], i) => { const u = i / 49, w = 0.13 + (u > 0.88 ? (u - 0.88) * 0.7 : 0) - (i === 49 ? 0.06 : 0), d = 0.085; return Array.from({ length: 30 }, (_, j) => { const a = (j / 30) * 2 * Math.PI; return [x + w * Math.cos(a), y, d * Math.sin(a)]; }); }), { mat: wood, tag: 'handle' }); });
    // The head is thick at the back and thin at the cutting edge.
    const top = smooth([[0.24, 1.44], [-0.16, 1.44], [-0.5, 1.5], [-0.98, 1.72]], 18), low = smooth([[0.24, 0.98], [-0.16, 0.98], [-0.46, 0.86], [-0.94, 0.46]], 18);
    const thick = (u) => 0.17 * (1 - Math.max(0, (u - 0.3) / 0.7)) ** 0.8 + 0.006, at2 = (u, v) => { const k = u * 17, i = Math.min(16, Math.floor(k)), f = k - i, a = add([...top[i], 0], sub([...top[i + 1], 0], [...top[i], 0]), f), b = add([...low[i], 0], sub([...low[i + 1], 0], [...low[i], 0]), f), e = u ** 6 * -0.22 * Math.sin(Math.PI * v); return [a[0] + (b[0] - a[0]) * v + e, a[1] + (b[1] - a[1]) * v]; };
    m.part('head', () => { const row = (u0, u1, mat, tag, over) => { const I = Array.from({ length: 13 }, (_, i) => u0 + ((u1 - u0) * i) / 12); mesh(m, I.map(u => [...Array.from({ length: 13 }, (_, j) => [...at2(u, j / 12), thick(u)]), ...Array.from({ length: 13 }, (_, j) => [...at2(u, 1 - j / 12), -thick(u)])]), { mat, tag, over }); }; row(0, 0.12, steel, 'butt', 'handle'); row(0.12, 0.84, red, 'head', ['handle', 'butt']); row(0.84, 1, sharp, 'edge', ['handle', 'butt', 'head']); m.ext({ pts: [[0.24, 0.98], [0.3, 1.0], [0.3, 1.42], [0.24, 1.44]], from: -0.16, to: 0.16, bevel: 0.03, mat: steel, over: ['handle', 'butt'] }); });
  });
  return m;
}

export const views = {
  topics: ['an axe', 'axes chop', 'axe'],
  whole: { says: 'An axe chops wood. Only grown-ups use it.' },
  parts: {
    says: 'The thin edge goes into the wood. The thick part pushes the wood apart.',
    shows: [
      { name: 'Blade', hue: 'pink', of: [(s) => s.tag === 'edge'], tells: 'It is thin and very sharp.', at: [-0.28, 1.44, -0.02] },
      { name: 'Head', hue: 'blue', of: ['head'], tells: 'It is heavy, so it hits hard.', at: [0.2, 1.27, -0.13] },
      { name: 'Handle', hue: 'amber', of: ['handle'], tells: 'It is long, so you can swing.', at: [-0.12, -0.33, 0.01] },
    ],
  },
};
