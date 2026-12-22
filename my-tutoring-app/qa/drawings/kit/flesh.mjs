/**
 * Living shapes. A body is a set of tubes laid along bones (trunk, neck, muscles, leg bones), each with its own height and
 * width along its length. Where tubes meet they flow into one skin, so a leg that swings stays joined to the shoulder.
 * Hair, feathers, fins and hooves are separate sheets and lofts laid on top. Metres; the animal faces left (-x), y is up,
 * z comes toward the child.
 */
import { add, cross, dot, sub, unit } from './solids.mjs';

const clamp = (t) => Math.max(0, Math.min(1, t)), ease = (t) => t * t * (3 - 2 * t);
const curve = (pts, steps) => { // a smooth line through stations of any width
  if (pts.length < 3 || steps < 2) return pts;
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i - 1] ?? pts[i], b = pts[i], c = pts[i + 1], d = pts[i + 2] ?? c;
    for (let k = 0; k < steps; k++) { const t = k / steps, t2 = t * t, t3 = t2 * t; out.push(b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); }
  }
  out.push(pts.at(-1));
  return out;
};
export const along = (pts, n) => { const c = curve(pts, 12), out = []; for (let i = 0; i < n; i++) { const t = (i / (n - 1)) * (c.length - 1), k = Math.min(c.length - 2, Math.floor(t)); out.push(c[k].map((v, j) => v + (c[k + 1][j] - v) * (t - k))); } return out; };

/** A frame to build a rigid part in: `at` is its origin, `deg` turns it in the side plane. Give it (forward, up, side). */
export const frame = (at, deg, { yaw = 0, side = 1 } = {}) => {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), y = (yaw * Math.PI) / 180;
  return (f, u, z = 0) => { const x0 = f * c - u * s, x = x0 * Math.cos(y) + z * Math.sin(y); return [at[0] - x, at[1] + f * s + u * c, (at[2] ?? 0) + (z * Math.cos(y) - x0 * Math.sin(y)) * side]; };
};

/** Fine streaks where locks of short hair lie over each other, about -1.5 to 1.5. `a` runs along the hair and `b` across it. */
export const hair = (a, b) => Math.sin(b * 95 + 2.2 * Math.sin(a * 19 + b * 11)) * Math.sin(a * 27 + 2 * Math.sin(b * 37)) + 0.5 * Math.sin(b * 170 + 3 * Math.sin(a * 31));

export class Body {
  tubes = []; meshes = [];
  /**
   * stations: [x, y, z, r, w]. `w` is the half-width along `axis` (the animal's side to side unless said), `r` the
   * half-height across it. `k` is how far it melts into its neighbours. `cut` takes away instead (a nostril, a hollow).
   */
  tube(name, stations, { k = 0.04, axis = [0, 0, 1], cut = false, steps = 5 } = {}) {
    this.tubes.push({ name, k, axis: unit(axis), cut, pts: curve(stations, steps) });
    return this;
  }
  /** A grid of points[i][j], seen from both sides. `u` runs along i, `v` along j. */
  sheet(name, points, { lift = 0 } = {}) { this.meshes.push(gridMesh(name, points, false, lift)); return this; }
  /** Rings joined into a closed skin; `cap` closes the last ring. */
  loft(name, rings, { cap = false } = {}) {
    this.meshes.push(gridMesh(name, cap ? [...rings, rings.at(-1).map(() => rings.at(-1).reduce((s, p) => add(s, p, 1 / rings.at(-1).length), [0, 0, 0]))] : rings, true, 0, cap));
    return this;
  }
  /** A round eye. Its place is kept in `eyes`, so a coat can darken round it. */
  eye(name, at, r) {
    (this.eyes ??= []).push({ at, r });
    return this.loft(name, Array.from({ length: 12 }, (_, i) => { const a = (i / 11) * Math.PI * 0.998 + 0.003; return Array.from({ length: 16 }, (_, j) => { const q = (j / 16) * 2 * Math.PI; return [at[0] + r * Math.sin(a) * Math.cos(q), at[1] + r * Math.sin(a) * Math.sin(q), at[2] + r * Math.cos(a)]; }); }));
  }
  /** Moves a spot along `n` until it lies `lift` above the flesh laid so far, so feathers lie on the body and not in it. */
  outside(p, n, lift) {
    for (let i = 0; i < 6; i++) { let d = Infinity; for (const t of this.tubes) if (!t.cut) d = Math.min(d, reach(t, ...p)); if (Math.abs(d - lift) < 0.001) break; p = add(p, n, Math.max(-0.05, Math.min(0.05, lift - d))); }
    return p;
  }
  /** One feather: a long blade with a shaft, from `root` along `d`. `n` is its upper face, `bend` lifts its tip; `hug` lays it that far above the flesh. */
  feather(name, root, d, n, len, wide, { bend = 0, narrow = 0, rows = 14, hug } = {}) {
    const s = unit(cross(n, d)), pts = [];
    for (let i = 0; i < rows; i++) {
      const t = 1 - (1 - i / (rows - 1)) ** 1.9, w = wide * (0.55 + 0.45 * ease(clamp(t * 3))) * (1 - narrow * ease(clamp((t - 0.35) / 0.4))) * Math.sqrt(1 - clamp((t - 0.8) / 0.202) ** 2);
      let c = add(add(root, d, t * len), n, bend * len * t * t);
      if (hug !== undefined) c = this.outside(c, n, hug + 0.012 * t);
      pts.push([-1, -0.5, 0, 0.5, 1].map(v => add(add(c, s, v * w), n, -0.1 * wide * v * v)));
    }
    return this.sheet(name, pts);
  }
  /** One lock of hair: a tapering strip, `r` wide and `flat` thick. */
  lock(name, pts, r, { flat = 0.4, n = 9, face = [0, 0, 1], tip = 0.08, root = 0.6 } = {}) {
    const line = along(pts, n), rings = line.map((p, i) => {
      const t = i / (n - 1), d = unit(sub(line[Math.min(n - 1, i + 1)], line[Math.max(0, i - 1)])), a = unit(cross(d, face)), b = unit(cross(a, d));
      const w = r * (t < 0.3 ? root + (1 - root) * (t / 0.3) : 1 - (1 - tip) * ((t - 0.3) / 0.7) ** 1.6);
      return Array.from({ length: 6 }, (_, j) => { const q = (j / 6) * 2 * Math.PI; return add(add(p, a, Math.cos(q) * w), b, Math.sin(q) * w * flat); });
    });
    return this.loft(name, rings);
  }
}

