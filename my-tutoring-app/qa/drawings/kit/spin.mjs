/**
 * Bakes a 3D model into a file the spin engine (service/gen-display/spinSource.ts) can draw from any side.
 *
 *  1. Every piece becomes skins: triangles that curve into each other. A sharp edge starts a new skin.
 *  2. What can never be seen, from any side, is dropped.
 *  3. The painting order is worked out for every side at once. Rays find which skin can cover which. Where two can cover each
 *     other, a flat wall cuts them, and the engine asks only which side of the wall the eye is on.
 *  4. Each corner learns how much sky it sees, and whether the lamp reaches it at each of `YAWS` turns.
 */
import * as THREE from 'three';
import { KEY } from './light.mjs';
import { skin } from './flesh.mjs';
import { Model, add, cross, dot, sub, unit, vertsOf } from './solids.mjs';
import { tube } from './shapes.mjs';

export const YAWS = 32;
const LOW = -0.5; // the eye never goes further below than this (the sine of its angle)

// ── Skins ────────────────────────────────────────────────────────────────────

/** Triangles of one piece, each with its outward normal. */
function trisOf(s, model) {
  const out = [], push = (a, b, c, n) => { const x = cross(sub(b, a), sub(c, a)); if (Math.hypot(...x) < 1e-12) return; out.push(dot(x, n) >= 0 ? [a, b, c] : [a, c, b]); };
  const flat = (p, holes, n) => {
    const e = unit(sub(p.reduce((m, q) => (Math.hypot(...sub(q, p[0])) > Math.hypot(...sub(m, p[0])) ? q : m)), p[0])), f = cross(n, e), to = (q) => new THREE.Vector2(dot(sub(q, p[0]), e), dot(sub(q, p[0]), f)), all = [...p, ...holes.flat()];
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(p.map(to), holes.map(h => h.map(to)))) push(all[i], all[j], all[k], n);
  };
  if (s.sphere) {
    const { c, r } = s.sphere, I = r > 0.12 * model.big ? 18 : 10, J = I * 2, at = (i, j) => { const a = (i / I) * Math.PI, b = (j / J) * 2 * Math.PI; return [c[0] + r * Math.sin(a) * Math.cos(b), c[1] + r * Math.cos(a), c[2] + r * Math.sin(a) * Math.sin(b)]; };
    for (let i = 0; i < I; i++) for (let j = 0; j < J; j++) { const [a, b, d, e] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], n = sub([(a[0] + d[0]) / 2, (a[1] + d[1]) / 2, (a[2] + d[2]) / 2], c); push(a, b, d, n); push(a, d, e, n); }
    return out;
  }
  for (const f of s.faces) {
    if (f.kind === 'cap') { flat(f.p, f.holes ?? [], f.n); continue; }
    for (const q of f.quads) { push(q.p[0], q.p[1], q.p[2], q.n); push(q.p[0], q.p[2], q.p[3], q.n); }
  }
  for (const [i, m] of (s.paints ?? []).entries()) {
    const lift = (p) => add(p, m.n, model.big * (0.0012 + 0.0002 * Math.min(i, 30))) // later paint lies on earlier paint
      , tris = [], keep = out.length;
    if (m.width) { for (let i = 0; i < m.p.length - 1; i++) { const d = unit(sub(m.p[i + 1], m.p[i])), w = cross(m.n, d), a = lift(m.p[i]), b = lift(m.p[i + 1]), h = m.width / 2; push(add(a, w, -h), add(b, w, -h), add(b, w, h), m.n); push(add(a, w, -h), add(b, w, h), add(a, w, h), m.n); } } else flat(m.p.map(p => lift(p)), [], m.n);
    tris.push(...out.splice(keep)); (out.marks ??= []).push({ tris, mat: m.mat, opacity: m.opacity });
  }
  return out;
}

/** Joins triangles that share corners into skins; an edge sharper than `crease` degrees parts them. */
function skinsOf(tris, crease = 34) {
  const ids = new Map(), P = [], corner = (p) => { const k = p.map(v => Math.round(v * 1e5)).join(); let i = ids.get(k); if (i === undefined) { ids.set(k, i = P.length); P.push(p); } return i; };
  const T = tris.map(t => t.map(corner)).filter(t => t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]), N = T.map(([a, b, c]) => unit(cross(sub(P[b], P[a]), sub(P[c], P[a])))), edge = new Map(), lead = T.map((_, i) => i);
  const top = (i) => { while (lead[i] !== i) i = lead[i] = lead[lead[i]]; return i; }, least = Math.cos((crease * Math.PI) / 180);
  T.forEach((t, i) => { for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3], key = a * 1e6 + b, back = edge.get(b * 1e6 + a) ?? []; for (const j of back) if (dot(N[i], N[j]) > least) lead[top(i)] = top(j); (edge.get(key) ?? edge.set(key, []).get(key)).push(i); } });
  const groups = new Map(); T.forEach((_, i) => { const g = top(i); (groups.get(g) ?? groups.set(g, []).get(g)).push(i); });
  return [...groups.values()].map(list => {
    const map = new Map(), pos = [], nrm = [], tri = [];
    for (const i of list) { const [a, b, c] = T[i], x = cross(sub(P[b], P[a]), sub(P[c], P[a])); tri.push(T[i].map(v => { let q = map.get(v); if (q === undefined) { map.set(v, q = pos.length); pos.push(P[v]); nrm.push([0, 0, 0]); } nrm[q] = add(nrm[q], x); return q; })); }
    return { pos, nrm: nrm.map(unit), tri };
  });
}

/** Colours of a piece with its own colour at each spot, as a few plain ones. */
function palette(cols, most = 6) {
  const far = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2, soft = cols.map(c => c.map(v => Math.sqrt(Math.max(0, v))));
  const mid = [soft[0]];
  while (mid.length < most) { let w = 0.004, at = -1; soft.forEach((c, i) => { const d = Math.min(...mid.map(q => far(q, c))); if (d > w) { w = d; at = i; } }); if (at < 0) break; mid.push(soft[at]); }
  let who = [];
  for (let r = 0; r < 6; r++) { who = soft.map(c => mid.reduce((b, q, i) => (far(q, c) < far(mid[b], c) ? i : b), 0)); mid.forEach((_, i) => { const l = soft.filter((_, j) => who[j] === i); if (l.length) mid[i] = [0, 1, 2].map(k => l.reduce((s, c) => s + c[k], 0) / l.length); }); }
  return { who, colours: mid.map(c => c.map(v => v * v)) };
}
const toHex = (rgb) => '#' + rgb.map(c => Math.round(255 * Math.max(0, Math.min(1, c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055))).toString(16).padStart(2, '0')).join('');

