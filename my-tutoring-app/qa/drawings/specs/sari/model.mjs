/** A sari as it is worn: a short blouse, a pleated skirt, and the end of the cloth drawn over the shoulder. Decimetres divided by two. */
import { paint } from '../../kit/materials.mjs';
import { linear, mesh, mix, oval, smooth, tube } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-0.9, 1.2, 10.5], to: [0.05, -0.12, 0], fov: 22, size: 900 }, ground = false;
const green = linear('#0e7a5a'), deep = linear('#07503a'), cloth = paint('#0e7a5a', 0.2), gold = { color: '#e2ab34', metal: 0.4, gloss: 0.55 }, blouse = paint('#b3204f', 0.15), dark = paint('#5e1029', 0.05);

export function build() {
  const m = new Laid(), N = 132;
  const W = (y) => 0.46 + 0.52 * ((0.42 - y) / 2.25) ** 0.7, D = (y) => 0.27 + 0.33 * ((0.42 - y) / 2.25), pleat = (a, y) => 1 + 0.075 * Math.max(0, (0.42 - y) / 2.25) ** 0.7 * Math.sin(a * 26) * Math.exp(-(((a - 1.75) / 0.5) ** 2)) + 0.03 * Math.sin(a * 9) * Math.max(0, (0.42 - y) / 2.25);
  const row = (y, k = 1) => Array.from({ length: N }, (_, j) => { const a = (j / N) * 2 * Math.PI, q = pleat(a, y) * k; return [W(y) * q * Math.cos(a), y, D(y) * q * Math.sin(a)]; });
  m.part('inside', () => mesh(m, [row(-1.83, 0.97), row(-1.6, 0.97)], { mat: paint('#04301f', 0.03), both: true }));
  m.part('skirt', () => { const c = { color: '#0e7a5a', gloss: 0.2, skin: ([x, y, z]) => mix(green, deep, 0.35 + 0.35 * Math.sin(Math.atan2(z / D(Math.min(0.41, y)), x / W(Math.min(0.41, y))) * 26 + 1.5) * Math.exp(-(((Math.atan2(z, x) - 1.6) / 0.6) ** 2))) }; mesh(m, Array.from({ length: 24 }, (_, i) => row(0.42 - (i / 23) * 2.05)), { mat: c }); mesh(m, Array.from({ length: 6 }, (_, i) => row(-1.62 - (i / 5) * 0.21, 1.012)), { mat: gold }); });
  m.part('neck', () => m.ext({ pts: Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * 6.2832; return [0.27 * Math.cos(a), 1.52 + 0.1 * Math.sin(a)]; }), from: -0.16, to: -0.12, mat: dark }));
  m.part('sleeves', () => { for (const s of [-1, 1]) { tube(m, [[s * 0.47, 1.42, 0], [s * 0.6, 1.2, 0], [s * 0.69, 0.96, 0.02]], 0.19, blouse, { n: 28, flat: 0.85 }); } });
  m.part('blouse', () => mesh(m, Array.from({ length: 20 }, (_, i) => { const y = 0.36 + (i / 19) * 1.22; return Array.from({ length: 33 }, (_, j) => { const u = j / 16 - 1, neck = Math.abs(u) < 0.5 ? 1.24 + 0.36 * (Math.abs(u) / 0.5) ** 2.4 : 1.6 - 0.2 * (Math.abs(u) - 0.5) * 2, yy = Math.min(y, neck), w = 0.42 + 0.1 * Math.sin((Math.max(0, yy - 0.5) / 1.08) * 2.2); return [u * w, yy, 0.27 * Math.sqrt(Math.max(0, 1 - (u * 0.995) ** 2)) * (1 - 0.2 * Math.max(0, yy - 1.2) * 2)]; }); }), { mat: blouse, ring: false }));
  // The end of the cloth: from the hip on one side, across the front, over the other shoulder.
  m.part('drape', () => {
    const lo = smooth([[-0.56, 0.12, 0.28], [-0.2, 0.2, 0.42], [0.22, 0.6, 0.42], [0.46, 1.1, 0.32], [0.52, 1.5, 0.12]], 30), hi = smooth([[-0.5, 0.52, 0.2], [-0.2, 0.86, 0.36], [0.02, 1.2, 0.36], [0.16, 1.46, 0.26], [0.24, 1.66, 0.08]], 30);
    const on = (i, v, o = 0) => { const a = lo[i], b = hi[i]; return [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v, a[2] + (b[2] - a[2]) * v + 0.05 * Math.sin(Math.PI * v) + 0.022 * Math.sin(v * 24 + i * 0.1) + o]; };
    mesh(m, lo.map((_, i) => Array.from({ length: 22 }, (_, j) => on(i, j / 21))), { mat: cloth, ring: false });
    for (const v of [0.02, 0.98]) mesh(m, lo.map((_, i) => [-0.05, 0, 0.05].map(e => on(i, v + e, 0.02))), { mat: gold, ring: false });
    // It hangs down behind the shoulder.
    mesh(m, Array.from({ length: 24 }, (_, i) => { const y = 1.56 - (i / 23) * 1.85; return Array.from({ length: 12 }, (_, j) => [0.5 + (0.3 + 0.12 * (i / 23)) * (j / 11), y - 0.25 * (j / 11), -0.1 + 0.2 * Math.min(1, i / 6) + 0.035 * Math.sin(j * 1.9)]); }), { mat: cloth, ring: false });
    mesh(m, Array.from({ length: 4 }, (_, i) => { const y = -0.12 - i * 0.06; return Array.from({ length: 12 }, (_, j) => [0.5 + 0.42 * (j / 11), y - 0.25 * (j / 11), 0.12 + 0.035 * Math.sin(j * 1.9)]); }), { mat: gold, ring: false });
  });
  return m;
}
