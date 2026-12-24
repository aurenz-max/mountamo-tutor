/** A pink dress. Decimetres divided by two. */
import { Model, add, circle, cross, sub, unit } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, oval, seen, tube } from '../../kit/shapes.mjs';

export const view = { from: [-0.9, 1.4, 10], to: [0, -0.02, 0], fov: 21, size: 780 }, ground = false;
const pink = { color: '#cf4a82', gloss: 0.12 }, dot2 = paint('#efe4ea', 0.1), white = paint('#e4dfe6', 0.12);

export function build() {
  const m = new Model(), W = (y) => (y > 0.45 ? 0.5 + 0.12 * Math.max(0, y - 0.45) / 0.8 : 0.48 + 0.92 * ((0.45 - y) / 1.95) ** 0.8), fold = (a, y) => 1 + 0.075 * Math.sin(a * 11) * Math.max(0, (0.45 - y) / 1.95) ** 0.8, D = (y) => (y > 0.45 ? 0.27 : 0.27 + 0.42 * ((0.45 - y) / 1.95));
  const at2 = (a, y, k = 1) => [W(y) * k * fold(a, y) * Math.cos(a), y, D(y) * k * fold(a, y) * Math.sin(a)], row = (y, n = 132) => Array.from({ length: n }, (_, j) => at2((j / n) * 2 * Math.PI, y));
  m.part('inside', () => mesh(m, [row(-1.5), row(-1.3)].map(r => r.map(([x, y, z]) => [x * 0.97, y, z * 0.97])), { mat: paint('#7a1f48', 0.05), flip: true, both: true, tag: 'inside' }));
  m.part('skirt', () => mesh(m, Array.from({ length: 24 }, (_, i) => row(0.45 - (i / 23) * 1.95)), { mat: pink, over: 'inside', tag: 'skirt' }));
  // The neck is cut low in front, and the shoulders are bare at the sides.
  const top = (s) => mesh(m, Array.from({ length: 19 }, (_, i) => { const v = i / 18; return Array.from({ length: 31 }, (_, j) => { const u = j / 15 - 1, x0 = u * W(0.45), hi = Math.abs(u) > 0.42 && Math.abs(u) < 0.82 ? 1.38 : 0, neck = s > 0 ? 0.86 + 0.42 * (Math.abs(u) / 0.42) ** 2.6 : 1.12 + 0.18 * (Math.abs(u) / 0.42) ** 2.6, h = hi || (Math.abs(u) <= 0.42 ? neck : 1.38 - 0.42 * ((Math.abs(u) - 0.82) / 0.18) ** 0.6), y = 0.44 + (h - 0.44) * v; return [x0 * (1 + 0.14 * v), y, s * 0.27 * Math.sqrt(Math.max(0, 1 - (u * 0.999) ** 2)) * (1 - 0.45 * v * v)]; }); }), { mat: s > 0 ? pink : paint('#8a2654', 0.05), ring: false, over: s > 0 ? ['skirt', 'back', 'sleeve'] : ['inside', 'skirt'], tag: s > 0 ? 'top' : 'back' });
  m.part('top', () => top(-1));
  m.part('sleeves', () => { for (const s of [-1, 1]) oval(m, [s * 0.57, 1.2, 0], [0.24, 0.19, 0.2], pink, { n: 40, rows: 20, over: ['back', 'skirt'], tag: 'sleeve', shape: ([x, y, z]) => [x, y, z * (1 + 0.04 * Math.sin(x * 60))] }); });
  m.part('top', () => top(1));
  const o = { over: ['skirt', 'top', 'sleeve', 'back', 'inside'], noShadow: true };
  m.part('spots', () => { const f = []; for (let r = 0; r < 7; r++) { const y = 0.18 - r * 0.25; for (let k = 0; k < 15; k++) { const a = ((k + (r % 2) / 2) / 15) * Math.PI; if (a < 0.12 || a > 3.02) continue; const c = at2(a, y, 1.004), n = unit([Math.cos(a) / W(y), 0.25, Math.sin(a) / D(y)]); if (!seen(m, view, c, n)) continue; f.push({ kind: 'cap', holes: [], n: m.dir(n), p: (() => { const e = at2(a - 0.06, y), g = at2(a + 0.06, y), v = unit(sub(at2(a, y + 0.05), at2(a, y - 0.05))), u = unit(sub(e, g)), k = unit(cross(u, v)), o = add(c, k, 0.02); return circle(0.048, 14).map(([p, q]) => m.point(add(add(o, u, p), v, q))); })() }); } } m.keep({ faces: f, mat: dot2, ...o, tag: 'spot' }); });
  m.part('hem', () => tube(m, row(-1.49, 132).filter(([, , z]) => z > 0.1).sort((p, q) => q[0] - p[0]), 0.035, white, { n: 8, up: [0, 1, 0], over: [...o.over, 'spot'] }));
  m.part('sash', () => { mesh(m, [0.36, 0.38, 0.5, 0.52].map((y, i) => Array.from({ length: 64 }, (_, j) => { const a = (j / 64) * 2 * Math.PI, k = i % 3 ? 1.06 : 1.0; return [0.5 * k * Math.cos(a), y, 0.285 * k * Math.sin(a)]; })), { mat: white, over: [...o.over, 'spot'], tag: 'sash' }); const b = { over: [...o.over, 'spot', 'sash'] }, y = 0.44; for (const s of [-1, 1]) { mesh(m, Array.from({ length: 9 }, (_, i) => { const u = i / 8, w = 0.05 + 0.12 * Math.sin(u * 2.2); return Array.from({ length: 16 }, (_, j) => { const a = (j / 16) * 2 * Math.PI; return [s * (0.03 + 0.27 * u), y + 0.02 * u + w * Math.sin(a), 0.35 + 0.05 * Math.cos(a) * Math.sin(Math.PI * (0.15 + 0.8 * u))]; }); }), { mat: white, both: true, ...b, tag: 'bow' }); tube(m, [[s * 0.02, y, 0.35], [s * 0.1, y - 0.2, 0.38], [s * 0.17, y - 0.4, 0.4]], (u) => 0.045 + 0.02 * u, white, { n: 12, flat: 0.35, ...b, tag: 'bow' }); } oval(m, [0, y, 0.38], [0.065, 0.07, 0.05], white, { n: 18, rows: 10, over: [...b.over, 'bow'] }); });
  return m;
}

export const views = {
  topics: ['a dress', 'dresses'],
  whole: { says: 'You wear a dress from your shoulders to your knees.' },
  parts: {
    says: 'The sash goes round your middle. The skirt spins out when you turn.',
    shows: [
      { name: 'Sleeves', hue: 'cyan', of: ['sleeves'], tells: 'They cover the tops of your arms.', at: [-0.64, 1.19, -0.06] },
      { name: 'Top', hue: 'purple', of: ['top'], tells: 'It covers your chest.', at: [0.03, 0.81, 0] },
      { name: 'Sash', hue: 'amber', of: ['sash'], tells: 'It ties round your middle.', at: [-0.18, 0.43, 0.28] },
      { name: 'Skirt', hue: 'pink', of: ['skirt', 'spots'], tells: 'It is wide, so you can run.', at: [-0.34, -0.76, 0.18] },
    ],
  },
};
