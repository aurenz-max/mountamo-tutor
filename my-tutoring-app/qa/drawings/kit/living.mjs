/**
 * Draws a living body as SVG. The skin is lit by the same lamp and sky as the machines (light.mjs), with soft shadows it
 * throws on itself, and then traced: each step of light becomes one smooth outline. A moving drawing is a flip-book of such
 * tracings, one per moment, inside one SVG.
 */
import { availableParallelism } from 'node:os';
import { pathToFileURL } from 'node:url';
import { Worker, parentPort, workerData } from 'node:worker_threads';
import { KEY, hex, shade, stand } from './light.mjs';
import { add, cross, dot, sub, unit } from './solids.mjs';
import { skin } from './flesh.mjs';
import { camera } from './svg.mjs';
import { fillAt, halo, lineOf } from './night.mjs';

const SS = 2; // the drawing is lit at twice its size, then halved, so its edges are true

function basis(d) { const a = unit(Math.abs(d[1]) > 0.9 ? cross(d, [1, 0, 0]) : cross(d, [0, 1, 0])); return [a, cross(a, d), d]; }

/** Depth seen from a far lamp in direction `d`. */
export function lampMap(mesh, d, size) {
  const [a, b] = basis(d), n = mesh.nv, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), P = mesh.pos;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], u = x * a[0] + y * a[1] + z * a[2], v = x * b[0] + y * b[1] + z * b[2]; X[i] = u; Y[i] = v; Z[i] = x * d[0] + y * d[1] + z * d[2]; if (u < x0) x0 = u; if (u > x1) x1 = u; if (v < y0) y0 = v; if (v > y1) y1 = v; }
  const s = (size - 5) / Math.max(x1 - x0, y1 - y0), D = new Float32Array(size * size).fill(-1e9), T = mesh.tri;
  for (let i = 0; i < n; i++) { X[i] = (X[i] - x0) * s + 2; Y[i] = (Y[i] - y0) * s + 2; }
  for (let t = 0; t < mesh.nt; t++) {
    const i = T[t * 3], j = T[t * 3 + 1], k = T[t * 3 + 2]; fill(X[i], Y[i], X[j], Y[j], X[k], Y[k], size, size, (o, u, v, w) => { const z = Z[i] * u + Z[j] * v + Z[k] * w; if (z > D[o]) D[o] = z; });
  }
  return { D, size, s, x0, y0, a, b, d, open(x, y, z, bias, r = 0) {
    const u = (x * a[0] + y * a[1] + z * a[2] - x0) * s + 1.5, v = (x * b[0] + y * b[1] + z * b[2] - y0) * s + 1.5, q = x * d[0] + y * d[1] + z * d[2] + bias;
    const S = (u, v) => { const i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= size - 1 || j >= size - 1) return 1; const f = u - i, g = v - j, o = i + j * size; return ((D[o] < q) * (1 - f) + (D[o + 1] < q) * f) * (1 - g) + ((D[o + size] < q) * (1 - f) + (D[o + size + 1] < q) * f) * g; };
    if (!r) return S(u, v);
    let sum = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) sum += S(u + i * r, v + j * r);
    return sum / 25;
  } };
}

export function fill(ax, ay, bx, by, cx, cy, W, H, put) {
  const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  if (Math.abs(area) < 1e-9) return;
  const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), x1 = Math.min(W - 1, Math.floor(Math.max(ax, bx, cx) - 0.5)), y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), y1 = Math.min(H - 1, Math.floor(Math.max(ay, by, cy) - 0.5)), k = 1 / area, e = -1e-6;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const px = x + 0.5, py = y + 0.5, u = ((bx - px) * (cy - py) - (by - py) * (cx - px)) * k, v = ((cx - px) * (ay - py) - (cy - py) * (ax - px)) * k, w = 1 - u - v;
    if (u >= e && v >= e && w >= e) put(x + y * W, u, v, w);
  }
}