function gridMesh(name, g, closed, lift = 0, cap = false) {
  const n = g.length, m = g[0].length, pos = [], uv = [], tri = [], nrm = [];
  const at = (i, j) => g[Math.max(0, Math.min(n - 1, i))][closed ? (j + m) % m : Math.max(0, Math.min(m - 1, j))];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const last = cap && i === n - 1;
    let q = cross(sub(at(i + 1, j), at(i - 1, j)), sub(at(i, j + 1), at(i, j - 1)));
    if (last) q = cross(sub(g[n - 2][0], g[n - 1][0]), sub(g[n - 2][m >> 2], g[n - 1][0]));
    pos.push(...add(at(i, j), unit(q), lift)); nrm.push(...unit(q)); uv.push(i / (n - 1), closed ? Math.cos((j / m) * 2 * Math.PI) : (j / (m - 1)) * 2 - 1, closed ? Math.sin((j / m) * 2 * Math.PI) : 0);
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < (closed ? m : m - 1); j++) { const a = i * m + j, b = i * m + ((j + 1) % m), c = a + m, d = b + m; tri.push(a, b, c, b, d, c); }
  if (closed) { // a ring's skin faces away from its middle
    let out = 0; for (let j = 0; j < m; j++) { const i = n >> 1, c = g[i].reduce((s, p) => add(s, p, 1 / m), [0, 0, 0]), o = (i * m + j) * 3; out += dot(sub(g[i][j], c), nrm.slice(o, o + 3)); }
    if (out < 0) for (let i = 0; i < nrm.length; i++) nrm[i] = -nrm[i];
  }
  return { name, pos, nrm, uv, tri, open: !closed };
}

