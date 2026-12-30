/** Pieces that several everyday drawings share: petals, a sunshade, a clock face, a puff of cloud. Use them with `Laid`. */
import { at, circle, rad, round, rect } from './solids.mjs';
import { M, paint } from './materials.mjs';
import { mesh, oval, tube, turned, smooth } from './shapes.mjs';
import { arc, written } from './laid.mjs';

/** One petal lying toward the child, from (x, y) in direction `deg`. `notch` dents its tip, `cup` lifts its sides, `lift` its tip. */
export function petal(m, [x, y, z], deg, len, wide, mat, { notch = 0, cup = 0.25, lift = 0.15, full = 0.62, rows = 18, half = 6, ...more } = {}) {
  const c = Math.cos(rad(deg)), s = Math.sin(rad(deg));
  return mesh(m, Array.from({ length: rows + 1 }, (_, i) => { const t = i / rows; return Array.from({ length: half * 2 + 1 }, (_, j) => {
    const v = j / half - 1, w = wide * Math.max(0.02, Math.sin(Math.PI * Math.min(1, 0.04 + 0.96 * t ** full))) ** 0.62, l = len * t * (1 - notch * t ** 3 * (1 - Math.min(1, Math.abs(v) * 1.8)));
    return [x + c * l - s * v * w, y + s * l + c * v * w, z + lift * Math.sin((t * Math.PI) / 2) + cup * w * v * v];
  }); }), { mat, ring: false, ...more });
}

/** The cloth of a sunshade, `R` wide and `H` high, open at the bottom, in `n` strips of taking-turns colours. The far side comes first. */
export function canopy(m, R, H, mats, { n = 10, y = 0, under = paint('#8a7f72', 0.05) } = {}) {
  const pt = (t, a, k = 1) => { const q = ((a * n) / (2 * Math.PI)) % 1, sag = 1 - 0.045 * Math.sin(Math.PI * ((q + 1) % 1)) * t; return [R * k * Math.sin((t * Math.PI) / 2.15) * 1.006 * sag * Math.cos(a), y + H * Math.cos((t * Math.PI) / 2.1) ** 0.9 * k, R * k * Math.sin((t * Math.PI) / 2.15) * sag * Math.sin(a)]; };
  mesh(m, Array.from({ length: 10 }, (_, i) => Array.from({ length: 60 }, (_, j) => pt(0.3 + (0.7 * i) / 9, (j / 60) * 2 * Math.PI, 0.985))), { mat: under, flip: true });
  const list = Array.from({ length: n }, (_, k) => k).sort((a, b) => Math.sin(((a + 0.5) / n) * 2 * Math.PI) - Math.sin(((b + 0.5) / n) * 2 * Math.PI));
  for (const k of list) mesh(m, Array.from({ length: 14 }, (_, i) => Array.from({ length: 9 }, (_, j) => pt(0.002 + (0.998 * i) / 13, ((k + (j / 8) * 0.999) / n) * 2 * Math.PI))), { mat: mats[k % mats.length], ring: false, both: false, flip: false });
}

/** A round wall clock facing the child, showing `hour` o'clock, with its numbers. */
export function wallClock(m, hour, rim) {
  const ink = paint('#1b222d', 0.2), face = paint('#e6e7e4', 0.25);
  m.part('case', () => { m.ext({ pts: circle(1.5, 96), from: -0.2, to: 0.12, bevel: 0.07, mat: rim, crease: 60 }); });
  m.part('face', () => { m.ext({ pts: circle(1.32, 90), from: 0.12, to: 0.13, mat: face, crease: 60 });
    for (let i = 0; i < 60; i++) { const a = (i / 60) * 2 * Math.PI, r0 = i % 5 ? 1.23 : 1.18; m.lines([[[r0 * Math.sin(a), r0 * Math.cos(a)], [1.27 * Math.sin(a), 1.27 * Math.cos(a)]]], 0.13, i % 5 ? 0.014 : 0.035, ink); }
    for (let h = 1; h <= 12; h++) { const a = (h / 12) * 2 * Math.PI; m.lines(written(String(h), 0.98 * Math.sin(a), 0.98 * Math.cos(a), 0.21, { gap: 0.22 }), 0.13, 0.04, ink); } });
  m.part('hands', () => { const hand = (deg, l, w, z) => m.move(at(0, 0, 0, -deg), () => m.ext({ pts: [[-w, -0.16], [w, -0.16], [w * 0.75, l * 0.85], [0, l], [-w * 0.75, l * 0.85]], from: z, to: z + 0.03, bevel: 0.008, mat: ink })); hand(0, 0.8, 0.042, 0.2); hand(hour * 30, 0.56, 0.065, 0.25); m.ext({ pts: circle(0.1, 30), from: 0.28, to: 0.33, bevel: 0.02, mat: paint('#c22230', 0.6) }); });
}