/** Smooths how much of a colour each corner has, so the line between two colours does not follow the triangles. */
function masks(skin, who, k) {
  let m = who.map(w => (w === k ? 1 : 0)); const near = skin.pos.map(() => new Set());
  for (const [a, b, c] of skin.tri) { near[a].add(b).add(c); near[b].add(a).add(c); near[c].add(a).add(b); }
  for (let r = 0; r < 2; r++) m = m.map((v, i) => (v * 2 + [...near[i]].reduce((s, j) => s + m[j], 0)) / (2 + near[i].size));
  return m;
}

/** Builds a model without the bevels narrower than `fine`, a share of its size: too narrow to see, or not worth their cost. */
export function built(build, fine = 0.004) {
  Model.fine = 0; const pts = build().solids.flatMap(vertsOf), wide = Math.hypot(...[0, 1, 2].map(i => pts.reduce((m, p) => Math.max(m, p[i]), -1e9) - pts.reduce((m, p) => Math.min(m, p[i]), 1e9))) / 2;
  Model.fine = wide * fine; try { return build(); } finally { Model.fine = 0; }
}

/**
 * `leave(solid)`: pieces to leave out, such as small ones that cost more than they show. `crease(solid)`: how sharp, in
 * degrees, an edge must be to part two skins; a rough lump drawn as one skin is one shape, not a hundred. */
export function skinsOfModel(model, { leave = () => false, crease = () => 34 } = {}) {
  const all = model.solids.flatMap(s => (s.sphere ? [s.sphere.c] : s.hose ? s.hose.pts : s.faces.flatMap(f => f.kind === 'cap' ? f.p : f.quads.flatMap(q => q.p)))), lo = [0, 1, 2].map(i => Math.min(...all.map(p => p[i]))), hi = [0, 1, 2].map(i => Math.max(...all.map(p => p[i])));
  model.big = Math.hypot(...sub(hi, lo)) / 2;
  const skins = [], shades = [];
  for (const s of model.solids) {
    if (leave(s) || s.blink === 1 || (s.when && !(s.when[0] < s.when[1] ? (model.time ?? 0) >= s.when[0] && (model.time ?? 0) < s.when[1] : true))) continue;
    let from = [s];
    if (s.hose) { const was = model.solids.length, stack = model.stack; model.stack = [new THREE.Matrix4()]; tube(model, s.hose.pts, s.hose.r, s.mat, { n: 8 }); from = model.solids.splice(was); model.stack = stack; }
    for (const q of from) {
      const tris = trisOf(q, model), keep = (list, mat, more = {}) => {
        for (const k of skinsOf(list, crease(s))) {
          k.part = s.part; k.mat = mat; k.solid = s.id; Object.assign(k, more);
          if (mat.skin) { const { who, colours } = palette(k.pos.map(p => mat.skin(p))), use = colours.map((_, i) => who.filter(w => w === i).length), base = use.indexOf(Math.max(...use)); k.mat = { ...mat, skin: undefined, rgb: undefined, color: toHex(colours[base]) }; k.over = colours.flatMap((c, i) => (i === base || !use[i] ? [] : [{ mat: { ...mat, skin: undefined, rgb: undefined, color: toHex(c) }, mask: masks(k, who, i) }])); }
          skins.push(k);
        }
      };
      keep(tris, s.mat);
      for (const m of tris.marks ?? []) keep(m.tris, m.mat, { mark: true });
      if (!s.noShadow && !s.mat.clear) shades.push(tris.flat());
    }
  }
  return { skins, shades };
}

/** Gives a vehicle's far side what its near side has. A drawing shows only one side, so the other was left plain. `z`: where a side begins. */
export function bothSides({ skins, shades }, z) {
  const all = (s, f) => s.pos.every(f), near = skins.filter(s => all(s, p => p[2] > z)), turn = ([x, y, w]) => [x, y, -w];
  return { shades, skins: [...skins.filter(s => !all(s, p => p[2] < -z)), ...near.map(s => ({ ...s, pos: s.pos.map(turn), nrm: s.nrm.map(turn), tri: s.tri.map(([a, b, c]) => [a, c, b]) }))] };
}

/** An animal's body as skins. `cell` is the size of the finest thing its skin can show; `at` the moment of its movement. */
export function skinsOfCreature({ build, mats, paint, still = 0, cell }, { at = still, cell: size = cell * 1.4, leave = ['whisker'] } = {}) {
  const body = build(at), g = skin(body, size), P = (i) => [g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]], N = (i) => [g.nrm[i * 3], g.nrm[i * 3 + 1], g.nrm[i * 3 + 2]], lead = Int32Array.from({ length: g.nv }, (_, i) => i), top = (i) => { while (lead[i] !== i) i = lead[i] = lead[lead[i]]; return i; };
  for (let t = 0; t < g.nt * 3; t += 3) { lead[top(g.tri[t])] = top(g.tri[t + 1]); lead[top(g.tri[t + 1])] = top(g.tri[t + 2]); }
  const parts = new Map(); for (let t = 0; t < g.nt * 3; t += 3) { const k = top(g.tri[t]); (parts.get(k) ?? parts.set(k, []).get(k)).push([g.tri[t], g.tri[t + 1], g.tri[t + 2]]); }
  const skins = [], shades = [];
  for (const list of parts.values()) {
    if (leave.includes(g.names[g.who[list[0][0]]])) continue;
    const map = new Map(), from = [], id = (v) => { let q = map.get(v); if (q === undefined) { map.set(v, q = from.length); from.push(v); } return q; }, raw = list.map(t => t.map(id)), pos = from.map(P), nrm = from.map(N), eye = body.eyes?.find(e => g.names[g.who[from[0]]].startsWith('eye') && Math.hypot(...sub(pos[0], e.at)) < e.r * 1.05), open = g.sheet[from[0]];
    if (eye) { // its outer half lies on the skin like a button, so the skin, which is coarser here than in a drawing, cannot close over it
      let n = [0, 0, 0]; for (let v = 0; v < g.nv; v++) if (g.who[v] < body.tubes.length && Math.hypot(...sub(P(v), eye.at)) < eye.r * 2) n = add(n, N(v));
      n = unit(n); eye.out = n; pos.forEach((q, i) => { pos[i] = add(q, n, eye.r * 0.2); }); eye.at = add(eye.at, n, eye.r * 0.2); raw.splice(0, raw.length, ...raw.filter(t => t.every(i => dot(sub(pos[i], eye.at), n) > -eye.r * 0.15)));
    }
    for (const back of open ? [false, true] : [false]) {
      const n = back ? nrm.map(q => q.map(v => -v)) : nrm, tri = raw.flatMap(([a, b, c]) => { const x = cross(sub(pos[b], pos[a]), sub(pos[c], pos[a])); if (Math.hypot(...x) < 1e-12) return []; return [dot(x, add(add(n[a], n[b]), n[c])) >= 0 ? [a, b, c] : [a, c, b]]; });
      const said = from.map((v, i) => { const q = paint(g.names[g.who[v]], g.uv[v * 3], g.uv[v * 3 + 1], g.uv[v * 3 + 2], pos[i], body, !back), l = Array.isArray(q) && Array.isArray(q[0]) ? q.at(-1) : Array.isArray(q) ? q : [q]; return [l[0], l[1] ?? 1]; });
      const names = [...new Set(said.map(q => q[0]))], use = names.map(k => said.filter(q => q[0] === k).length), base = names[use.indexOf(Math.max(...use))], who = said.map(q => names.indexOf(q[0])), s = { pos: open ? pos.map((q, i) => add(q, n[i], size * 0.25)) : pos, nrm: n, tri, lies: eye && eye.r * 3, eye, gain: said.map(q => q[1]), mat: mats[base], part: g.names[g.who[from[0]]] };
      s.over = names.flatMap((k, i) => (k === base ? [] : [{ mat: mats[k], mask: masks(s, who, i) }]));
      // Single hairs would cost a great deal and flicker in a turn, so the coat keeps only its broad light and dark.
      const near = pos.map(() => new Set()); for (const [a, b, c] of tri) { near[a].add(b).add(c); near[b].add(a).add(c); near[c].add(a).add(b); }
      for (let r = 0; r < 5; r++) s.gain = s.gain.map((g, i) => (g + [...near[i]].reduce((m, j) => m + s.gain[j], 0)) / (1 + near[i].size));
      skins.push(trim(s));
    }
    shades.push(raw.flatMap(t => t.map(i => pos[i])));
  }
  return { skins, shades, soft: 2 };
}

