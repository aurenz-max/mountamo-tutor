/** A red school backpack. Decimetres. */
import { at, Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { cushion, smooth, tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-3.2, 3.0, 9], to: [0, 1.3, 0], fov: 22, size: 800 };
const red = paint('#a8121f', 0.22), dark = paint('#1d2738', 0.2), blue = paint('#1b4f94', 0.22), zip = { color: '#c9a23a', metal: 0.8, gloss: 0.7 };

export function build() {
  const m = new Model(), body = (y) => 1 - 0.16 * Math.max(0, (y - 1.5) / 1) ** 2;
  m.part('straps', () => { for (const s of [-1, 1]) tube(m, smooth([[s * 0.5, 2.2, -0.35], [s * 0.72, 1.9, -0.75], [s * 0.78, 1.1, -0.85], [s * 0.7, 0.4, -0.4]], 14), 0.13, dark, { n: 14, flat: 0.45, tag: 'strap' }); tube(m, smooth([[-0.2, 2.4, -0.2], [-0.17, 2.68, -0.2], [0, 2.75, -0.2], [0.17, 2.68, -0.2], [0.2, 2.4, -0.2]], 16), 0.055, dark, { n: 12, tag: 'strap' }); });
  m.part('bag', () => cushion(m, { x: [-0.95, 0.95], y: [0, 2.55], z: [-0.5, 0.42], sq: 5, edge: 4.5, mat: red, n: 56, rows: 28, over: 'strap', tag: 'bag', shape: ([x, y, z]) => [x * body(y), y, z * (1 - 0.1 * (y / 2.5))] }));
  // The main zip runs over the top like an arch.
  const o = { over: 'bag' };
  m.part('zip', () => { const arch = smooth([[-0.86, 1.0], [-0.86, 1.7], [-0.7, 2.15], [-0.3, 2.34], [0, 2.36], [0.3, 2.34], [0.7, 2.15], [0.86, 1.7], [0.86, 1.0]], 40), z = (x, y) => 0.405 * (1 - 0.1 * (y / 2.5)) * (1 - 0.3 * Math.max(0, Math.abs(x) - 0.6)) - 0.12 * Math.max(0, y - 2.1) * 2; tube(m, arch.map(([x, y]) => [x, y, z(x, y)]), 0.035, dark, { n: 8, ...o, tag: 'zip' }); tube(m, arch.map(([x, y]) => [x, y, z(x, y) + 0.03]), 0.012, zip, { n: 6, ...o, over: ['bag', 'zip'] }); m.box({ x: [0.6, 0.68], y: [1.95, 2.18], z: [0.4, 0.43], r: 0.03, bevel: 0.01, mat: zip, over: ['bag', 'zip'] }); });
  m.part('pocket', () => {
    cushion(m, { x: [-0.7, 0.7], y: [0.16, 1.24], z: [0.2, 0.74], sq: 5, edge: 4.5, mat: blue, n: 48, rows: 22, over: ['bag', 'zip'], tag: 'pocket' });
    tube(m, smooth([[-0.62, 0.98, 0.7], [-0.3, 1.02, 0.735], [0.3, 1.02, 0.735], [0.62, 0.98, 0.7]], 14), 0.03, dark, { n: 8, over: 'pocket', tag: 'pz' }); tube(m, smooth([[-0.62, 0.98, 0.72], [-0.3, 1.02, 0.76], [0.3, 1.02, 0.76], [0.62, 0.98, 0.72]], 14), 0.011, zip, { n: 6, over: ['pocket', 'pz'] });
    m.box({ x: [-0.44, -0.37], y: [0.78, 1.0], z: [0.76, 0.785], r: 0.03, bevel: 0.01, mat: zip, over: ['pocket', 'pz'] });
    m.ext({ pts: Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.1 : 0.23; return [0.12 + r * Math.cos(a), 0.56 + r * Math.sin(a)]; }), from: 0.735, to: 0.755, mat: paint('#e0a80a', 0.3), over: 'pocket' });
  });
  return m;
}

/** What goes to school in it: books at the back, a lunch box and a bottle. */
function inside(m) {
  m.part('books', () => { for (const [i, h, w] of [[0, 1.75, 0.68], [1, 1.6, 0.62], [2, 1.85, 0.6]]) { const z = -0.34 + i * 0.15; m.box({ x: [-w, w - 0.1], y: [0.12, h], z: [z, z + 0.13], bevel: 0.015, mat: blue, tag: `book${i}`, over: Array.from({ length: i }, (_, k) => `book${k}`) }); m.paint({ p: [[-w + 0.08, 0.16, z + 0.13], [-w + 0.08, h - 0.04, z + 0.13]], n: [0, 0, 1], mat: dark, width: 0.02 }); } });
  m.part('lunch', () => { m.box({ x: [-0.6, 0.14], y: [0.14, 0.72], z: [0.14, 0.42], r: 0.07, bevel: 0.05, mat: red, over: ['book0', 'book1', 'book2'], tag: 'lunch' }); m.hose({ pts: smooth([[-0.42, 0.72, 0.28], [-0.4, 0.86, 0.28], [-0.23, 0.9, 0.28], [-0.06, 0.86, 0.28], [-0.04, 0.72, 0.28]], 14), r: 0.03, mat: red, over: ['book0', 'book1', 'book2'] }); });
  m.part('bottle', () => m.move(at(0.42, 0.14, 0.26), () => { turned(m, smooth([[0.001, 0], [0.18, 0], [0.2, 0.05], [0.2, 0.85], [0.12, 1.0], [0.1, 1.04]], 24), { n: 36, mat: paint('#8fd3ff', 0.7), over: ['book0', 'book1', 'book2'], tag: 'flask' }); turned(m, [[0.12, 1.02], [0.13, 1.04], [0.13, 1.18], [0.001, 1.2]], { n: 30, mat: dark, over: ['flask', 'book0', 'book1', 'book2'] }); }));
}

export const views = {
  topics: ['backpack', 'backpacks', 'school bag'],
  whole: { says: 'A backpack carries your things to school.' },
  parts: {
    says: 'Put your arms through the straps. Zip it shut so nothing falls out.',
    shows: [
      { name: 'Straps', hue: 'orange', of: ['straps'], tells: 'They go over your shoulders.', at: [0.01, 2.71, -0.6] },
      { name: 'Zipper', hue: 'pink', of: ['zip'], tells: 'It opens and closes the bag.', at: [0.64, 2.12, 0.48] },
      { name: 'Pocket', hue: 'cyan', of: ['pocket'], tells: 'It holds small things.', at: [-0.19, 0.75, 0.65] },
      { name: 'Big pocket', hue: 'purple', of: ['bag'], tells: 'It holds books and lunch.', at: [-0.06, 1.72, -0.14] },
    ],
  },
  inside: {
    says: 'Heavy books go near your back. That makes the bag easier to carry.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Books', hue: 'blue', of: ['books'], tells: 'They are heavy, so they go at the back.', at: [-0.19, 1.32, -0.25] },
      { name: 'Lunch box', hue: 'orange', of: ['lunch'], tells: 'It keeps your food from squashing.', at: [-0.28, 0.43, 0.3] },
      { name: 'Bottle', hue: 'cyan', of: ['bottle'], tells: 'It holds your water.', at: [0.41, 0.76, 0.29] },
    ],
  },
};