/** Clouds made of round puffs: [x, y, z, r]. */
export const PUFFS = [[-1.12, 0.22, -0.1, 0.5], [1.15, 0.2, -0.1, 0.52], [-0.55, 0.72, -0.1, 0.62], [0.42, 0.8, -0.1, 0.72], [-0.62, 0.2, 0.2, 0.6], [0.66, 0.22, 0.2, 0.62], [0.02, 0.26, 0.38, 0.66]];
export const puffs = (m, mat, list = PUFFS) => list.forEach(([x, y, z, r]) => oval(m, [x, y, z], [r * 1.12, r * 0.95, r], mat, { n: 34, rows: 17 }));

/** A flame standing at [x, y, z], `h` high. */
export function flame(m, [x, y, z], h, mats = ['#f08a12', '#ffc63a', '#fff3c0']) {
  mats.forEach((color, i) => { const k = [1, 0.7, 0.4][i] * h; m.move(at(x, y + 0.03 * i * h, z + 0.02 * i), () => turned(m, smooth([[0.001, 0], [0.16, 0.05], [0.24, 0.24], [0.17, 0.52], [0.07, 0.78], [0.001, 1]], 20).map(([r, q]) => [r * k, q * k]), { n: 24, mat: { color, glow: 1, gloss: 0 }, noShadow: true })); });
}
/** A round clay or steel wheel seen from its side, with spokes: for trains, carts and bikes. */
export function spoked(m, x, y, r, z, { n = 10, rim, spoke, hub = rim, width = 0.12, tyre = r * 0.12, turn = 0 }) {
  m.move(at(x, y, 0, turn), () => {
    m.ext({ pts: circle(r, 60), holes: [circle(r - tyre, 52).reverse()], from: z - width, to: z, bevel: width * 0.2, mat: rim, crease: 60 });
    for (let i = 0; i < n; i++) m.move(at(0, 0, 0, (i * 360) / n), () => m.box({ x: [r * 0.1, r - tyre * 0.8], y: [-r * 0.04, r * 0.04], z: [z - width * 0.7, z - width * 0.2], bevel: r * 0.012, mat: spoke }));
    m.ext({ pts: circle(r * 0.2, 32), from: z - width, to: z + width * 0.25, bevel: r * 0.03, mat: hub });
  });
}
export { arc, round, rect, tube };

/** A plain building with rows of windows on its front and its left side. `lit(i)` says which windows shine. */
export function building(m, { x, y = [0, 1], z, mat, glass = paint('#2f7fb5', 0.8), glow = { color: '#ffd978', glow: 0.9, gloss: 0 }, rows, cols, side = 2, lit = () => false, gap = 0.3, top = 0.12, bevel = 0.03, ...more }) {
  m.box({ x, y, z, bevel, mat, ...more });
  const h = (y[1] - y[0] - top * 2) / rows, w = (x[1] - x[0] - top * 1.4) / cols, d = (z[1] - z[0] - top * 1.4) / side;
  for (let r = 0, i = 0; r < rows; r++) {
    const y0 = y[0] + top + h * (r + gap / 2), y1 = y0 + h * (1 - gap);
    for (let c = 0; c < cols; c++, i++) { const a = x[0] + top * 0.7 + w * (c + gap / 2), b = a + w * (1 - gap); m.paint({ p: rect(a, y0, b, y1).map(q => [...q, z[1]]), n: [0, 0, 1], mat: lit(i) ? glow : glass }); }
    for (let c = 0; c < side; c++, i++) { const a = z[0] + top * 0.7 + d * (c + gap / 2), b = a + d * (1 - gap); m.paint({ p: [[x[0], y0, a], [x[0], y0, b], [x[0], y1, b], [x[0], y1, a]], n: [-1, 0, 0], mat: lit(i * 3 + 1) ? glow : glass }); }
  }
}

/** One leaf or petal in space: from `at` it goes out along the heading `deg`, rising by `rise(t)` and reaching `out(t)`, with sides lifted by `cup`. */
export function blade(m, at0, deg, { out, rise, wide, cup = 0.1, ruffle = 0, mat, n = 14, k = 4, ...more }) {
  const c = Math.cos(rad(deg)), s = Math.sin(rad(deg));
  return mesh(m, Array.from({ length: n + 1 }, (_, i) => { const t = i / n, w = wide(t); return Array.from({ length: k * 2 + 1 }, (_, j) => { const v = j / k - 1, o = out(t), h = rise(t) + cup * w * v * v + ruffle * t * t * Math.sin(v * 7 + deg); return [at0[0] + c * o - s * v * w, at0[1] + h, at0[2] + s * o + c * v * w]; }); }), { mat, ring: false, ...more });
}