/**
 * Takes corners out of a skin while it keeps its shape, its light and its marks. `eps` is how far the skin may move. The corner
 * that costs least goes first (Garland and Heckbert's measure); it slides onto a neighbour, so what is left is unchanged.
 */
function lighter(s, eps, big) {
  if (s.tri.length < 3) return s;
  const n = s.pos.length, Q = Array.from({ length: n }, () => new Float64Array(10)), T = s.tri.map(t => [...t]), alive = T.map(() => true), at = s.pos.map(() => new Set()), gone = new Uint8Array(n), stamp = new Uint32Array(n), P = s.pos, N = s.nrm;
  const plane = (q, [a, b, c], d, w) => { const v = [a * a, a * b, a * c, a * d, b * b, b * c, b * d, c * c, c * d, d * d]; for (let i = 0; i < 10; i++) q[i] += v[i] * w; }, edges = new Map();
  T.forEach((t, i) => { const x = cross(sub(P[t[1]], P[t[0]]), sub(P[t[2]], P[t[0]])), f = unit(x), d = -dot(f, P[t[0]]); for (let k = 0; k < 3; k++) { at[t[k]].add(i); plane(Q[t[k]], f, d, 1); const a = t[k], b = t[(k + 1) % 3], key = a < b ? a * 1e6 + b : b * 1e6 + a; edges.set(key, edges.has(key) ? null : [a, b, f]); } });
  const rim = new Uint8Array(n), rimNear = new Map(); for (const e of edges.values()) if (e) { const [a, b, f] = e, w = unit(cross(sub(P[b], P[a]), f)), d = -dot(w, P[a]); for (const v of [a, b]) { rim[v] = 1; plane(Q[v], w, d, 30); } (rimNear.get(a) ?? rimNear.set(a, new Set()).get(a)).add(b); (rimNear.get(b) ?? rimNear.set(b, new Set()).get(b)).add(a); }
  const cost = (a, b) => { // of sliding a onto b
    if (rim[a] && !(rim[b] && rimNear.get(a)?.has(b))) return Infinity;
    const q = Q[a], [x, y, z] = P[b], e = q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9];
    let c = Math.max(0, e) / (eps * eps); const l = Math.hypot(...sub(P[a], P[b])); c += (1 - dot(N[a], N[b])) * 3 + (l / (big * 0.14)) ** 2;
    if (s.gain) c += ((s.gain[a] - s.gain[b]) * 4) ** 2; for (const o of s.over ?? []) c += ((o.mask[a] - o.mask[b]) * 4) ** 2;
    return c;
  };
  const heap = [], put = (e) => { let i = heap.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, take = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let m = i; for (const c of [i * 2 + 1, i * 2 + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return t; };
  const around = (v) => { const o = new Set(); for (const t of at[v]) for (const q of T[t]) if (q !== v) o.add(q); return o; };
  const offer = (v) => { stamp[v]++; for (const q of around(v)) { const k = cost(v, q); if (k < 1) put([k, v, q, stamp[v]]); } };
  for (let v = 0; v < n; v++) offer(v);
  while (heap.length) {
    const [, a, b, k] = take(); if (gone[a] || gone[b] || stamp[a] !== k) continue;
    const na = around(a), nb = around(b); let both = 0; for (const q of na) if (nb.has(q)) both++;
    if (both > (rim[a] ? 1 : 2)) continue;
    let bad = false; for (const t of at[a]) { if (T[t].includes(b)) continue; const o = T[t].map(v => P[v]), w = T[t].map(v => P[v === a ? b : v]), x = cross(sub(o[1], o[0]), sub(o[2], o[0])), y = cross(sub(w[1], w[0]), sub(w[2], w[0])); if (dot(x, y) <= 0.35 * Math.hypot(...x) * Math.hypot(...y)) { bad = true; break; } }
    if (bad) continue;
    for (const t of [...at[a]]) { if (T[t].includes(b)) { alive[t] = false; for (const v of T[t]) at[v].delete(t); } else { T[t] = T[t].map(v => (v === a ? b : v)); at[b].add(t); } }
    gone[a] = 1; for (let i = 0; i < 10; i++) Q[b][i] += Q[a][i];
    if (rim[a]) { for (const q of rimNear.get(a)) if (q !== b) { rimNear.get(q).delete(a); rimNear.get(q).add(b); rimNear.get(b).add(q); } rimNear.get(b).delete(a); }
    offer(b); for (const q of around(b)) offer(q);
  }
  const tri = T.filter((_, i) => alive[i]); return tri.length ? trim({ ...s, tri }) : s;
}

// ── Rays ─────────────────────────────────────────────────────────────────────

/** A tree of boxes over triangles, for fast straight-line tests. */
function tree(skins) {
  const own = [], A = [];
  skins.forEach((s, i) => { for (const [a, b, c] of s.tri) { own.push(i); A.push(...s.pos[a], ...sub(s.pos[b], s.pos[a]), ...sub(s.pos[c], s.pos[a])); } });
  const n = own.length, T = Float64Array.from(A), mid = Array.from({ length: n }, (_, i) => [0, 1, 2].map(k => T[i * 9 + k] + (T[i * 9 + 3 + k] + T[i * 9 + 6 + k]) / 3)), idx = Uint32Array.from({ length: n }, (_, i) => i), box = [], kid = [];
  const make = (from, to) => {
    const id = kid.length / 2, b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; kid.push(0, 0); box.push(...b);
    for (let q = from; q < to; q++) for (let k = 0; k < 3; k++) { const o = idx[q] * 9, p = T[o + k], e = T[o + 3 + k], f = T[o + 6 + k]; b[k] = Math.min(b[k], p, p + e, p + f); b[k + 3] = Math.max(b[k + 3], p, p + e, p + f); }
    for (let k = 0; k < 6; k++) box[id * 6 + k] = b[k] + (k < 3 ? -1e-7 : 1e-7);
    if (to - from <= 4) { kid[id * 2] = -1 - from; kid[id * 2 + 1] = to; return id; }
    const w = [0, 1, 2].map(k => b[k + 3] - b[k]), k = w.indexOf(Math.max(...w)), part = idx.slice(from, to).sort((a, c) => mid[a][k] - mid[c][k]); idx.set(part, from);
    const m = (from + to) >> 1, l = make(from, m), r = make(m, to); kid[id * 2] = l; kid[id * 2 + 1] = r; return id;
  };
  make(0, n);
  const B = Float64Array.from(box), K = Int32Array.from(kid), stack = new Int32Array(128);
  /** Calls hit(distance, triangle, faces the way the ray goes) for each crossing until it answers true. */
  const cast = (ox, oy, oz, dx, dy, dz, far, hit) => {
    let top = 0; stack[top++] = 0; const ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12), iz = 1 / (dz || 1e-12);
    while (top) {
      const id = stack[--top], o = id * 6, x0 = (B[o] - ox) * ix, x1 = (B[o + 3] - ox) * ix, y0 = (B[o + 1] - oy) * iy, y1 = (B[o + 4] - oy) * iy, z0 = (B[o + 2] - oz) * iz, z1 = (B[o + 5] - oz) * iz;
      const a = Math.max(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), 0), b = Math.min(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1), far);
      if (a > b) continue;
      const k = K[id * 2]; if (k >= 0) { stack[top++] = k; stack[top++] = K[id * 2 + 1]; continue; }
      for (let q = -1 - k; q < K[id * 2 + 1]; q++) {
        const i = idx[q], p = i * 9, ux = T[p + 3], uy = T[p + 4], uz = T[p + 5], vx = T[p + 6], vy = T[p + 7], vz = T[p + 8], hx = dy * vz - dz * vy, hy = dz * vx - dx * vz, hz = dx * vy - dy * vx, det = ux * hx + uy * hy + uz * hz;
        if (det < 1e-14 && det > -1e-14) continue;
        const sx = ox - T[p], sy = oy - T[p + 1], sz = oz - T[p + 2], u = (sx * hx + sy * hy + sz * hz) / det; if (u < 0 || u > 1) continue;
        const kx = sy * uz - sz * uy, ky = sz * ux - sx * uz, kz = sx * uy - sy * ux, v = (dx * kx + dy * ky + dz * kz) / det; if (v < 0 || u + v > 1) continue;
        const t = (vx * kx + vy * ky + vz * kz) / det; if (t > 0 && t < far && hit(t, i, det < 0)) return true;
      }
    }
    return false;
  };
  return { cast, own };
}
const dice = (s) => () => (s = (s * 48271) % 2147483647) / 2147483647;
const DIRS = Array.from({ length: 256 }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / 256, r = Math.sqrt(1 - y * y), a = i * 2.399963; return [r * Math.cos(a), y, r * Math.sin(a)]; });