export const SKY = Array.from({ length: 44 }, (_, i) => { const y = 0.06 + 0.92 * ((i + 0.5) / 44), r = Math.sqrt(1 - y * y), a = i * 2.39996; return [r * Math.cos(a), y, r * Math.sin(a)]; });

/**
 * One moment, lit. Returns, for each material, how much of each spot it covers and how light it is there, plus the colours.
 * `paint(name, u, up, side, p)` gives the material's name, and optionally how much lighter or darker the spot is. A mark lying on something else is given as
 * two layers, [what is under it, the mark], and its material says `spot: true`. `upper` says which face of a feather or fin is seen.
 */
export function light(body, cam, { cell, mats, paint, box, ground = true, fill: least = 0.12 }) {
  const mesh = skin(body, cell), P = mesh.pos, n = mesh.nv, [bx, by, bw, bh] = box, W = bw * SS, H = bh * SS;
  const X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n);
  for (let i = 0; i < n; i++) { const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], q = cam.project(p); X[i] = (q[0] - bx) * SS; Y[i] = (q[1] - by) * SS; Z[i] = cam.depth(p); }
  const depth = new Float32Array(W * H).fill(1e9), hit = new Int32Array(W * H).fill(-1), U = new Float32Array(W * H), V = new Float32Array(W * H), T = mesh.tri;
  for (let t = 0; t < mesh.nt; t++) { const i = T[t * 3], j = T[t * 3 + 1], k = T[t * 3 + 2]; fill(X[i], Y[i], X[j], Y[j], X[k], Y[k], W, H, (o, u, v, w) => { const z = Z[i] * u + Z[j] * v + Z[k] * w; if (z < depth[o]) { depth[o] = z; hit[o] = t; U[o] = u; V[o] = v; } }); }
  // How much open sky each point of the skin sees.
  const open = new Float32Array(n), total = new Float32Array(n);
  for (const d of SKY) { const m = lampMap(mesh, d, 300), bias = 2.2 / m.s; for (let i = 0; i < n; i++) { let c = mesh.nrm[i * 3] * d[0] + mesh.nrm[i * 3 + 1] * d[1] + mesh.nrm[i * 3 + 2] * d[2]; if (c < 0) c = mesh.sheet[i] ? -c : 0; c += 0.05; total[i] += c; open[i] += c * m.open(P[i * 3] + mesh.nrm[i * 3] * bias, P[i * 3 + 1] + mesh.nrm[i * 3 + 1] * bias, P[i * 3 + 2] + mesh.nrm[i * 3 + 2] * bias, bias * 0.4); } }
  for (let i = 0; i < n; i++) open[i] = total[i] ? open[i] / total[i] : 1;
  const lamp = lampMap(mesh, KEY, 1400), names = Object.keys(mats), at = Object.fromEntries(names.map((k, i) => [k, i]));
  const small = bw * bh, cover = names.map(() => null), tone = names.map(() => null), all = new Float32Array(small), sums = names.map(() => new Map());
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = x + y * W, t = hit[o];
    if (t < 0) continue;
    const i = T[t * 3], j = T[t * 3 + 1], k = T[t * 3 + 2], u = U[o], v = V[o], w = 1 - u - v, L = (A, s, c) => A[i * s + c] * u + A[j * s + c] * v + A[k * s + c] * w;
    const p = [L(P, 3, 0), L(P, 3, 1), L(P, 3, 2)], same = mesh.who[i] === mesh.who[j] && mesh.who[j] === mesh.who[k], q = u > v ? (u > w ? i : k) : v > w ? j : k, R = (c) => (same ? L(mesh.uv, 3, c) : mesh.uv[q * 3 + c]);
    let nn = unit([L(mesh.nrm, 3, 0), L(mesh.nrm, 3, 1), L(mesh.nrm, 3, 2)]);
    const upper = dot(nn, sub(cam.eye, p)) > 0;
    if (!upper && t >= mesh.solid) nn = [-nn[0], -nn[1], -nn[2]];
    const said = paint(mesh.names[mesh.who[q]], R(0), R(1), R(2), p, body, upper), b = lamp.s;
    const facing = dot(nn, KEY), lit = facing > 0 ? lamp.open(p[0] + nn[0] * 3.5 / b, p[1] + nn[1] * 3.5 / b, p[2] + nn[2] * 3.5 / b, 1.5 / b, 1.6) : 1, sky = least + (1 - least) * L(open, 1, 0) ** 1.3, s = (x >> 1) + (y >> 1) * bw;
    all[s] += 0.25;
    // A spot lies on the skin, so the skin under it is lit too and needs no hole.
    for (const layer of Array.isArray(said) && Array.isArray(said[0]) ? said : [said]) {
      const [mat, gain = 1] = Array.isArray(layer) ? layer : [layer], M = mats[mat], m = at[mat];
      let rgb = shade(M, p, nn, cam.eye, { lit, open: sky }), { edge } = rgb;
      if (M.thin) { const back = Math.max(0, -facing) * 0.9 + 0.08; rgb = rgb.map((c, h) => c + M.rgb[h] * back * M.thin * [1.5, 1.35, 1.1][h]); } // light coming through a fin or feather
      if (gain !== 1) rgb = rgb.map(c => c * gain);
      const h = fillAt(hex(rgb), edge), r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), bl = parseInt(h.slice(5, 7), 16), lum = (0.3 * r + 0.59 * g + 0.11 * bl) / 255;
      (cover[m] ??= new Float32Array(small))[s] += 0.25; (tone[m] ??= new Float32Array(small))[s] += lum;
      const bin = Math.round(lum * 100); let c = sums[m].get(bin); if (!c) sums[m].set(bin, c = [0, 0, 0, 0]); c[0] += r; c[1] += g; c[2] += bl; c[3]++;
    }
  }
  for (let m = 0; m < names.length; m++) if (cover[m]) for (let i = 0; i < small; i++) if (cover[m][i]) tone[m][i] /= cover[m][i] * 4;
  tone.forEach((t, m) => { if (t) spread(t, cover[m], bw, bh); });
  return { names, cover, tone, all, sums, floor: ground ? floorShade(mesh, cam) : [], w: bw, h: bh };
}