/** Distance from a point to a tube, and where on the tube it is. */
function reach(t, x, y, z, info) {
  const P = t.flat ??= Float64Array.from(t.pts.flat()), n = t.pts.length, [ax, ay, az] = t.axis;
  let best = Infinity, bi = 0, bt = 0;
  for (let i = 0; i < Math.max(1, n - 1); i++) {
    const o = i * 5, e = n > 1 ? o + 5 : o, dx = P[e] - P[o], dy = P[e + 1] - P[o + 1], dz = P[e + 2] - P[o + 2], dd = dx * dx + dy * dy + dz * dz;
    let px = x - P[o], py = y - P[o + 1], pz = z - P[o + 2], s = dd ? (px * dx + py * dy + pz * dz) / dd : 0;
    s = s < 0 ? 0 : s > 1 ? 1 : s;
    px -= dx * s; py -= dy * s; pz -= dz * s;
    const r = P[o + 3] + (P[e + 3] - P[o + 3]) * s, w = P[o + 4] + (P[e + 4] - P[o + 4]) * s, h = px * ax + py * ay + pz * az, q = px * px + py * py + pz * pz - h * h;
    const r2 = 1 / (r * r), w2 = 1 / (w * w), k = Math.sqrt(q * r2 + h * h * w2), g = Math.sqrt(q * r2 * r2 + h * h * w2 * w2), d = g > 1e-9 ? (k * (k - 1)) / g : -Math.min(r, w);
    if (d < best) { best = d; bi = i; bt = s; }
  }
  if (info) {
    const o = bi * 5, e = n > 1 ? o + 5 : o, d = [P[e] - P[o], P[e + 1] - P[o + 1], P[e + 2] - P[o + 2]], p = [x - P[o] - d[0] * bt, y - P[o + 1] - d[1] * bt, z - P[o + 2] - d[2] * bt];
    const r = P[o + 3] + (P[e + 3] - P[o + 3]) * bt, w = P[o + 4] + (P[e + 4] - P[o + 4]) * bt, h = dot(p, t.axis), c = dot(p, unit(cross(d, t.axis))), l = Math.hypot(h / w, c / r) || 1;
    info[0] = (bi + bt) / Math.max(1, n - 1); info[1] = c / r / l; info[2] = h / w / l;
  }
  return best;
}

/** Takes out the ripples a tube's short straight pieces leave, without shrinking the body. */
function even(pos, nrm, tri) {
  const n = pos.length / 3, ends = [], count = new Uint8Array(n);
  for (let i = 0; i < tri.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) ends.push(tri[i + a], tri[i + b]);
  const E = Uint32Array.from(ends); for (let i = 0; i < E.length; i += 2) { count[E[i]]++; count[E[i + 1]]++; }
  const pass = (A, k) => { const S = new Float32Array(n * 3); for (let i = 0; i < E.length; i += 2) { const a = E[i] * 3, b = E[i + 1] * 3; for (let c = 0; c < 3; c++) { S[a + c] += A[b + c]; S[b + c] += A[a + c]; } } for (let i = 0; i < n; i++) if (count[i]) for (let c = 0; c < 3; c++) A[i * 3 + c] += (S[i * 3 + c] / count[i] - A[i * 3 + c]) * k; };
  for (let i = 0; i < 6; i++) { pass(pos, 0.5); pass(pos, -0.52); }
  for (let i = 0; i < 5; i++) pass(nrm, 0.6);
}