/** A shut hardback standing a little turned, its spine to the left. */
export function shutBook(m, color, dark, badge) {
  const cover = paint(color, 0.4), dk = paint(dark, 0.3), gold = { color: '#dba520', metal: 0.6, gloss: 0.7 }, W = 2.1, H = 2.9;
  m.part('back', () => m.box({ x: [0, W], y: [0, H], z: [-0.42, -0.34], bevel: 0.02, mat: cover }));
  m.part('pages', () => { m.box({ x: [0.05, W - 0.1], y: [0.07, H - 0.07], z: [-0.34, -0.06], mat: paint('#e6dcc0', 0.05) }); for (let i = 1; i < 8; i++) { const z = -0.34 + i * 0.035; m.paint({ p: [[0.05, H - 0.07, z], [W - 0.1, H - 0.07, z]], n: [0, 1, 0], mat: paint('#a89c7c'), width: 0.01, opacity: 0.7 }); } });
  m.part('spine', () => m.box({ x: [-0.1, 0.08], y: [0, H], z: [-0.42, 0.02], r: 0.05, bevel: 0.04, mat: dk }));
  m.part('front', () => { m.box({ x: [0, W], y: [0, H], z: [-0.06, 0.02], bevel: 0.02, mat: cover }); m.lines([[[0.2, 0.05], [0.2, H - 0.05]]], 0.02, 0.05, dk); const f = round(rect(0.38, 0.2, W - 0.16, H - 0.2), 0.1); m.lines([[...f, f[0]]], 0.02, 0.035, gold); m.marks([badge], 0.02, gold); m.marks([[0.5, 0.5], [0.34, 0.34]].map(([y, w]) => rect(1.16 - w, y, 1.16 + w, y + 0.07)), 0.02, gold); });
}

/** A globe of radius `R` coloured by `skin(lon, lat)` (degrees; lon 0 faces the child, east to the right). */
export function globe(m, R, color, skin, { n = 96, rows = 48, tilt = 0, gloss = 0.15, glow = 0.05 } = {}) {
  const T = rad(tilt), c = Math.cos(T), s = Math.sin(T);
  mesh(m, Array.from({ length: rows + 1 }, (_, i) => { const v = (i / rows - 0.5) * Math.PI * 0.9995; return Array.from({ length: n }, (_, j) => { const a = (j / n) * 2 * Math.PI, x = R * Math.cos(v) * Math.cos(a), y = R * Math.sin(v); return [x * c - y * s, x * s + y * c, R * Math.cos(v) * Math.sin(a)]; }); }), { mat: { color, gloss, glow, skin: ([X, Y, z]) => { const x = X * c + Y * s, y = -X * s + Y * c; return skin((Math.atan2(x, z) * 180) / Math.PI, (Math.asin(Math.max(-1, Math.min(1, y / R))) * 180) / Math.PI); } }, noShadow: true });
}
/** A sharp-edged patch on a globe: an outline in [lon, lat]. What lies behind the edge is drawn in to it. */
export function onGlobe(m, R, outline, mat, { tilt = 0, turn = 0, from = [0, 0, 1], lift = 1.003, ...more } = {}) {
  const T = rad(tilt), c = Math.cos(T), s = Math.sin(T), l = Math.hypot(...from), e = from.map(v => v / l), pts = outline.flatMap((p, i) => { const q = outline[(i + 1) % outline.length]; return [0, 0.25, 0.5, 0.75].map(k => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); }).map(([lon, lat]) => { const a = rad(lon + turn), b = rad(lat), x = Math.cos(b) * Math.sin(a), y = Math.sin(b), z = Math.cos(b) * Math.cos(a); return [x * c - y * s, x * s + y * c, z]; });
  let seen = 0;
  const p = pts.map(q => { const d = q[0] * e[0] + q[1] * e[1] + q[2] * e[2]; if (d > 0.13) { seen++; return q; } const f = q.map((v, i) => v - e[i] * (d - 0.13)), k = Math.hypot(...f); return f.map(v => v / k); });
  if (seen < 3) return;
  m.keep({ faces: [{ kind: 'cap', holes: [], n: e, p: p.map(q => m.point(q.map(v => v * R * lift))) }], mat, noShadow: true, ...more });
}

/** A sheet-metal road sign on a drilled steel post. `outline(k)`: its edge, `k` metres in from the rim, about (0, 0). `mark(z)` paints the face. */
export function roadSign(m, { outline, y = 2, edge, face, rim = 0.045, low = 0.4, high = 0.45, mark }) {
  m.part('post', () => {
    m.ext({ pts: rect(-0.045, 0, 0.045, y + high), from: -0.12, to: -0.03, bevel: 0.008, mat: M.steel });
    for (let i = 0; i < Math.floor((y - low) / 0.1); i++) m.paint({ p: circle(0.013, 12, 0, 0.09 + i * 0.1).map(q => [...q, -0.03]), n: [0, 0, 1], mat: M.gap });
  });
  m.part('sign', () => m.move(at(0, y), () => {
    m.ext({ pts: outline(0), from: -0.03, to: 0, bevel: 0.006, mat: edge });
    m.paint({ p: outline(rim).map(q => [...q, 0]), n: [0, 0, 1], mat: face });
    mark?.(0);
  }));
}