/** Leaves out the triangles no eye can reach. */
function unseen(skins, eps) {
  const solid = skins.filter(s => !s.mat.clear), { cast } = tree(solid), eyes = DIRS.filter(d => d[1] > LOW);
  const free = (p, n) => { let c = 0; for (const d of eyes) { if (dot(d, n) < 0.03) continue; if (c++ % 2) continue; if (!cast(p[0] + n[0] * eps, p[1] + n[1] * eps, p[2] + n[2] * eps, d[0], d[1], d[2], 1e9, () => true)) return true; } return false; };
  return skins.map(s => {
    if (s.lies) return s;
    const tri = s.tri.filter(t => { const [a, b, c] = t.map(i => s.pos[i]), n = unit(cross(sub(b, a), sub(c, a))), m = add(add(add([0, 0, 0], a, 1 / 3), b, 1 / 3), c, 1 / 3); return free(m, n) || [a, b, c].some(q => free(add(m, sub(q, m), 0.85), n)) || [[a, b], [b, c], [c, a]].some(([p, q]) => free(add(m, sub(add(p, sub(q, p), 0.5), m), 0.8), n)); });
    return tri.length === s.tri.length ? s : trim({ ...s, tri });
  }).filter(s => s.tri.length);
}
/** Keeps only the corners that are used. */
function trim(s) {
  const map = new Map(), pos = [], nrm = [], from = [], tri = s.tri.map(t => t.map(v => { let q = map.get(v); if (q === undefined) { map.set(v, q = pos.length); pos.push(s.pos[v]); nrm.push(s.nrm[v]); from.push(v); } return q; }));
  return { ...s, area: undefined, pos, nrm, tri, gain: s.gain && from.map(i => s.gain[i]), over: s.over?.map(o => ({ ...o, mask: from.map(i => o.mask[i]) })).filter(o => o.mask.some(v => v > 0.5)) };
}

// ── Order ────────────────────────────────────────────────────────────────────

/** Cuts a skin along a wall. */
function cut(s, n, d) {
  const h = s.pos.map(p => dot(p, n) - d), pos = [...s.pos], nrm = [...s.nrm], gain = s.gain && [...s.gain], over = s.over?.map(o => ({ ...o, mask: [...o.mask] })), made = new Map(), A = [], B = [];
  const mid = (a, b) => { const key = a < b ? `${a},${b}` : `${b},${a}`; let q = made.get(key); if (q === undefined) { if (a > b) [a, b] = [b, a]; const t = h[a] / (h[a] - h[b]); q = pos.length; made.set(key, q); pos.push(add(pos[a], sub(pos[b], pos[a]), t)); nrm.push(unit(add(nrm[a], sub(nrm[b], nrm[a]), t))); gain?.push(gain[a] + (gain[b] - gain[a]) * t); over?.forEach(o => o.mask.push(o.mask[a] + (o.mask[b] - o.mask[a]) * t)); } return q; };
  for (const t of s.tri) {
    const up = t.map(i => h[i] >= 0), k = up.filter(Boolean).length;
    if (k === 3) { A.push(t); continue; } if (k === 0) { B.push(t); continue; }
    const one = k === 1, i = up.indexOf(one), [a, b, c] = [t[i], t[(i + 1) % 3], t[(i + 2) % 3]], p = mid(a, b), q = mid(a, c);
    (one ? A : B).push([a, p, q]); (one ? B : A).push([p, b, c], [p, c, q]);
  }
  const part = (tri) => (tri.length ? trim({ ...s, pos, nrm, tri, gain, over }) : null);
  return [part(A), part(B)];
}

