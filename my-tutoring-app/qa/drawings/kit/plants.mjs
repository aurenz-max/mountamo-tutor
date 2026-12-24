/** What is inside plants, fruits and seeds, for their look inside (views.mjs): pips, stones, thin tubes, roots and juicy pieces. */
import { add, dot, mean, sub, unit, vertsOf } from './solids.mjs';
import { mesh, oval, smooth, tube } from './shapes.mjs';
import { dice } from './parts.mjs';

/** Every lit piece starts pale, so its view's hue shows bright. */
export const LIT = { color: '#eef2f7', gloss: 0.35 };
/** Gives pieces of one part their own names: `name(p)` is asked for each tile, by its middle. */
export function carve(m, part, name) {
  m.solids = m.solids.flatMap((s) => {
    if (s.part !== part) return [s];
    const kinds = new Map(), put = (k, f) => kinds.set(k, [...(kinds.get(k) ?? []), f]);
    for (const f of s.faces) { if (!f.quads) { put(name(mean(f.p)), f); continue; } const by = new Map(); for (const q of f.quads) { const k = name(mean(q.p)); by.set(k, [...(by.get(k) ?? []), q]); } for (const [k, quads] of by) put(k, { ...f, quads, p: quads[0].p, n: quads[0].n }); }
    return [...kinds].map(([k, faces], i) => ({ ...s, part: k, faces, ...(i ? { tag: undefined } : {}) }));
  });
  m.solids.forEach((s, i) => { s.id = i; });
  return m;
}
/** The middle of each piece whose tag fits, as [x, y, z]. */
export const middlesOf = (m, tag) => m.solids.filter(s => tag.test(s.tag ?? '')).map(s => mean(vertsOf(s)));
export const ball = (m, c, r, more) => oval(m, c, Array.isArray(r) ? r : [r, r, r], LIT, { n: 20, rows: 12, ...more });
/** A thin tube along a smooth line. */
export const line = (m, pts, r, more) => tube(m, pts.length > 2 ? smooth(pts, 26) : pts, r, LIT, { n: 10, ...more });
/** Two halves of a hard stone, with the front one taken off, and the seed that lies in it. */
export function stone(m, [x, y, z], [a, b, c]) {
  m.part('stone', () => {
    mesh(m, Array.from({ length: 21 }, (_, i) => { const v = (i / 20) * Math.PI; return Array.from({ length: 21 }, (_, j) => { const w = Math.PI + (j / 20) * Math.PI, wave = 1 + 0.04 * Math.sin(v * 9) * Math.sin(w * 7); return [x + a * wave * Math.sin(v) * Math.cos(w), y - b * Math.cos(v), z + c * wave * Math.sin(v) * Math.sin(w)]; }); }), { mat: LIT, ring: false });
    tube(m, Array.from({ length: 40 }, (_, i) => { const w = (i / 40) * 2 * Math.PI; return [x + a * Math.cos(w), y + b * Math.sin(w), z]; }), a * 0.12, LIT, { n: 10, loop: true });
  });
  m.part('seed', () => ball(m, [x, y, z + c * 0.12], [a * 0.55, b * 0.64, c * 0.42]));
}
/** The core of an apple or a pear: a star of five little rooms with two pips in each, and the tubes that fed the fruit. */
export function core(m, { y, r, h, top, bottom, wide }) {
  const on = (a, out, up) => [out * Math.cos(a), up, out * Math.sin(a)];
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * 2 * Math.PI + 0.35;
    m.part('rooms', () => tube(m, Array.from({ length: 28 }, (_, i) => { const w = (i / 28) * 2 * Math.PI; return on(a, r * 0.58 + r * 0.5 * Math.cos(w), y + h * Math.sin(w)); }), r * 0.075, LIT, { n: 8, loop: true, up: on(a + Math.PI / 2, 1, 0) }));
    m.part('pips', () => ball(m, on(a, r * 0.55, y - h * 0.05), [r * 0.17, h * 0.42, r * 0.17]));
    m.part('tubes', () => { for (const s of [0, 0.5]) { const w = a + (s * 2 * Math.PI) / 5; line(m, [[0, top, 0], on(w, wide * 0.35, y + (top - y) * 0.72), on(w, wide, y), on(w, wide * 0.4, y - (y - bottom) * 0.74), [0, bottom, 0]], r * 0.05); } });
  }
}
/** Juicy pieces round the middle of a lemon or an orange, along y. The ones nearest the child are taken out, so the pips show. */
export function wedges(m, view, { n = 9, R, from, to, pips = 6 }) {
  const eye = unit(sub(view.from, view.to));
  m.part('pieces', () => { for (let k = 0; k < n; k++) {
    const c = ((k + 0.5) / n) * 2 * Math.PI, w = Math.PI / n - 0.05;
    if (dot(m.dir([Math.cos(c), 0, Math.sin(c)]), eye) > 0.25) continue;
    mesh(m, Array.from({ length: 25 }, (_, i) => { const y = from + ((to - from) * i) / 24, r = Math.max(0.02, R(y)), a = Math.min(0.06, r * 0.4); return [[a, 0], ...Array.from({ length: 11 }, (_, j) => [r, -w + (j / 10) * 2 * w])].map(([q, d]) => [q * Math.cos(c + d), y, q * Math.sin(c + d)]); }), { mat: LIT });
  } });
  m.part('pips', () => { for (let i = 0; i < pips; i++) { const a = i * 2.1, y = from + (to - from) * (0.3 + 0.4 * (i / Math.max(1, pips - 1))); ball(m, [0.13 * Math.cos(a), y, 0.13 * Math.sin(a)], [0.05, 0.1, 0.05]); } });
}
/** Roots that spread and split below `at`. */
export function roots(m, [x, y, z], { n = 7, wide = 1, deep = 1, r = 0.04, seed = 3 } = {}) {
  const rnd = dice(seed);
  m.part('roots', () => { for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * Math.PI + 0.4, q = 0.7 + 0.3 * rnd(), tip = [x + wide * q * Math.cos(a), y - deep * (0.55 + 0.45 * rnd()), z + wide * q * 0.7 * Math.sin(a)], bend = [x + (tip[0] - x) * 0.45, y + (tip[1] - y) * 0.28, z + (tip[2] - z) * 0.45];
    line(m, [[x, y, z], bend, tip], (t) => r * (1 - 0.8 * t));
    for (const s of [-1, 1]) line(m, [bend, add(bend, sub(tip, bend), 0.35).map((v, c) => v + (c === 0 ? s * wide * 0.12 : 0)), [bend[0] + (tip[0] - bend[0]) * 0.5 + s * wide * 0.24, tip[1] + deep * 0.12 * (1 + rnd()), bend[2] + (tip[2] - bend[2]) * 0.5]], (t) => r * 0.5 * (1 - 0.75 * t), { n: 7 });
  } });
}
/** The middle of a flower: thin stalks that carry the pollen, round the place where the seeds grow. */
export function flowerMiddle(m, [x, y, z], { n = 6, high = 0.6, wide = 0.2, size = 0.05, egg = [0.13, 0.2, 0.13] } = {}) {
  m.part('seeds', () => ball(m, [x, y, z], egg));
  m.part('pollen', () => { for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI + 0.3, t = [x + wide * Math.cos(a), y + high, z + wide * Math.sin(a)]; line(m, [[x + egg[0] * 0.7 * Math.cos(a), y - egg[1] * 0.6, z + egg[0] * 0.7 * Math.sin(a)], [x + wide * 0.85 * Math.cos(a), y + high * 0.45, z + wide * 0.85 * Math.sin(a)], t], size * 0.28); ball(m, t, [size * 0.7, size * 1.5, size * 0.7], { n: 12, rows: 8 }); } });
}
export { dice };
