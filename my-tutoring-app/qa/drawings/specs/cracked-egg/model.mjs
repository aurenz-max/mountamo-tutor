/** An egg broken in two, its yolk and white on the table. Centimetres divided by two. */
import { turnX, turnY, at } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, oval, smooth } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-1.2, 4.6, 8], to: [0, 0.62, 0.1], fov: 25, size: 900 };
const shell = paint('#d9a878', 0.3), lining = paint('#f1ece2', 0.25), white = { color: '#dbe4ea', gloss: 0.9 }, yolk = { color: '#f2a312', gloss: 0.9 };

export function build() {
  const m = new Laid(), N = 72, jag = (j, k) => 0.1 * (Math.abs(((j / N) * 11 + k) % 1 - 0.5) * 2 - 0.5) + 0.05 * Math.sin(j * 1.7 + k * 5);
  const half = (R, H, k) => { const g = (o) => Array.from({ length: 15 }, (_, i) => { const q = i / 14, r = Math.sin(q * Math.PI / 2) ** 0.85, y = -Math.cos(q * Math.PI / 2); return Array.from({ length: N }, (_, j) => { const a = (j / N) * 6.2832; return [Math.max(1e-3, r * (R - o)) * Math.cos(a), y * (H - o) + (i === 14 ? jag(j, k) : 0), Math.max(1e-3, r * (R - o)) * Math.sin(a)]; }); }); mesh(m, g(0.05), { mat: lining, flip: true }); mesh(m, g(0), { mat: shell }); };
  m.part('shell', () => { m.move(at(-1.35, 0.8, -0.55, 38).multiply(turnX(34)), () => half(0.86, 1.05, 0.2)); m.move(at(1.42, 0.72, -0.5, -44).multiply(turnX(30)), () => half(0.86, 0.86, 0.7)); });
  m.part('white', () => { const e = (k) => smooth([[1.55, 0.2], [1.2, 0.85], [0.4, 0.95], [-0.35, 1.25], [-1.25, 0.95], [-1.6, 0.25], [-1.05, -0.35], [-0.2, -0.3], [0.7, -0.45], [1.3, -0.25]], 80, true).map(([x, z]) => [x * k + 0.03 * (1 - k), z * k + 0.38 * (1 - k)]); mesh(m, [[1, 0.0], [1.0, 0.05], [0.93, 0.11], [0.7, 0.14], [0.001, 0.16]].map(([k, y]) => e(k).map(([x, z]) => [x, y, z + 0.35])), { mat: white }); });
  m.part('yolk', () => oval(m, [0.0, 0.32, 0.72], [0.62, 0.36, 0.56], yolk, { n: 48, rows: 24 }));
  return m;
}