function inOrder(skins, big) {
  const { cast, own } = tree(skins), rnd = dice(77), eyes = DIRS.filter(d => d[1] > LOW);
  const S = { a: [], b: [], w: [], p: [], q: [] }; // from a spot on skin a, looking to the eye, skin b is in the way
  skins.forEach((s, i) => {
    const areas = s.tri.map(([a, b, c]) => Math.hypot(...cross(sub(s.pos[b], s.pos[a]), sub(s.pos[c], s.pos[a])))), whole = areas.reduce((x, y) => x + y, 0), spots = Math.max(10, Math.min(500, Math.round((whole / big ** 2) * 1500))), rays = 26, folds = whole > big * big * 0.05 ? 130 : 26; // a big skin is looked at harder for folds over itself
    let t = 0, sum = areas[0];
    for (let k = 0; k < spots; k++) {
      const want = ((k + 0.5) / spots) * whole; while (sum < want && t < areas.length - 1) sum += areas[++t];
      const [a, b, c] = s.tri[t].map(v => s.pos[v]); let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
      const p = add(add(a, sub(b, a), u), sub(c, a), v), n = unit(cross(sub(b, a), sub(c, a)));
      for (let r = 0; r < folds; r++) {
        const d = eyes[(rnd() * eyes.length) | 0], f = dot(d, n); if (f < 0.04) continue;
        cast(p[0] + n[0] * big * 2e-5, p[1] + n[1] * big * 2e-5, p[2] + n[2] * big * 2e-5, d[0], d[1], d[2], 1e9, (l, tri, facing) => { if (facing && !(s.lies && l < s.lies) && (r < rays || own[tri] === i)) { S.a.push(i); S.b.push(own[tri]); S.w.push((f * whole) / spots); S.p.push(p); S.q.push(add(p, d, l)); } return false; });
      }
    }
  });
  // An eye always lies over the skin beside it.
  skins.forEach((s, i) => { if (s.eye) skins.forEach((k, j) => {
    if (k.lies) return; const spots = [];
    for (const [a, b, c] of k.tri) { const [A, B, C] = [k.pos[a], k.pos[b], k.pos[c]]; for (let u = 0; u <= 6; u++) for (let v = 0; v <= 6 - u; v++) { const p = add(add(A, sub(B, A), u / 6), sub(C, A), v / 6); if (Math.hypot(...sub(p, s.eye.at)) < s.eye.r * 2.2) spots.push(p); } }
    for (const p of spots) { S.a.push(j); S.b.push(i); S.w.push((big * big) / spots.length); S.p.push(p); S.q.push(add(add(s.eye.at, s.eye.out, s.eye.r), sub(p, s.eye.at), 0.5)); }
  }); });
  const out = [], tiny = big * big * 8e-5; let cuts = 0, given = 0; const area = (s) => s.area ??= s.tri.reduce((m, [a, b, c]) => m + Math.hypot(...cross(sub(s.pos[b], s.pos[a]), sub(s.pos[c], s.pos[a]))), 0);
  const solve = (nodes, list, depth) => { // nodes: ids into `live`; list: ids into S
    const at = new Map(nodes.map((v, i) => [v, i])), n = nodes.length, W = Array.from({ length: n }, () => new Map());
    for (const e of list) { const a = at.get(S.a[e]), b = at.get(S.b[e]); W[a].set(b, (W[a].get(b) ?? 0) + S.w[e]); }
    // When each covers the other but one hardly does, only the larger counts. A skin that folds over itself shows its dark
    // steps through, so there even a little counts.
    W.forEach((m, a) => m.forEach((w, b) => { const back = a === b ? 0 : W[b].get(a) ?? 0; if (w < Math.min(tiny, area(skins[nodes[a]]) * 0.012) * (a === b ? 0.02 : 1) || (back > 0 && w < back * 0.02)) m.delete(b); }));
    const num = new Int32Array(n).fill(-1), low = new Int32Array(n), on = new Uint8Array(n), st = [], groups = []; let c = 0;
    const visit = (root) => { // Tarjan's walk, without calling itself
      const work = [[root, [...W[root].keys()], 0]]; num[root] = low[root] = c++; st.push(root); on[root] = 1;
      while (work.length) {
        const top = work[work.length - 1], [v, kids] = top;
        if (top[2] < kids.length) { const w = kids[top[2]++]; if (num[w] < 0) { num[w] = low[w] = c++; st.push(w); on[w] = 1; work.push([w, [...W[w].keys()], 0]); } else if (on[w]) low[v] = Math.min(low[v], num[w]); } else { work.pop(); if (work.length) { const u = work[work.length - 1][0]; low[u] = Math.min(low[u], low[v]); } if (low[v] === num[v]) { const g = []; let w; do { w = st.pop(); on[w] = 0; g.push(w); } while (w !== v); groups.push(g); } }
      }
    };
    for (let i = 0; i < n; i++) if (num[i] < 0) visit(i);
    groups.reverse(); // what is covered comes first
    return groups.flatMap(g => {
      if (g.length === 1 && !W[g[0]].has(g[0])) return [nodes[g[0]]];
      const ids = g.map(i => nodes[i]), inside = new Set(ids), mine = list.filter(e => inside.has(S.a[e]) && inside.has(S.b[e]));
      const wall = depth < 24 && (pick(ids, mine) ?? pick(ids, mine, 0.002));
      if (!wall) { given++; return leastWrong(ids, mine); }
      cuts++;
      const [nn, d] = wall, A = [], B = [], to = new Map();
      for (const id of ids) { const h = skins[id].pos.map(p => dot(p, nn) - d), hi = Math.max(...h), lo = Math.min(...h), s = big * 1e-5; if (lo >= -s) A.push(id); else if (hi <= s) B.push(id); else { const [a, b] = cut(skins[id], nn, d); if (!a) { B.push(id); continue; } if (!b) { A.push(id); continue; } skins[id] = a; skins.push(b); A.push(id); B.push(skins.length - 1); to.set(id, skins.length - 1); } }
      const isA = new Set(A), LA = [], LB = [];
      for (const e of mine) { const pa = dot(S.p[e], nn) >= d, qa = dot(S.q[e], nn) >= d; if (to.has(S.a[e]) && !pa) S.a[e] = to.get(S.a[e]); if (to.has(S.b[e]) && !qa) S.b[e] = to.get(S.b[e]); const x = isA.has(S.a[e]), y = isA.has(S.b[e]); if (x && y) LA.push(e); else if (!x && !y) LB.push(e); }
      const plane = [...nn.map(v => +v.toFixed(5)), +d.toFixed(5)];
      // [normal, distance, the side the eye may be on, the other]: the engine paints the side away from the eye first.
      return [[...plane, solve(B, LB, depth + 1), solve(A, LA, depth + 1)]];
    });
  };
  /** No wall helps: paint next whatever covers the least of what is still to come. */
  function leastWrong(ids, mine) {
    const left = new Set(ids), out = [], over = new Map(ids.map(i => [i, new Map()]));
    for (const e of mine) if (S.a[e] !== S.b[e]) { const m = over.get(S.b[e]); m.set(S.a[e], (m.get(S.a[e]) ?? 0) + S.w[e]); }
    while (left.size) {
      let best = -1, least = Infinity;
      for (const i of left) { let w = 0; for (const [k, v] of over.get(i)) if (left.has(k)) w += v; if (w < least) { least = w; best = i; } }
      left.delete(best); out.push(best);
    }
    return out;
  }
  /** The wall that parts the most pairs that cover each other and cuts the fewest skins. */
  function pick(ids, mine, least = 0.03) {
    const some = mine.length > 3000 ? Array.from({ length: 3000 }, () => mine[(rnd() * mine.length) | 0]) : mine, tries = [], pts = ids.flatMap(i => (skins[i].pos.length > 40 ? skins[i].pos.filter((_, k) => k % 5 === 0) : skins[i].pos)), boxes = ids.map(i => skins[i].pos);
    if (!some.length) return null;
    for (let k = 0; k < 3; k++) { const v = pts.map(p => p[k]).sort((a, b) => a - b), ax = [0, 1, 2].map(i => +(i === k)); for (let q = 1; q < 16; q++) tries.push([ax, v[Math.floor((q / 16) * v.length)]]); }
    for (const [x, z] of [[1, 1], [1, -1]]) { const nn = unit([x, 0, z]), v = pts.map(p => dot(p, nn)).sort((a, b) => a - b); for (let q = 1; q < 8; q++) tries.push([nn, v[Math.floor((q / 8) * v.length)]]); }
    for (let q = 0; q < 70; q++) { const s = skins[ids[(rnd() * ids.length) | 0]], t = s.tri[(rnd() * s.tri.length) | 0], [a, b, c] = t.map(i => s.pos[i]), nn = unit(cross(sub(b, a), sub(c, a))); tries.push([nn, dot(a, nn) - big * 2e-5]); const e = unit(sub(b, a)), side = unit(cross(e, nn)); tries.push([side, dot(a, side)]); }
    for (let q = 0; q < 40; q++) { const e = some[(rnd() * some.length) | 0], A = skins[S.a[e]], B = skins[S.b[e]], c = (s) => s.pos.reduce((m, p) => add(m, p, 1 / s.pos.length), [0, 0, 0]), u = sub(c(B), c(A)); if (Math.hypot(...u) < 1e-6) continue; const nn = unit(u); tries.push([nn, dot(add(c(A), u, 0.5), nn)]); const l = unit(sub(S.q[e], S.p[e])); tries.push([l, dot(add(S.p[e], sub(S.q[e], S.p[e]), 0.5), l)]); }
    let best = null, score = least * 0.6; const total = some.reduce((s, e) => s + S.w[e], 0);
    for (const [nn, d] of tries) {
      let got = 0; for (const e of some) if ((dot(S.p[e], nn) >= d) !== (dot(S.q[e], nn) >= d)) got += S.w[e];
      if (got / total < least) continue;
      let split = 0; for (const p of boxes) { let up = false, down = false; for (const q of p) { const h = dot(q, nn) - d; if (h > big * 1e-5) up = true; else if (h < -big * 1e-5) down = true; if (up && down) { split++; break; } } }
      const sc = got / total / (1 + (split * 8) / Math.sqrt(ids.length + 3)); if (sc > score) { score = sc; best = [nn, d]; }
    }
    return best;
  }
  const order = solve(skins.map((_, i) => i), S.a.map((_, i) => i), 0);
  return { order, cuts, given };
}