/** Carries each material's light one spot past its edge, so its lighter steps reach the edge too and no dark line is left. */
function spread(T, C, W, H) {
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const o = x + y * W; if (C[o]) continue;
    let s = 0, n = 0; for (const q of [o - 1, o + 1, o - W, o + W, o - W - 1, o - W + 1, o + W - 1, o + W + 1]) if (C[q]) { s += T[q]; n++; }
    if (n) T[o] = s / n;
  }
}

/** The soft shadow on the ground, as rings in space for each step of darkness. */
function floorShade(mesh, cam) {
  const c = 0.0125, P = mesh.pos, n = mesh.nv, X = new Float32Array(n), Y = new Float32Array(n), kx = KEY[0] / KEY[1], kz = KEY[2] / KEY[1];
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (let i = 0; i < n; i++) { X[i] = P[i * 3] - kx * P[i * 3 + 1]; Y[i] = P[i * 3 + 2] - kz * P[i * 3 + 1]; x0 = Math.min(x0, X[i]); x1 = Math.max(x1, X[i]); y0 = Math.min(y0, Y[i]); y1 = Math.max(y1, Y[i]); }
  const g = Math.max(c, Math.max(x1 - x0, y1 - y0) / 220), R = 14, W = Math.ceil((x1 - x0) / g) + R * 2, H = Math.ceil((y1 - y0) / g) + R * 2, A = new Float32Array(W * H), T = mesh.tri;
  for (let i = 0; i < n; i++) { X[i] = (X[i] - x0) / g + R; Y[i] = (Y[i] - y0) / g + R; }
  for (let t = 0; t < mesh.nt; t++) { const i = T[t * 3], j = T[t * 3 + 1], k = T[t * 3 + 2]; fill(X[i], Y[i], X[j], Y[j], X[k], Y[k], W, H, (o) => { A[o] = 1; }); }
  let B = A; for (let i = 0; i < 3; i++) B = blur(B, W, H, 2);
  return [0.1, 0.3, 0.52, 0.76].map(l => contour((i) => B[i] - l, W, H, 0.06).map(r => r.map(([x, y]) => cam.project([x0 + (x - R + 0.5) * g, 0, y0 + (y - R + 0.5) * g]))));
}
function blur(A, W, H, r) {
  const t = new Float32Array(A.length), o = new Float32Array(A.length), k = 1 / (2 * r + 1);
  for (let y = 0; y < H; y++) { let s = 0; for (let x = -r; x < W; x++) { s += (x + r < W ? A[x + r + y * W] : 0) - (x - r - 1 >= 0 ? A[x - r - 1 + y * W] : 0); if (x >= 0) t[x + y * W] = s * k; } }
  for (let x = 0; x < W; x++) { let s = 0; for (let y = -r; y < H; y++) { s += (y + r < H ? t[x + (y + r) * W] : 0) - (y - r - 1 >= 0 ? t[x + (y - r - 1) * W] : 0); if (y >= 0) o[x + y * W] = s * k; } }
  return o;
}

