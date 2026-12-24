/**
 * For things built up in layers (a clock on its case, a label on a jar): pieces are painted in the order they are made, so
 * make the far ones first. Also outlines and lettering that many everyday things share. `on: '<tag>'` works as in `Model`.
 */
import { Model } from './solids.mjs';

export class Laid extends Model {
  keep(s) {
    if (s.on) return super.keep(s);
    const n = this.solids.length, was = this.solids.map(q => q.tag).filter(Boolean);
    return super.keep({ ...s, tag: s.tag ?? `laid${n}`, over: was });
  }
  /** A flat shape facing the child at depth z. */
  flat(pts, z, mat, more = {}) { return this.keep({ faces: [{ kind: 'cap', holes: [], n: this.dir([0, 0, 1]), p: ccw(pts).map(([x, y]) => this.point([x, y, z])) }], mat, noShadow: true, ...more }); }
  /** Lines on the last piece, at depth z. */
  lines(list, z, width, mat, solid) { for (const l of list) this.paint({ p: l.map(([x, y]) => [x, y, z]), n: [0, 0, 1], mat, width }, solid); }
  /** Filled shapes on the last piece, at depth z. */
  marks(list, z, mat, solid) { for (const l of list) this.paint({ p: l.map(([x, y]) => [x, y, z]), n: [0, 0, 1], mat }, solid); }
}
const ccw = (p) => (p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) < 0 ? [...p].reverse() : p);

/** A camera for a thing that faces the child: `h` is the height it looks at, `up` and `side` how far it stands above and to the left. */
export const facing = (h = 0, { up = 1.8, side = 1.6, far = 9, size = 900 } = {}) => ({ from: [-side, h + up, far], to: [0, h, 0], fov: 24, size });

export const arc = (cx, cy, r, a0, a1, n = 24, ry = r) => Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [cx + r * Math.cos(a), cy + ry * Math.sin(a)]; });
export const ellipse = (cx, cy, rx, ry, n = 40) => arc(cx, cy, rx, 0, 360 * (1 - 1 / n), n - 1, ry);
export const starOf = (cx, cy, r, { inner = 0.42, n = 5 } = {}) => Array.from({ length: n * 2 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / n, q = i % 2 ? r * inner : r; return [cx + q * Math.cos(a), cy + q * Math.sin(a)]; });
export const heartOf = (cx, cy, s, n = 60) => Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * Math.PI; return [cx + (s / 16) * 16 * Math.sin(t) ** 3, cy + (s / 16) * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; });

const O = arc(0.5, 0.5, 0.5, 90, 450, 28);
const GLYPH = {
  0: [arc(0.5, 0.5, 0.42, 90, 450, 28, 0.5)], 1: [[[0.2, 0.78], [0.55, 1], [0.55, 0]]], 2: [[...arc(0.5, 0.7, 0.42, 165, -35, 14, 0.3), [0.05, 0], [0.95, 0]]], 3: [[...arc(0.48, 0.75, 0.4, 150, -90, 14, 0.25), ...arc(0.48, 0.25, 0.44, 90, -150, 14, 0.25)]],
  4: [[[0.72, 0], [0.72, 1], [0.05, 0.3], [0.98, 0.3]]], 5: [[[0.88, 1], [0.2, 1], [0.14, 0.56], ...arc(0.48, 0.31, 0.44, 125, -145, 16, 0.31)]], 6: [[[0.8, 0.98], [0.3, 0.65], ...arc(0.5, 0.3, 0.42, 150, 510, 22, 0.3)]], 7: [[[0.06, 1], [0.94, 1], [0.38, 0]]],
  8: [arc(0.5, 0.75, 0.34, 90, 450, 20, 0.25), arc(0.5, 0.25, 0.42, 90, 450, 20, 0.25)], 9: [[[0.24, 0.02], [0.72, 0.36], ...arc(0.5, 0.7, 0.42, -30, 330, 22, 0.3)]],
  A: [[[0, 0], [0.5, 1], [1, 0]], [[0.2, 0.36], [0.8, 0.36]]], B: [[[0, 0], [0, 1], ...arc(0.5, 0.76, 0.4, 90, -90, 10, 0.24), ...arc(0.5, 0.26, 0.48, 90, -90, 10, 0.26), [0, 0]], [[0, 0.52], [0.5, 0.52]]], C: [arc(0.55, 0.5, 0.55, 50, 310, 24, 0.5)], D: [[[0, 0], [0, 1], ...arc(0.4, 0.5, 0.6, 90, -90, 16, 0.5), [0, 0]]],
  E: [[[0.9, 1], [0, 1], [0, 0], [0.9, 0]], [[0, 0.5], [0.75, 0.5]]], F: [[[0.9, 1], [0, 1], [0, 0]], [[0, 0.5], [0.75, 0.5]]], G: [[...arc(0.55, 0.5, 0.55, 50, 340, 24, 0.5), [1.05, 0.45], [0.62, 0.45]]], H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]], I: [[[0.5, 0], [0.5, 1]]],
  K: [[[0, 0], [0, 1]], [[0.92, 1], [0, 0.42]], [[0.3, 0.6], [1, 0]]], L: [[[0, 1], [0, 0], [0.9, 0]]], M: [[[0, 0], [0, 1], [0.5, 0.35], [1, 1], [1, 0]]], N: [[[0, 0], [0, 1], [1, 0], [1, 1]]], O: [O], P: [[[0, 0], [0, 1], ...arc(0.45, 0.74, 0.48, 90, -90, 12, 0.26), [0, 0.48]]],
  R: [[[0, 0], [0, 1], ...arc(0.45, 0.74, 0.48, 90, -90, 12, 0.26), [0, 0.48]], [[0.45, 0.48], [0.98, 0]]], S: [[...arc(0.5, 0.75, 0.42, 40, 270, 14, 0.25), ...arc(0.5, 0.25, 0.44, 90, -140, 14, 0.25)]], T: [[[0, 1], [1, 1]], [[0.5, 1], [0.5, 0]]], U: [[[0, 1], [0, 0.35], ...arc(0.5, 0.35, 0.5, 180, 360, 14, 0.35), [1, 1]]], X: [[[0, 0], [1, 1]], [[0, 1], [1, 0]]], Z: [[[0, 1], [1, 1], [0, 0], [1, 0]]],
};
/** Strokes that write `text` with its middle at (cx, cy) and capitals `h` tall. Paint them with `lines`. */
export function written(text, cx, cy, h, { wide = 0.62, gap = 0.3 } = {}) {
  const step = h * (wide + gap), x0 = cx - (step * text.length - h * gap) / 2;
  return [...text].flatMap((ch, i) => (GLYPH[ch] ?? []).map(l => l.map(([x, y]) => [x0 + i * step + x * h * wide, cy + (y - 0.5) * h])));
}