// ── Light ────────────────────────────────────────────────────────────────────

const LAMPS = (() => { const a = unit(cross(KEY, [0, 1, 0])), b = cross(KEY, a), spread = [[0, 0], [0.05, 0.01], [-0.045, 0.025], [0.015, -0.05], [-0.02, 0.055]]; return Array.from({ length: YAWS }, (_, y) => { const t = (y / YAWS) * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t); return spread.map(([u, v]) => { const d = unit(add(add(KEY, a, u), b, v)); return [d[0] * c - d[2] * s, d[1], d[0] * s + d[2] * c]; }); }); })();

/** How much sky and lamp each corner sees. Triangles that a shadow's edge crosses are cut smaller. */
function lit(skins, shaders, big, floor, fine) {
  const { cast } = tree(shaders), reach = big * 0.55, eps = big * 0.0025, any = () => true, sky = DIRS.filter((_, i) => i % 3 === 0), seen = new Map();
  const look = (p, n) => {
    const key = [...p.map(v => Math.round(v / big * 2e4)), ...n.map(v => Math.round(v * 20))].join(); let r = seen.get(key); if (r) return r;
    const o = add(p, n, eps); let sum = 0, all = 0;
    for (const d of sky) { const c = dot(d, n); if (c <= 0.02) continue; all += c; if (d[1] < 0 && (floor - o[1]) / d[1] < reach) { sum += c * 0.35; continue; } if (!cast(...o, ...d, reach, any)) sum += c; }
    r = { open: 0.22 + 0.78 * (sum / (all || 1)) ** 1.15, buried: sum < all * 0.04, lamp: LAMPS.map(set => { if (dot(set[0], n) < -0.08) return 15; let c = 0; for (const d of set) if (!cast(...o, ...d, 1e9, any)) c++; return Math.round((c / set.length) * 15); }) };
    seen.set(key, r); return r;
  };
  return skins.map(s => {
    if (s.mat.clear) return { ...s, open: s.pos.map(() => 1), lamp: s.pos.map(() => new Array(YAWS).fill(15)) };
    let k = { ...s, pos: [...s.pos], nrm: [...s.nrm], tri: s.tri, gain: s.gain && [...s.gain], over: s.over?.map(o => ({ ...o, mask: [...o.mask] })) }, L = k.pos.map((p, i) => look(p, k.nrm[i]));
    const ends = [0, 1, 2].map(i => Math.max(...s.pos.map(p => p[i])) - Math.min(...s.pos.map(p => p[i]))), least = Math.hypot(...ends) < big * 0.16 ? Infinity : big * fine; // light on a small piece needs no fine edge
    for (let r = 0; r < 5; r++) {
      const mids = new Map(), split = (a, b) => {
        const key = a < b ? a * 1e6 + b : b * 1e6 + a; if (mids.has(key)) return mids.get(key);
        const l = Math.hypot(...sub(k.pos[a], k.pos[b])); let q = -1;
        const bend = L[a].lamp.reduce((m, v, i) => m + Math.abs(v - L[b].lamp[i]), 0);
        if (l > least && (bend > 90 || Math.abs(L[a].open - L[b].open) > 0.25 || (l > big * 0.3 && !s.mark))) { q = k.pos.length; k.pos.push(add(k.pos[a], sub(k.pos[b], k.pos[a]), 0.5)); k.nrm.push(unit(add(k.nrm[a], k.nrm[b]))); k.gain?.push((k.gain[a] + k.gain[b]) / 2); k.over?.forEach(o => o.mask.push((o.mask[a] + o.mask[b]) / 2)); L.push(look(k.pos[q], k.nrm[q])); }
        mids.set(key, q); return q;
      };
      const next = [];
      for (const [a, b, c] of k.tri) {
        const m = [split(a, b), split(b, c), split(c, a)], v = [a, b, c], has = m.filter(q => q >= 0).length;
        if (!has) next.push([a, b, c]);
        else if (has === 3) next.push([a, m[0], m[2]], [m[0], b, m[1]], [m[2], m[1], c], [m[0], m[1], m[2]]);
        else if (has === 1) { const i = m.findIndex(q => q >= 0), [x, y, z] = [v[i], v[(i + 1) % 3], v[(i + 2) % 3]]; next.push([x, m[i], z], [m[i], y, z]); }
        else { const i = m.findIndex(q => q < 0), [x, y, z] = [v[i], v[(i + 1) % 3], v[(i + 2) % 3]], p = m[(i + 1) % 3], q = m[(i + 2) % 3]; next.push([x, y, p], [x, p, q], [q, p, z]); }
      }
      const grew = next.length > k.tri.length; k.tri = next; if (!grew || next.length > 9000) break;
    }
    // A corner inside another piece sees nothing; it takes the light of the corners beside it, so no black patch shows at a joint.
    const near = k.pos.map(() => []); for (const [a, b, c] of k.tri) { near[a].push(b, c); near[b].push(a, c); near[c].push(a, b); }
    for (let r = 0; r < 4; r++) L = L.map((l, i) => { if (!l.buried) return l; const g = near[i].map(j => L[j]).filter(q => !q.buried); return g.length ? { open: g.reduce((m, q) => m + q.open, 0) / g.length, lamp: l.lamp.map((_, y) => Math.round(g.reduce((m, q) => m + q.lamp[y], 0) / g.length)) } : l; });
    k.open = L.map(l => l.open); k.lamp = L.map(l => l.lamp);
    return k;
  });
}