/** Outlines of the places where f > 0, on a grid. The last argument is the only part to look in. */
export function contour(f, fullW, fullH, tol, least = 0, [bx, by, W, H] = [0, 0, fullW, fullH]) {
  const G = new Float32Array((W + 2) * (H + 2)).fill(-0.5), w = W + 2;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) G[x + 1 + (y + 1) * w] = f(x + bx + (y + by) * fullW);
  const next = new Map(), key = (x, y, d) => (x + y * w) * 2 + d; // d 0: edge going right from the corner, 1: going down
  const link = (a, b) => next.set(a, b);
  for (let y = 0; y < H + 1; y++) for (let x = 0; x < W + 1; x++) {
    const o = x + y * w, a = G[o] > 0, b = G[o + 1] > 0, c = G[o + w + 1] > 0, d = G[o + w] > 0, code = a | (b << 1) | (c << 2) | (d << 3);
    if (!code || code === 15) continue;
    const t = key(x, y, 0), r = key(x + 1, y, 1), m = key(x, y + 1, 0), l = key(x, y, 1);
    switch (code) { // the inside is kept on the right hand
      case 1: link(t, l); break; case 2: link(r, t); break; case 3: link(r, l); break; case 4: link(m, r); break; case 6: link(m, t); break; case 7: link(m, l); break;
      case 8: link(l, m); break; case 9: link(t, m); break; case 11: link(r, m); break; case 12: link(l, r); break; case 13: link(t, r); break; case 14: link(l, t); break;
      case 5: link(t, r); link(m, l); break; case 10: link(l, t); link(r, m); break;
    }
  }
  const spot = (k) => { const e = k >> 1, x = e % w, y = (e / w) | 0, a = G[e], b = G[k & 1 ? e + w : e + 1], t = a / (a - b); return k & 1 ? [x - 1 + bx, y - 1 + t + by] : [x - 1 + t + bx, y - 1 + by]; };
  const out = [];
  while (next.size) {
    const s = next.keys().next().value, ring = []; let k = s;
    while (next.has(k)) { ring.push(spot(k)); const q = next.get(k); next.delete(k); k = q; }
    if (ring.length < 4) continue;
    let area = 0; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; area += p[0] * q[1] - q[0] * p[1]; });
    if (Math.abs(area) / 2 < least) continue;
    out.push(simple(ring, tol));
  }
  return out;
}
/** Fewer points, never further than `tol` from the line. */
function simple(p, tol) {
  const n = p.length, keep = new Uint8Array(n), far = p.reduce((m, q, i) => (Math.hypot(q[0] - p[0][0], q[1] - p[0][1]) > Math.hypot(p[m][0] - p[0][0], p[m][1] - p[0][1]) ? i : m), 0), todo = [[0, far], [far, n]];
  keep[0] = keep[far] = 1;
  while (todo.length) {
    const [a, b] = todo.pop(), A = p[a], B = p[b % n], dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1;
    let m = -1, d = tol; for (let i = a + 1; i < b; i++) { const e = Math.abs((p[i][0] - A[0]) * dy - (p[i][1] - A[1]) * dx) / l; if (e > d) { d = e; m = i; } }
    if (m > 0) { keep[m] = 1; todo.push([a, m], [m, b]); }
  }
  return p.filter((_, i) => keep[i]);
}