/** Turns a body into triangles. `cell` is the size of the finest thing the skin can show. */
export function skin(body, cell) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  const boxes = body.tubes.map(t => {
    const pad = Math.max(t.k, 0) + 3 * cell, a = [Infinity, Infinity, Infinity], b = [-Infinity, -Infinity, -Infinity];
    for (const p of t.pts) for (let i = 0; i < 3; i++) { const r = Math.max(p[3], p[4]) + pad; a[i] = Math.min(a[i], p[i] - r); b[i] = Math.max(b[i], p[i] + r); }
    if (!t.cut) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], a[i]); hi[i] = Math.max(hi[i], b[i]); }
    return [a, b];
  });
  const parts = [];
  if (body.tubes.length) {
    const B = 6, N = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / cell / B) * B + 1), nx = N[0], nxy = N[0] * N[1], F = new Float32Array(nxy * N[2]).fill(1);
    body.tubes.forEach((t, ti) => {
      const [a, b] = boxes[ti], s = a.map((v, i) => Math.max(0, Math.floor((v - lo[i]) / cell / B))), e = b.map((v, i) => Math.min((N[i] - 1) / B, Math.ceil((v - lo[i]) / cell / B)));
      const far = B * cell * 0.9 + t.k + 2 * cell;
      for (let K = s[2]; K < e[2]; K++) for (let J = s[1]; J < e[1]; J++) for (let I = s[0]; I < e[0]; I++) {
        const c = reach(t, lo[0] + (I + 0.5) * B * cell, lo[1] + (J + 0.5) * B * cell, lo[2] + (K + 0.5) * B * cell);
        if (c > far * 1.6) continue;
        const deep = c < -far * 1.6;
        for (let kk = K * B; kk < K * B + B; kk++) for (let j = J * B; j < J * B + B; j++) for (let i = I * B; i < I * B + B; i++) {
          const o = i + j * nx + kk * nxy, d = deep ? c : reach(t, lo[0] + i * cell, lo[1] + j * cell, lo[2] + kk * cell), f = F[o];
          if (t.cut) { const h = Math.max(t.k - Math.abs(f + d), 0) / t.k; F[o] = Math.max(f, -d) + h * h * t.k * 0.25; } else { const h = Math.max(t.k - Math.abs(f - d), 0) / t.k; F[o] = Math.min(f, d) - h * h * t.k * 0.25; }
        }
      }
    });
    // Surface nets: one point in each cell the skin passes through.
    const id = new Int32Array(F.length).fill(-1), pos = [], nrm = [], tri = [], uv = [], who = [], info = [0, 0, 0], off = [0, 1, nx, nx + 1, nxy, nxy + 1, nxy + nx, nxy + nx + 1];
    const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    const grad = (x, y, z) => { // smooth slope of the field
      const S = (x, y, z) => { const i = Math.max(0, Math.min(nx - 2, Math.floor(x))), j = Math.max(0, Math.min(N[1] - 2, Math.floor(y))), k = Math.max(0, Math.min(N[2] - 2, Math.floor(z))), a = x - i, b = y - j, c = z - k, o = i + j * nx + k * nxy; const L = (o) => (F[o] * (1 - a) + F[o + 1] * a) * (1 - b) + (F[o + nx] * (1 - a) + F[o + nx + 1] * a) * b; return L(o) * (1 - c) + L(o + nxy) * c; }, h = 1.2;
      return unit([S(x + h, y, z) - S(x - h, y, z), S(x, y + h, z) - S(x, y - h, z), S(x, y, z + h) - S(x, y, z - h)]);
    };
    for (let k = 0; k < N[2] - 1; k++) for (let j = 0; j < N[1] - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const o = i + j * nx + k * nxy;
      let bits = 0; for (let c = 0; c < 8; c++) if (F[o + off[c]] < 0) bits |= 1 << c;
      if (bits === 0 || bits === 255) continue;
      let x = 0, y = 0, z = 0, n = 0;
      for (const [a, b] of edges) { if (((bits >> a) & 1) === ((bits >> b) & 1)) continue; const fa = F[o + off[a]], fb = F[o + off[b]], t = fa / (fa - fb); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; }
      x = i + x / n; y = j + y / n; z = k + z / n;
      id[o] = pos.length / 3;
      const p = [lo[0] + x * cell, lo[1] + y * cell, lo[2] + z * cell];
      pos.push(...p); nrm.push(...grad(x, y, z));
      let best = Infinity, w = 0;
      for (let t = 0; t < body.tubes.length; t++) { const [a, b] = boxes[t]; if (body.tubes[t].cut || p[0] < a[0] || p[0] > b[0] || p[1] < a[1] || p[1] > b[1] || p[2] < a[2] || p[2] > b[2]) continue; const d = reach(body.tubes[t], ...p); if (d < best) { best = d; w = t; } }
      reach(body.tubes[w], ...p, info); uv.push(...info); who.push(w);
    }
    for (let k = 1; k < N[2] - 1; k++) for (let j = 1; j < N[1] - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const o = i + j * nx + k * nxy, s = F[o] < 0;
      for (const [d, a, b] of [[1, nx, nxy], [nx, nxy, 1], [nxy, 1, nx]]) {
        if (s === F[o + d] < 0) continue;
        const v = [id[o], id[o - a], id[o - a - b], id[o - b]];
        if (v.some(q => q < 0)) continue;
        tri.push(v[0], v[1], v[2], v[0], v[2], v[3]);
      }
    }
    even(pos, nrm, tri);
    parts.push({ names: body.tubes.map(t => t.name), who, pos, nrm, uv, tri });
  }
  // One list for everything.
  const all = [...parts, ...body.meshes], nv = all.reduce((s, m) => s + m.pos.length / 3, 0), nt = all.reduce((s, m) => s + m.tri.length / 3, 0);
  const out = { pos: new Float32Array(nv * 3), nrm: new Float32Array(nv * 3), uv: new Float32Array(nv * 3), who: new Uint16Array(nv), tri: new Uint32Array(nt * 3), names: [], sheet: new Uint8Array(nv), nv, nt, solid: 0 };
  let v = 0, t = 0;
  for (const m of all) {
    out.pos.set(m.pos, v * 3); out.nrm.set(m.nrm, v * 3); out.uv.set(m.uv, v * 3);
    const base = out.names.length;
    if (m.names) { out.names.push(...m.names); out.who.set(m.who, v); out.solid = m.tri.length / 3; } else { out.names.push(m.name); out.who.fill(base, v, v + m.pos.length / 3); if (m.open) out.sheet.fill(1, v, v + m.pos.length / 3); }
    for (let i = 0; i < m.tri.length; i++) out.tri[t * 3 + i] = m.tri[i] + v;
    v += m.pos.length / 3; t += m.tri.length / 3;
  }
  return out;
}
