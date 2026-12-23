/** A yellow sponge with a green scrubbing side. Centimetres divided by three. */
import { Model, circle, rect, round, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { dice } from '../../kit/parts.mjs';

export const view = { from: [-2.4, 3.8, 7.4], to: [0.02, 0.45, 0], fov: 22, size: 850 };
const yellow = { color: '#d9a80c', gloss: 0.05 }, green = { color: '#2c7a3c', gloss: 0.03 }, hole = paint('#8f6604', 0), deep = paint('#6e4c02', 0);

export function build() {
  const m = new Model(), W = 1.45, D = 0.85, Y0 = 0, Y1 = 0.72, Y2 = 0.95, rnd = dice(11);
  m.move(turnY(10), () => {
    m.part('sponge', () => { m.ext({ pts: round(rect(-W, -D, W, D), 0.16), axis: 'y', from: Y0, to: Y1, bevel: 0.05, mat: yellow, tag: 'yellow' }); });
    m.part('scrubber', () => { m.ext({ pts: round(rect(-W, -D, W, D), 0.16), axis: 'y', from: Y1, to: Y2, bevel: 0.04, mat: green, over: 'yellow', tag: 'green' }); });
    // Holes of every size show in the sides; flecks show in the green top.
    const faces = [[], []], blob = (r) => { const k = rnd() * 6; return circle(1, 14).map(([a, b]) => { const e = r * (1 + 0.09 * Math.sin(3 * Math.atan2(b, a) + k)); return [a * e * 1.25, b * e]; }); };
    const put = (f, n, to, r) => { const p = blob(r); for (const [k, s, dy] of [[0, 1, 0], [1, 0.72, r * 0.16]]) faces[k].push({ kind: 'cap', holes: [], n: m.dir(n), p: p.map(([a, b]) => m.point(to(f[0] + a * s, f[1] + b * s + dy))) }); };
    const sizes = [0.075, 0.06, 0.05, ...Array(12).fill(0.036), ...Array(60).fill(0.02)], place = (w, h, y0, mk, scale = 1) => { const got = []; for (const r of sizes) for (let t = 0; t < 30; t++) { const x = (rnd() * 2 - 1) * (w - r * 1.6), y = y0 + r + rnd() * (h - 2 * r); if (got.some(([a, b, q]) => Math.hypot(a - x, b - y) < (q + r) * 1.35)) continue; got.push([x, y, r]); mk([x, y], r * scale); break; } };
    place(W - 0.17, 0.58, 0.07, (f, r) => put(f, [0, 0, 1], (x, y) => [x, y, D + 0.002], r)); place(D - 0.17, 0.58, 0.07, (f, r) => put(f, [-1, 0, 0], (x, y) => [-W - 0.002, y, x], r));
    m.part('holes', () => { m.keep({ faces: faces[0], mat: hole, over: ['yellow'], noShadow: true, tag: 'hole' }); m.keep({ faces: faces[1], mat: deep, over: ['yellow', 'hole'], noShadow: true }); });
    m.part('flecks', () => { for (const [c, k] of [['#1f5f2c', 0], ['#4b9c5a', 1]]) { const f = []; for (let i = 0; i < 90; i++) { const x = (rnd() * 2 - 1) * (W - 0.12), z = (rnd() * 2 - 1) * (D - 0.12), a = rnd() * 3.14, l = 0.05 + rnd() * 0.05, w = 0.008, u = Math.cos(a), v = Math.sin(a); f.push({ kind: 'cap', holes: [], n: [0, 1, 0], p: [[x - l * u - w * v, z - l * v + w * u], [x + l * u - w * v, z + l * v + w * u], [x + l * u + w * v, z + l * v - w * u], [x - l * u + w * v, z - l * v - w * u]].map(([a1, b1]) => m.point([a1, Y2 + 0.001, b1])).reverse() }); } m.keep({ faces: f, mat: paint(c, 0), over: ['green', ...(k ? ['f0'] : [])], tag: `f${k}`, noShadow: true }); } });
  });
  return m;
}