/** `Q` steps to a unit is the finest a line is written in: 2 for a still, 1 for the many moments of a moving one. */
const write = (rings, dx, dy, Q) => rings.map(r => {
  let px = 0, py = 0, s = '', first = true;
  r.forEach((p, i) => { const x = Math.round((p[0] - dx) * Q), y = Math.round((p[1] - dy) * Q), a = x - px, b = y - py; if (i && !a && !b) return; s += i ? `${first ? 'l' : a < 0 ? '' : ' '}${a}${b < 0 ? '' : ' '}${b}` : `M${x} ${y}`; if (i) first = false; px = x; py = y; });
  return s + 'z';
}).join('');

/** Puts materials that say `join` in with another, for a moving drawing, where fine colour steps cost more than they show. */
function joined(shot, mats) {
  const { names } = shot, cover = [...shot.cover], tone = [...shot.tone], sums = shot.sums.map(s => new Map(s));
  names.forEach((n, m) => {
    const to = names.indexOf(mats[n].join); if (to < 0 || !cover[m]) return;
    const A = cover[to] ? Float32Array.from(cover[to]) : new Float32Array(cover[m].length), T = tone[to] ? Float32Array.from(tone[to]) : new Float32Array(A.length);
    for (let i = 0; i < A.length; i++) { const c = cover[m][i]; if (c) { T[i] = (T[i] * A[i] + tone[m][i] * c) / (A[i] + c); A[i] += c; } else if (!A[i] && !T[i]) T[i] = tone[m][i]; }
    cover[to] = A; tone[to] = T; cover[m] = tone[m] = null;
    for (const [b, v] of sums[m]) sums[to].set(b, (sums[to].get(b) ?? [0, 0, 0, 0]).map((q, i) => q + v[i]));
    sums[m] = new Map();
  });
  return { ...shot, cover, tone, sums };
}

