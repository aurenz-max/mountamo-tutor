/** A striped tub of popcorn. Decimetres. */
import { Model, dot, unit } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';

export const view = { from: [-2.2, 3.0, 8], to: [0, 1.2, 0], fov: 23, size: 900 };
const red = paint('#b5101f', 0.25), white = paint('#dde1e7', 0.25), corn = [{ color: '#e6d9a8', gloss: 0.1 }, { color: '#ded0a0', gloss: 0.1 }, { color: '#e3c878', gloss: 0.12 }];

export function build() {
  const m = new Model(), rnd = dice(33), H = 1.75, a = 0.66, b = 0.9, K = 9;
  const side = (px, py) => { const e = (k, y) => { const w = a + (b - a) * (y / H); return px([(k * 2 - 1) * w, y, w]); };
    for (let i = 0; i < K; i++) { const top = (k) => H + 0.05 * Math.abs(Math.sin(k * K * Math.PI)), p = [e(i / K, 0), e((i + 1) / K, 0), ...Array.from({ length: 7 }, (_, q) => { const k = (i + 1 - q / 6) / K; return e(k, top(k)); })]; m.keep({ faces: [{ kind: 'cap', holes: [], p: p.map(q => m.point(q)), n: m.dir(py) }], mat: i % 2 ? white : red, tag: 'tub', over: 'pop' }); } };
  m.part('tub', () => { side(p => p, unit([0, -(b - a) / H, 1])); side(([x, y, z]) => [-z, y, x], unit([-1, -(b - a) / H, 0])); });
  // A popped grain is a cluster of soft lobes.
  const pop = (x, y, z, r, i, o) => { const s = i * 1.7, c = Array.from({ length: 4 }, (_, k) => [Math.cos(s + k * 1.57), 0.5 * Math.sin(s * 3 + k * 2), Math.sin(s + k * 1.57)]); mesh(m, Array.from({ length: 13 }, (_, p) => { const v = (p / 12) * Math.PI; return Array.from({ length: 22 }, (_, q) => { const w = (q / 22) * 2 * Math.PI, d = [Math.sin(v) * Math.cos(w), Math.cos(v), Math.sin(v) * Math.sin(w)], k = r * (0.62 + 0.45 * Math.max(...c.map(e => dot(d, unit(e)))) ** 3); return [x + d[0] * k, y + d[1] * k, z + d[2] * k]; }); }), { mat: corn[i % 5 === 0 ? 2 : i % 2], ...o }); };
  m.part('popcorn', () => { const all = []; for (let i = 0; i < 74; i++) { const u = (i + 0.5) / 74, r = 0.98 * Math.sqrt(u), q = i * 2.39996, x = r * Math.cos(q) * 0.86, z = r * Math.sin(q) * 0.86; all.push([x, 1.72 + 0.62 * (1 - r * r) + 0.1 * rnd(), z, 0.2 + 0.04 * rnd(), i]); }
    all.sort((p, q) => p[2] * 0.9 + p[1] * 0.5 - q[2] * 0.9 - q[1] * 0.5).filter(p => p[2] > -0.65).forEach(([x, y, z, r, i], k, l) => pop(x, y, z, r, i, { tag: 'pop', order: k })); pop(1.25, 0.16, 0.75, 0.2, 3, {}); pop(1.05, 0.15, 1.2, 0.19, 8, {}); });
  return m;
}