/** A box that keeps a place for something else in the paint order. */
function boxOf(slot, [x, y, z], w) {
  const h = w / 2, pos = [0, 1, 2, 3, 4, 5, 6, 7].map(i => [x + (i & 1 ? h : -h), y + (i & 2 ? w : 0), z + (i & 4 ? h : -h)]);
  return { slot, mat: {}, pos, nrm: pos.map(p => unit(sub(p, [x, y + h, z]))), tri: [[0, 2, 3], [0, 3, 1], [4, 5, 7], [4, 7, 6], [0, 4, 6], [0, 6, 2], [1, 3, 7], [1, 7, 5], [0, 1, 5], [0, 5, 4], [2, 6, 7], [2, 7, 3]] };
}

// ── The file ─────────────────────────────────────────────────────────────────

const b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');

/** `fine`: the smallest triangle a shadow's edge is cut to, as a share of the thing's size. `level`: the floor's height.
 * `front`: the turn, in degrees, that shows its front; 90 for all that face left, as vehicles and animals do.
 * `slots`: { name: { at: [x, y, z], size, turn } }, places in the model's own measures where another thing can stand, its feet at
 * `at`, no wider or higher than `size`, facing `turn`. An unseen box takes its place in the paint order. */
export function bake({ skins, shades, soft = 1 }, { fine = 0.06, smooth = 0.003 * soft, level, front, slots = {} } = {}) {
  const pts = skins.flatMap(s => s.pos), lo = [0, 1, 2].map(i => pts.reduce((m, p) => Math.min(m, p[i]), 1e9)), hi = [0, 1, 2].map(i => pts.reduce((m, p) => Math.max(m, p[i]), -1e9)), mid = lo.map((l, i) => (l + hi[i]) / 2);
  const move = (p) => sub(p, mid); skins = skins.map(s => ({ ...s, pos: s.pos.map(move), ...(s.eye ? { eye: { ...s.eye, at: move(s.eye.at) } } : {}) })); shades = shades.map(h => h.map(move));
  const size = pts.reduce((m, p) => Math.max(m, Math.hypot(...sub(p, mid))), 0), floor = (level ?? lo[1]) - mid[1];
  const shaders = skins.filter(s => !s.mat.clear && !s.mark); // before anything is cut
  const count = (l) => l.reduce((m, s) => m + s.tri.length, 0), raw0 = count(skins); skins = skins.map(s => lighter(s, size * smooth, size));
  const light0 = count(skins); let live = unseen(skins, size * 1e-4).filter(s => s.tri.reduce((m, [a, b, c]) => m + Math.hypot(...cross(sub(s.pos[b], s.pos[a]), sub(s.pos[c], s.pos[a]))) / 2, 0) > size * size * 6e-6); const seen0 = count(live);
  live.push(...Object.entries(slots).map(([slot, q]) => boxOf(slot, move(q.at), q.size)));
  const { order: whole, cuts, given } = inOrder(live, size), named = new Map(), solid = []; live.forEach((s, i) => { if (s.slot) named.set(i, s.slot); else { named.set(i, solid.length); solid.push(s); } });
  const name = (list) => list.map(it => (Array.isArray(it) ? [...it.slice(0, 4), name(it[4]), name(it[5])] : named.get(it))), order = name(whole), places = Object.fromEntries(Object.entries(slots).map(([k, q]) => [k, { at: move(q.at).map(v => +v.toFixed(4)), size: q.size, turn: q.turn ?? 0 }])); live = solid; live = live.map(s => lighter(s, size * 0.00045, size)); const cut0 = count(live); live = lit(live, shaders, size, floor, fine);
  const mats = [], matAt = (m) => { const q = { color: m.color }; for (const k of ['gloss', 'metal', 'glow', 'dust']) if (m[k]) q[k] = m[k]; if (m.clear) q.clear = 1; if (m.gloss === 0) q.gloss = 0; const key = JSON.stringify(q); let i = mats.findIndex(x => JSON.stringify(x) === key); if (i < 0) { i = mats.length; mats.push(q); } return i; };
  const unitOf = (size * 1.02) / 32767, P = [], N = [], O = [], G = [], Q = [], T = [], rows = []; let v = 0, t = 0;
  for (const s of live) {
    if (s.pos.length > 65535) throw new Error('a skin has too many corners');
    rows.push([matAt(s.mat), v, s.pos.length, t, s.tri.length, 0, (s.over ?? []).map(o => [matAt(o.mat), b64(Uint8Array.from(o.mask, x => Math.round(x * 255)))])]);
    s.pos.forEach((p, i) => { P.push(...p.map(x => Math.round(x / unitOf))); N.push(...s.nrm[i].map(x => Math.round(x * 127))); O.push(Math.round(s.open[i] * 255)); G.push(Math.round(Math.min(2.55, s.gain?.[i] ?? 1) * 100)); for (let y = 0; y < YAWS; y += 2) Q.push(s.lamp[i][y] | (s.lamp[i][y + 1] << 4)); });
    for (const q of s.tri) T.push(...q);
    v += s.pos.length; t += s.tri.length;
  }
  // For the shadow on the floor: a few outer points of each piece, and of each small block of a large one.
  const hulls = []; for (const h of shades) { const w = size * 0.16, wide = Math.max(...[0, 1, 2].map(i => h.reduce((m, p) => Math.max(m, p[i]), -1e9) - h.reduce((m, p) => Math.min(m, p[i]), 1e9))), bins = new Map(); if (h.length < 700 || wide < w * 2) bins.set(0, h); else for (let i = 0; i < h.length; i += 3) { const c = [0, 1, 2].map(k => Math.floor(h[i][k] / w)).join(); (bins.get(c) ?? bins.set(c, []).get(c)).push(h[i], h[i + 1], h[i + 2]); } for (const b of bins.values()) { const far = new Set(); for (let i = 0; i < DIRS.length; i += 6) { let m = -1e9, at = 0; b.forEach((p, k) => { const d = dot(p, DIRS[i]); if (d > m) { m = d; at = k; } }); far.add(b[at].map(x => Math.round(x / unitOf)).join()); } const list = [...far].map(k => k.split(',').map(Number)), d = Math.hypot(...[0, 1, 2].map(i => Math.max(...list.map(p => p[i])) - Math.min(...list.map(p => p[i])))) * unitOf; if (list.length > 2 && d > size * 0.07) hulls.push(b64(Int16Array.from(list.flat()))); } }
  const steps = [raw0, light0, seen0].map(n => n).join(' > ');
  return { file: { size: +size.toFixed(5), floor: +floor.toFixed(5), unit: unitOf, yaws: YAWS, ...(front === undefined ? {} : { front }), ...(Object.keys(places).length ? { slots: places } : {}), mats, pos: b64(Int16Array.from(P)), nrm: b64(Int8Array.from(N)), open: b64(Uint8Array.from(O)), gain: b64(Uint8Array.from(G)), lit: b64(Uint8Array.from(Q)), tri: b64(Uint16Array.from(T)), surfs: rows, order, shade: hulls }, facts: { steps, cut0, skins: live.length, corners: v, triangles: t, cuts, given } };
}