/** Traces lit moments with one shared set of colours. `step` is how far apart two steps of light are, 0 to 1. */
export function trace(shots, { step = 0.035, tol = 0.3, least = 5, base = 0, box, q = 2, mats = {}, skip = 0 } = {}) {
  const names = shots[0].names, steps = names.map(n => step * (mats[n]?.step ?? 1)), colour = (m, l) => { let c = [0, 0, 0, 0]; for (const s of shots) for (const [b, v] of s.sums[m]) if (b / 100 >= l && b / 100 < l + steps[m]) c = c.map((q, i) => q + v[i]); return c[3] ? '#' + c.slice(0, 3).map(v => Math.round(v / c[3]).toString(16).padStart(2, '0')).join('') : null; };
  const fills = names.map((_, m) => { const out = []; for (let l = 0; l < 1; l += steps[m]) out.push({ l, c: colour(m, l) }); const used = out.filter(f => f.c); return used; });
  return shots.map(s => {
    const out = [], under = fills[base][Math.floor(fills[base].length * 0.15)]?.c ?? '#111';
    const shadow = s.floor.map(r => write(r, box[0], box[1], q));
    out.push([under, write(contour(i => s.all[i] - 0.85, s.w, s.h, tol, least), 0, 0, q), names.some(m => mats[m]?.line === false) ? lineOf(fills[base].map(f => f.c)) : '']);
    names.forEach((_, m) => {
      const C = s.cover[m], T = s.tone[m]; if (!C) return;
      let top = 0, x0 = s.w, x1 = 0, y0 = s.h, y1 = 0;
      for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const i = x + y * s.w; if (!C[i]) continue; if (C[i] >= 0.5 && T[i] > top) top = T[i]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); const near = [x0, y0, Math.min(s.w, x1 + 2) - x0, Math.min(s.h, y1 + 2) - y0];
      let first = true;
      const edge = (i) => C[i] - (s.all[i] > 0.99 && !mats[names[m]]?.spot ? 0.04 : 0.5); // neighbours overlap by a hair, so no line shows between them
      // How much of the material is at least this light. A step that would show almost nowhere is left out when `skip` is set.
      const count = new Uint32Array(102); for (let i = 0; i < C.length; i++) if (C[i] >= 0.5) count[Math.min(100, Math.floor(T[i] * 100))]++;
      for (let i = 100; i >= 0; i--) count[i] += count[i + 1];
      const size = (l) => count[Math.min(101, Math.max(0, Math.ceil(l * 100)))], whole = size(0);
      const list = fills[m].filter(({ l }) => l <= top), kept = skip ? list.filter((f, i) => { const next = list[i + 1]; return !next || size(f.l) - size(next.l) > Math.max(30, whole * skip); }) : list;
      for (const { l, c } of kept) { const low = first; const d = write(contour(low ? edge : (i => Math.min(edge(i), (T[i] - l) * 9)), s.w, s.h, tol, least, near), 0, 0, q); if (d) { out.push([c, d, low && mats[names[m]]?.line !== false ? lineOf(list.map(f => f.c)) : '']); first = false; } }
    });
    return { shadow, paths: out };
  });
}

/** The area of the outlines `write` made, in its own steps. */
function areaOf(d) {
  let sum = 0;
  for (const ring of d.split('z')) {
    const n = ring.match(/-?\d+/g)?.map(Number); if (!n) continue;
    let x = n[0], y = n[1], a = 0;
    for (let i = 2; i < n.length; i += 2) { const u = x + n[i], v = y + n[i + 1]; a += x * v - u * y; x = u; y = v; }
    sum += a + x * n[1] - n[0] * y;
  }
  return Math.abs(sum) / 2;
}
/** A mark smaller than this (an eye, its glint) has no line, which would cover it. */
const TINY = 170;

/** `once`: the frames are shown one time, and the last one stays. `pace` says at what share of the time each share of the frames comes, for a change that rests and then hurries. */
export function toSvg(frames, box, { seconds, q: Q = 2, once = false, pace = (k) => k } = {}) {
  const [x, y, w, h] = box;
  /** The light round the body, then the body, with a bright line round each material. The fill goes over the line's inner half, so its width never flickers. */
  const art = ({ paths }, n = 0) => {
    const lined = paths.map(([, d, line]) => (line && areaOf(d) >= TINY * Q * Q ? line : ''));
    return lined.map((line, i) => (line ? halo(`p${n}_${i}`, line, Q) : '')).join('') + paths.map(([c, d], i) => (lined[i] ? `<g stroke="${lined[i]}" stroke-width="${4 * Q}"><path id="p${n}_${i}" fill="${c}" d="${d}"/></g><use href="#p${n}_${i}"/>` : `<path fill="${c}" d="${d}"/>`)).join('');
  };
  const head = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w * Q} ${h * Q}">`;
  if (frames.length === 1) return `${head}<g data-part="body" stroke-linejoin="round">${art(frames[0])}</g></svg>\n`;
  const n = frames.length, pc = (i) => +(pace(i / n) * 100).toFixed(3);
  const css = `svg>g{visibility:hidden;animation:${seconds}s step-end ${once ? 'both' : 'infinite'}}` + frames.map((_, i) => `@keyframes f${i}{0%{visibility:${i ? 'hidden' : 'visible'}}${i ? `${pc(i)}%{visibility:visible}` : ''}${i < n - 1 ? `${pc(i + 1)}%${once ? ',100%' : ''}{visibility:hidden}` : once ? '100%{visibility:visible}' : ''}}#f${i}{animation-name:f${i}}`).join('') + '#f0{visibility:visible}@media(prefers-reduced-motion:reduce){svg>g{animation:none!important}}';
  return `${head}<style>${css}</style>${frames.map((f, i) => `<g id="f${i}">${art(f, i)}</g>`).join('\n')}</svg>\n`;
}

