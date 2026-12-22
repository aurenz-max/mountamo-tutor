/** Soft and curved shapes for everyday things: bowls and mugs, bent tubes, cushions, cloth. All are lit tile by tile, like `lathe`. */
import { add, cross, dot, mean, sub, unit } from './solids.mjs';

/** A smooth line through points of any width, `n` steps long. */
export function smooth(key, n = 30, closed = false) {
  const L = key.length, last = closed ? L : L - 1, at = (i) => (closed ? key[((i % L) + L) % L] : key[Math.max(0, Math.min(L - 1, i))]);
  return Array.from({ length: closed ? n : n + 1 }, (_, k) => {
    const t = (k / n) * last, i = Math.min(last - 1, Math.floor(t)), u = t - i, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    return b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u ** 3));
  });
}

/**
 * A skin over a grid of points [i][j]. `ring`: j runs round and closes. `loop`: i closes too (a hoop). The skin faces away from
 * the middle of its rings; an open sheet is seen from both sides.
 */
export function mesh(m, grid, { mat, ring = true, loop = false, flip = false, both = !ring, ...more }) {
  const g = grid.map(r => r.map(p => m.point(p))), quads = [], I = g.length, J = g[0].length;
  let out = 0; // the tiles all turn the same way, so one answer for the whole skin says which side is outside
  for (let i = 0; i < (loop ? I : I - 1); i++) {
    const a = g[i], b = g[(i + 1) % I], c = mean([...a, ...b]);
    for (let j = 0; j < (ring ? J : J - 1); j++) {
      const k = (j + 1) % J, p = [a[j], a[k], b[k], b[j]], x = cross(sub(p[2], p[0]), sub(p[3], p[1]));
      if (Math.hypot(...x) < 1e-9) continue;
      if (ring) out += dot(x, sub(mean(p), c));
      quads.push({ p, n: unit(x) });
    }
  }
  const other = quads.map(({ p, n }) => ({ p, n: [-n[0], -n[1], -n[2]] })), faces = (!both ? [(out < 0) !== flip ? other : quads] : [quads, other]).map(q => ({ kind: 'patch', quads: q, p: q[0].p, n: q[0].n }));
  return m.keep({ faces, mat, round: true, ...more });
}

/** A crisp mark on a curved surface: a flat outline [[u, v], ...] about `mid`, laid on by `on(u, v)`, which gives the point in space. */
export const decal = (m, pts, mid, on, mat, more = {}) => mesh(m, Array.from({ length: 7 }, (_, i) => pts.map(p => { const k = Math.max(1e-3, i / 6); return on(mid[0] + (p[0] - mid[0]) * k, mid[1] + (p[1] - mid[1]) * k); })), { mat, ring: true, both: true, ...more });

/** A bent bar along `pts`: `r` is its thickness, a number or (t) => number; `flat` squashes it across `up`. */
export function tube(m, pts, r, mat, { n = 18, up = [0, 0, 1], flat = 1, loop = false, ends = true, ...more } = {}) {
  const R = typeof r === 'function' ? r : () => r, L = pts.length, rings = pts.map((p, i) => {
    const d = unit(sub(pts[loop ? (i + 1) % L : Math.min(L - 1, i + 1)], pts[loop ? (i + L - 1) % L : Math.max(0, i - 1)])), a = unit(cross(d, up)), b = cross(a, d), q = R(i / (L - 1));
    return Array.from({ length: n }, (_, j) => { const w = (j / n) * 2 * Math.PI; return add(add(p, a, Math.cos(w) * q), b, Math.sin(w) * q * flat); });
  });
  if (!loop && ends) { // rounded ends
    const cap = (i, o) => { const d = unit(sub(pts[i], pts[o])), q = R(i / (L - 1)); return [0.35, 0.62, 0.82, 0.94, 0.999].map(s => rings[i].map(p => add(add(pts[i], sub(p, pts[i]), Math.sqrt(1 - s * s)), d, q * s * Math.min(1, flat)))); };
    const a = cap(0, 1).reverse(), b = cap(L - 1, L - 2);
    rings.unshift(...a); rings.push(...b);
  }
  return mesh(m, rings, { mat, loop, ...more });
}

/** A bowl, mug or pot turned from its outside and inside lines, bottom first and [radius, height]. Its hollow is painted before its near wall. */
export function vessel(m, { out, inn, mat, inside = mat, n = 56, tag = 'hollow', ...more }) {
  const turn = (line, o) => mesh(m, line.map(([r, y]) => Array.from({ length: n }, (_, j) => { const a = (j / n) * 2 * Math.PI; return [Math.max(1e-4, r) * Math.cos(a), y, Math.max(1e-4, r) * Math.sin(a)]; })), o);
  turn(inn, { mat: inside, flip: true, tag });
  return turn(out, { mat, over: tag, ...more });
}

/** A cushion: a box with full, soft sides. `sq` from 2 (an egg) up to 8 (nearly a box). `shape(p)` may move each point. */
export function cushion(m, { x, y, z, sq = 4, edge = 2.4, mat, shape = (p) => p, n = 48, rows = 22, ...more }) {
  const c = [x, y, z].map(([a, b]) => (a + b) / 2), h = [x, y, z].map(([a, b]) => (b - a) / 2), pow = (v, e) => Math.sign(v) * Math.abs(v) ** e;
  const grid = Array.from({ length: rows + 1 }, (_, i) => { const v = -Math.PI / 2 + (i / rows) * Math.PI, s = pow(Math.sin(v), 2 / edge), k = Math.max(1e-4, Math.cos(v)) ** (2 / edge);
    return Array.from({ length: n }, (_, j) => { const u = (j / n) * 2 * Math.PI; return shape([c[0] + h[0] * k * pow(Math.cos(u), 2 / sq), c[1] + h[1] * s, c[2] + h[2] * k * pow(Math.sin(u), 2 / sq)]); }); });
  return mesh(m, grid, { mat, ...more });
}
/** Linear colour from '#rrggbb', to mix in a material's skin(p). */
export { linear } from './light.mjs';
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * Math.max(0, Math.min(1, t)));

/** A shape turned from [radius, height] points, bottom first. `k(angle, y)` swells it: ridges, bumps, a pumpkin's ribs. */
export const turned = (m, line, { n = 64, k = () => 1, ...more }) => mesh(m, line.map(([r, y]) => Array.from({ length: n }, (_, j) => { const a = (j / n) * 2 * Math.PI, q = Math.max(1e-4, r) * k(a, y); return [q * Math.cos(a), y, q * Math.sin(a)]; })), more);

/** An egg shape: middle, half sizes. */
export const oval = (m, [x, y, z], [a, b, c], mat, more = {}) => cushion(m, { x: [x - a, x + a], y: [y - b, y + b], z: [z - c, z + c], sq: 2, edge: 2, mat, ...more });

/** True when a spot is turned to the camera. Small marks laid `over` a piece must be left out where they would be behind it. */
export const seen = (m, view, p, n) => dot(m.dir(n), sub(view.from, m.point(p))) > 0;
