/** A piece of desert: dunes, rocks and two tall cactuses. */
import { at } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, mesh, tube, oval, linear, mix } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-3.5, 5.2, 12], to: [0, 0.85, 0], fov: 26, size: 1000 };

export function build() {
  const m = new Laid(), light = linear('#e8b860'), dark = linear('#b87830'), green = paint('#3a8a3e', 0.2), X = 3, Z = 1.9;
  const hill = (x, z, cx, cz, w, d, h) => h * Math.exp(-(((x - cx) / w) ** 2) - ((z - cz) / d) ** 2), H = (x, z) => 0.3 + hill(x, z, -1.5, -1.0, 1.0, 0.6, 1.0) + hill(x, z, 1.1, -1.2, 1.25, 0.55, 1.35) + hill(x, z, 2.6, 0.1, 0.8, 0.6, 0.45) + hill(x, z, -2.6, 0.4, 0.7, 0.6, 0.3) + 0.018 * Math.sin(z * 14 + 2.5 * Math.sin(x * 1.6));
  m.part('sand', () => {
    mesh(m, Array.from({ length: 41 }, (_, i) => Array.from({ length: 49 }, (_, j) => { const x = -X + (2 * X * j) / 48, z = Z - (2 * Z * i) / 40; return [x, H(x, z), z]; })), { mat: { color: '#d9a24a', gloss: 0.03, skin: ([x, y, z]) => mix(dark, light, 0.62 + (H(x + 0.05, z) - H(x - 0.05, z)) * 4.5 + 0.12 * Math.sin(z * 14 + 2.5 * Math.sin(x * 1.6))) }, ring: false, both: false, flip: false });
    const wall = (f) => mesh(m, [0, 1].map(k => Array.from({ length: 81 }, (_, j) => { const [x, z] = f(j / 80); return [x, k ? H(x, z) : 0, z]; })), { mat: paint('#a8682c', 0.03), ring: false }); wall(u => [-X, -Z + 2 * Z * u]); wall(u => [-X + 2 * X * u, Z]);
  });
  const cactus = (x, z, k) => m.move(at(x, H(x, z) - 0.05, z), () => { const s = (pts, r) => { tube(m, smooth(pts.map(p => p.map(v => v * k)), 24), r * k, green, { n: 24 }); }; s([[-0.1, 0.85, 0], [-0.42, 0.88, 0], [-0.52, 1.05, 0], [-0.53, 1.5, 0]], 0.13); s([[0.1, 1.1, 0], [0.4, 1.12, 0], [0.5, 1.3, 0], [0.51, 1.75, 0]], 0.12); s([[0, 0, 0], [0, 1.2, 0], [0, 2.2, 0]], 0.2); for (const a of [-0.9, -0.3, 0.3, 0.9]) m.hose({ pts: [0.1, 0.7, 1.4, 2.2].map(y => [0.2 * k * Math.sin(a), y * k, 0.2 * k * Math.cos(a)]), r: 0.012, mat: paint('#1f5f2a'), noShadow: true }); });
  m.part('cactuses', () => { cactus(1.75, -0.1, 0.72); cactus(-0.75, 0.5, 1.05); });
  m.part('rocks', () => { for (const [x, z, a, b] of [[0.55, 1.0, 0.36, 0.25], [0.98, 1.15, 0.2, 0.14], [-2.1, 1.1, 0.24, 0.17]]) oval(m, [x, H(x, z) + b * 0.4, z], [a, b, a * 0.75], paint('#8a5236', 0.08), { sq: 3, n: 20, rows: 10 }); });
  return m;
}