/** The part of the picture plane the animal needs over its whole movement. */
export function room(bodies, cam, pad = 14) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const mark = (p, r = 0) => { const q = cam.project(p), k = r * cam.scale(p); x0 = Math.min(x0, q[0] - k); x1 = Math.max(x1, q[0] + k); y0 = Math.min(y0, q[1] - k); y1 = Math.max(y1, q[1] + k); };
  for (const b of bodies) {
    const see = (p, r) => { mark(p, r); if (!b.floating) mark([p[0] - (KEY[0] / KEY[1]) * p[1], 0, p[2] - (KEY[2] / KEY[1]) * p[1]], r + 0.03); };
    for (const t of b.tubes) if (!t.cut) for (const p of t.pts) see(p, Math.max(p[3], p[4]));
    for (const m of b.meshes) for (let i = 0; i < m.pos.length; i += 3) see([m.pos[i], m.pos[i + 1], m.pos[i + 2]], 0);
  }
  return [Math.floor(x0 - pad), Math.floor(y0 - pad), Math.ceil(x1 - x0 + pad * 2), Math.ceil(y1 - y0 + pad * 2)];
}

/** Draws a creature: `still` in fine steps of light, and `moving` as `frames` moments. Works on several moments at once. */
export async function drawLiving(file, quick = false) {
  const spec = (await import(pathToFileURL(file).href)).creature, cam = camera(spec.view), n = quick ? 0 : spec.motion?.frames ?? 0, last = spec.motion?.once ? n - 1 : n;
  // The still has a frame of its own, so a spread wing in some other moment leaves no empty space round it.
  const rest = room([spec.build(spec.still ?? 0)], cam), box = n ? room(Array.from({ length: n }, (_, i) => spec.build(i / last)), cam) : rest;
  const jobs = [spec.still ?? 0, ...Array.from({ length: n }, (_, i) => i / last)], shots = [];
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(jobs.length, availableParallelism()) }, () => new Promise((done, fail) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { living: file } }), give = () => { if (next < jobs.length) w.postMessage({ i: next, box: next ? box : rest, t: jobs[next++] }); else { w.terminate(); done(); } };
    w.on('message', ({ i, shot }) => { shots[i] = shot; give(); }); w.on('error', fail); give();
  })));
  const base = Object.keys(spec.mats).indexOf(spec.base), still = trace([shots[0]], { step: 0.03, tol: 0.22, base, box: rest, mats: spec.mats }), moving = n && trace(shots.slice(1).map(q => joined(q, spec.mats)), { step: spec.step ?? 0.05, tol: 0.45, least: 12, base, box, q: 1, mats: spec.mats, skip: 0.012 });
  return { width: rest[2], height: rest[3], box: rest, svg: toSvg(still, rest), moving: moving ? { svg: toSvg(moving, box, { ...spec.motion, q: 1 }), width: box[2], height: box[3] } : null };
}

if (workerData?.living) {
  const spec = (await import(pathToFileURL(workerData.living).href)).creature, cam = camera(spec.view), first = spec.build(0);
  stand([...first.tubes.flatMap(t => t.pts.map(p => p.slice(0, 3))), ...first.meshes.flatMap(m => [m.pos.slice(0, 3), m.pos.slice(-3)])]); // the lamp stays put while the animal moves
  parentPort.on('message', ({ i, t, box }) => { const shot = light(spec.build(t), cam, { ...spec, box, ground: !spec.floating }); parentPort.postMessage({ i, shot }); });
}