/**
 * Looks at a finished file from many sides and compares what is painted on top with what is truly nearest. Gives the share of
 * spots where a piece shows that something else should hide. `m` is the file as the engine reads it.
 */
export function misplaced(m, { looks = 60, spots = 500 } = {}) {
  const skins = m.surfs.map(s => ({ pos: Array.from({ length: s.nv }, (_, i) => Array.from(m.pos.subarray((s.v0 + i) * 3, (s.v0 + i) * 3 + 3))), tri: Array.from({ length: s.nt }, (_, t) => Array.from(s.tri.subarray(t * 3, t * 3 + 3))) })), { cast, own } = tree(skins), rnd = dice(5), sums = [], where = []; let all = 0; skins.forEach((s, i) => s.tri.forEach(([a, b, c], t) => { all += Math.hypot(...cross(sub(s.pos[b], s.pos[a]), sub(s.pos[c], s.pos[a]))); sums.push(all); where.push([i, t]); })); const place = new Int32Array(skins.length);
  let seen = 0; const bad = [];
  for (let l = 0; l < looks; l++) {
    const yaw = (l / looks) * 2 * Math.PI, pitch = ((-25 + rnd() * 100) * Math.PI) / 180, far = m.size * 4.6, eye = [-Math.sin(yaw) * Math.cos(pitch) * far, Math.sin(pitch) * far, Math.cos(yaw) * Math.cos(pitch) * far];
    let at = 0; const walk = (list) => { for (const it of list) if (typeof it === 'number') place[it] = at++; else if (typeof it !== 'string') { const up = dot(it, eye) > it[3]; walk(it[up ? 4 : 5]); walk(it[up ? 5 : 4]); } }; walk(m.order);
    for (let i = 0; i < spots; i++) {
      let lo = 0, hi = sums.length - 1; for (const want = rnd() * all; lo < hi;) { const q = (lo + hi) >> 1; if (sums[q] < want) lo = q + 1; else hi = q; }
      const s = skins[where[lo][0]], t = s.tri[where[lo][1]], u = rnd(), v = rnd() * (1 - u), p = add(add(s.pos[t[0]], sub(s.pos[t[1]], s.pos[t[0]]), u), sub(s.pos[t[2]], s.pos[t[0]]), v), d = unit(sub(p, eye)), hits = [];
      cast(...eye, ...d, 1e9, (far, tri, facing) => { if (!facing) hits.push([far, own[tri]]); return false; });
      if (!hits.length) continue; seen++;
      const near = hits.reduce((a, b) => (b[0] < a[0] ? b : a)), top = hits.reduce((a, b) => (place[b[1]] > place[a[1]] ? b : a));
      if (top[1] !== near[1] && top[0] - near[0] > m.size * 0.012) bad.push([near[1], top[1], (yaw * 180) / Math.PI, (pitch * 180) / Math.PI, add(eye, d, near[0])]);
    }
  }
  return { share: bad.length / seen, bad };
}
