/**
 * Turns a drawing's own 3D model into triangles a graphics chip can draw, so the animals and machines of the picture library
 * can stand in a scene whose light, weather and camera move. Nothing is drawn again: the same bones, skin, paint and
 * materials are used. A moving creature keeps one skin through all its poses: each spot of skin rides on the bones it lies on.
 *
 * A mesh: { nv, base: Uint8Array (8 a vertex), poses: Int16Array (4 a vertex a frame), clips, lods: [Uint32Array], scale }.
 *   base: red, green, blue (square roots of linear light), how much sky it sees, gloss, metal, glow, flags (low 4 bits: node; 16: seen from both sides; 32: window or lamp; 64: moves in the wind; 128: with 32, a flame)
 *   poses: x, y, z as shares of `scale`, and the normal folded into two signed bytes
 */
import { ShapeUtils, Vector2 } from 'three';
import { MeshoptSimplifier } from 'meshoptimizer';
import { linear } from './light.mjs';
import { SKY, lampMap } from './living.mjs';
import { skin } from './flesh.mjs';
import { add, cross, dot, mean, sub, unit } from './solids.mjs';

await MeshoptSimplifier.ready;
const LEG = /^(LF|LH|RF|RH)\b/, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const byte = (v) => Math.round(clamp(v) * 255);
/** A normal as two signed bytes. */
function fold([x, y, z]) {
  const l = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; let a = x / l, b = y / l;
  if (z < 0) [a, b] = [(1 - Math.abs(b)) * (a < 0 ? -1 : 1), (1 - Math.abs(a)) * (b < 0 ? -1 : 1)];
  return (Math.round(a * 127) & 255) | ((Math.round(b * 127) & 255) << 8);
}

/** How much sky each spot sees, 0 to 1. */
function sky(pos, nrm, tri, both, size = 260) {
  const nv = pos.length / 3, m = { pos, nv, tri, nt: tri.length / 3 }, open = new Float32Array(nv), all = new Float32Array(nv);
  for (const d of SKY) {
    const l = lampMap(m, d, size), b = 2.4 / l.s;
    for (let i = 0; i < nv; i++) {
      const n = [nrm[i * 3], nrm[i * 3 + 1], nrm[i * 3 + 2]]; let c = dot(n, d);
      c = (both?.[i] ? Math.abs(c) : Math.max(0, c)) + 0.05; all[i] += c;
      open[i] += c * l.open(pos[i * 3] + n[0] * b, pos[i * 3 + 1] + n[1] * b, pos[i * 3 + 2] + n[2] * b, b * 0.5);
    }
  }
  return open.map((v, i) => (all[i] ? v / all[i] : 1));
}

/** Turns every triangle the way its skin faces, as the simplifier needs. */
function facing(tri, pos, nrm) {
  for (let i = 0; i < tri.length; i += 3) {
    const [a, b, c] = [tri[i], tri[i + 1], tri[i + 2]], P = (v) => [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]], n = cross(sub(P(b), P(a)), sub(P(c), P(a)));
    let d = 0; for (const v of [a, b, c]) d += n[0] * nrm[v * 3] + n[1] * nrm[v * 3 + 1] + n[2] * nrm[v * 3 + 2];
    if (d < 0) { tri[i + 1] = c; tri[i + 2] = b; }
  }
  return tri;
}

/** Fewer triangles where the shape and colour allow it. Every level uses the same list of spots. */
function levels(tri, pos, attrs, targets) {
  const out = [];
  let from = Uint32Array.from(tri);
  for (const [i, t] of targets.entries()) {
    if (from.length > t * 3) {
      let [q] = MeshoptSimplifier.simplifyWithAttributes(from, pos, 3, attrs, 7, [0.5, 0.5, 0.5, 0.25, 0.25, 0.25, 0.2], null, t * 3, 1, i ? ['Prune', 'Permissive'] : []);
      if (q.length > t * 3 * 1.6) [q] = MeshoptSimplifier.simplify(q, pos, 3, t * 3, 1, ['Prune', 'Permissive']);
      if (q.length > t * 3 * 1.6) [q] = MeshoptSimplifier.simplifySloppy(q, pos, 3, null, t * 3, 1);
      if (q.length) from = q;
    }
    out.push(from);
  }
  return out;
}

/** Keeps the spots the levels use, in the order they are used. */
function pack(lods, nv) {
  const at = new Int32Array(nv).fill(-1), keep = [];
  for (const l of lods) for (const v of l) if (at[v] < 0) { at[v] = keep.length; keep.push(v); }
  return { keep, lods: lods.map(l => Uint32Array.from(l, v => at[v])) };
}

function write(frames, clips, base, lods) {
  let scale = 0; for (const f of frames) for (const v of f.pos) scale = Math.max(scale, Math.abs(v));
  const nv = frames[0].pos.length / 3, poses = new Int16Array(nv * 4 * frames.length);
  frames.forEach((f, k) => { for (let i = 0; i < nv; i++) { const o = (k * nv + i) * 4; for (let c = 0; c < 3; c++) poses[o + c] = Math.round((f.pos[i * 3 + c] / scale) * 32767); poses[o + 3] = (fold([f.nrm[i * 3], f.nrm[i * 3 + 1], f.nrm[i * 3 + 2]]) << 16) >> 16; } });
  return { nv, base, poses, clips, lods, scale };
}

// ── Creatures ────────────────────────────────────────────────────────────────

/** Moves every tube station and every spot of the laid-on pieces. `f(p, name)` gives the new place. */
function warp(body, f) {
  const b = { tubes: body.tubes.map(t => ({ ...t, flat: undefined, pts: t.pts.map(p => [...f(p.slice(0, 3), t.name), p[3], p[4]]) })), meshes: body.meshes.map(m => {
    const pos = [...m.pos], nrm = [...m.nrm], h = 1e-3;
    for (let i = 0; i < pos.length; i += 3) { const p = m.pos.slice(i, i + 3), n = m.nrm.slice(i, i + 3), q = f(p, m.name), a = unit(Math.abs(n[1]) > 0.8 ? cross(n, [1, 0, 0]) : cross(n, [0, 1, 0])), c = cross(n, a), u = sub(f(add(p, a, h), m.name), q), v = sub(f(add(p, c, h), m.name), q); let w = unit(cross(u, v)); if (dot(cross(a, c), n) < 0) w = w.map(x => -x); for (let k = 0; k < 3; k++) { pos[i + k] = q[k]; nrm[i + k] = w[k]; } }
    return { ...m, pos, nrm };
  }) };
  b.eyes = body.eyes; b.dy = body.dy;
  return b;
}
const swing = ([x, y, z], [cx, cy], a) => { const c = Math.cos(a), s = Math.sin(a); return [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c, z]; };

/** Standing: each leg is taken from the moment its foot is under it. */
function standing(build, t, { order = { LH: 0, LF: 0.24, RH: 0.5, RF: 0.74 }, down = 0.62 } = {}) {
  const b = build(t), at = Object.fromEntries(Object.entries(order).map(([n, o], i) => [n, build((((o + down / 2 + [0.05, -0.03, -0.05, 0.02][i]) % 1) + 1) % 1)])), leg = (n) => LEG.exec(n)?.[1];
  return Object.assign(Object.create(Object.getPrototypeOf(b)), b, { tubes: b.tubes.map((q, i) => (leg(q.name) ? at[leg(q.name)].tubes[i] : q)), meshes: b.meshes.map((q, i) => (leg(q.name) ? at[leg(q.name)].meshes[i] : q)) });
}
/** Head down to the grass. `neck`: where the neck bends from. `poll`: the top of the neck. `pitch`: how much further the head tips. */
function grazing(body, { neck, poll, pitch = 25, low = 0.03 }) {
  const dir = unit([poll[0] - neck[0], poll[1] - neck[1], 0]), L = Math.hypot(poll[0] - neck[0], poll[1] - neck[1]), D = Math.PI / 180;
  const bend = (a) => (p, name) => {
    if (LEG.test(name)) return p;
    const s = ((p[0] - neck[0]) * dir[0] + (p[1] - neck[1]) * dir[1]) / L, w = ease((s + 0.25) / 0.75), h = ease((s - 0.72) / 0.36);
    return swing(swing(p, poll, (pitch * D - a) * h), neck, a * w);
  };
  let lo = 0, hi = 2.4;
  const foot = (a) => { let y = 9; const f = bend(a); for (const t of body.tubes) if (/head|nose|muzzle|snout|bill|beak/.test(t.name)) for (const p of t.pts) y = Math.min(y, f(p.slice(0, 3), t.name)[1] - p[3]); return y; };
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (foot(m) > low) lo = m; else hi = m; }
  return warp(body, bend(lo));
}
/** Lying with the legs tucked under. `fore`, `hind`: [x, height] where each leg leaves the body. */
function lying(body, { fore, hind, nod = 0, neck, poll }) {
  let belly = 9; for (const t of body.tubes) if (!t.cut && /trunk|wool|body/.test(t.name)) for (const p of t.pts) belly = Math.min(belly, p[1] - p[3]);
  const drop = belly - 0.01, top = { F: fore, H: hind };
  const down = warp(body, (p, name) => {
    const leg = LEG.exec(name)?.[1]; if (!leg) return [p[0], p[1] - drop, p[2]];
    const [X, H] = top[leg[1]], l = H - p[1]; if (l <= 0) return [p[0], p[1] - drop, p[2]];
    const half = H * 0.52, q = l < half ? l : 2 * half - l, side = Math.sign(p[2]) || 1, sit = Math.max(0.045, H - drop - l * 1.4), off = p[0] - X;
    return [X + off * 0.25 - q * 0.82, l < half ? sit + 0.02 : 0.04, p[2] + side * (0.03 + 0.05 * ease(l / half))];
  });
  if (!nod) return down;
  const dir = unit([poll[0] - neck[0], poll[1] - neck[1], 0]), L = Math.hypot(poll[0] - neck[0], poll[1] - neck[1]), N = [neck[0], neck[1] - drop];
  return warp(down, (p, name) => (LEG.test(name) ? p : swing(p, N, nod * (Math.PI / 180) * ease((((p[0] - N[0]) * dir[0] + (p[1] - N[1]) * dir[1]) / L + 0.2) / 0.8))));
}

/** The frame of every station of a tube: its place, the way it runs, and the way across. */
function rails(t) {
  return (t.rails ??= t.pts.map((p, i) => {
    const a = t.pts[Math.max(0, i - 1)], b = t.pts[Math.min(t.pts.length - 1, i + 1)], d = t.pts.length > 1 ? unit(sub(b.slice(0, 3), a.slice(0, 3))) : [1, 0, 0];
    const across = unit(sub(t.axis, d.map(v => v * dot(d, t.axis))));
    return { p: p.slice(0, 3), d, a: across, b: cross(d, across) };
  }));
}
const between = (r, i, s) => { const A = r[i], B = r[Math.min(r.length - 1, i + 1)], m = (k) => A[k].map((v, c) => v + (B[k][c] - v) * s), d = unit(m('d')), a = unit(sub(m('a'), d.map(v => v * dot(d, m('a'))))); return { p: m('p'), d, a, b: cross(d, a) }; };

/**
 * `more`: { legs: {order, down}, graze, lie, clips: { name: { frames, seconds, from } }, tris: [near, far], cell }.
 * Clip sources: 'move' (the drawing's own movement), 'stand', 'graze', 'lie'.
 */
export function creatureMesh(creature, more = {}) {
  const { build, mats, paint } = creature, rest = build(creature.still ?? 0), mesh = skin(rest, more.cell ?? creature.cell * 1.25), { nv, pos, nrm } = mesh;
  const body = mesh.names.length - rest.meshes.length, laid = (i) => mesh.who[i] >= body; // ears, feathers and hair are seen from both sides
  const colour = new Float32Array(nv * 7), base = new Uint8Array(nv * 8), eye = [creature.view.from[0], creature.view.from[1], creature.view.from[2]];
  for (let i = 0; i < nv; i++) {
    const p = [...pos.slice(i * 3, i * 3 + 3)], n = [...nrm.slice(i * 3, i * 3 + 3)], said = paint(mesh.names[mesh.who[i]], mesh.uv[i * 3], mesh.uv[i * 3 + 1], mesh.uv[i * 3 + 2], p, rest, dot(n, sub(eye, p)) > 0);
    const layer = Array.isArray(said) && Array.isArray(said[0]) ? said.at(-1) : said, [name, gain = 1] = Array.isArray(layer) ? layer : [layer], M = mats[name];
    const c = (M.skin ? M.skin(p) : M.rgb ?? linear(M.color)).map(v => v * gain);
    for (let k = 0; k < 3; k++) { colour[i * 7 + k] = Math.sqrt(clamp(c[k])) ; base[i * 8 + k] = byte(Math.sqrt(clamp(c[k]))); colour[i * 7 + 3 + k] = n[k]; }
    colour[i * 7 + 6] = M.gloss ?? 0.4;
    base[i * 8 + 4] = byte(M.gloss ?? 0.4); base[i * 8 + 5] = byte(M.metal ?? 0); base[i * 8 + 6] = byte((M.glow ?? 0) / 2); base[i * 8 + 7] = laid(i) ? 16 : 0;
  }
  const P = levels(facing(mesh.tri, pos, nrm), pos, colour, more.tris ?? [7000, 1500]), { keep, lods } = pack(P, nv), open = sky(pos, nrm, mesh.tri, Array.from({ length: nv }, (_, i) => laid(i))), n = keep.length, out = new Uint8Array(n * 8);
  keep.forEach((v, i) => { out.set(base.subarray(v * 8, v * 8 + 8), i * 8); out[i * 8 + 3] = byte(open[v]); });
  // Which bones each kept spot rides on, and where it lies on them.
  const flesh = body, starts = []; let s = 0; // laid-on pieces come after the skin, in order
  const total = rest.meshes.reduce((a, m) => a + m.pos.length / 3, 0); s = nv - total; for (const m of rest.meshes) { starts.push(s); s += m.pos.length / 3; }
  const rides = keep.map(v => {
    if (mesh.who[v] >= flesh) { const m = mesh.who[v] - flesh; return { m, i: v - starts[m] }; }
    const p = [...pos.slice(v * 3, v * 3 + 3)], nn = [...nrm.slice(v * 3, v * 3 + 3)], near = [];
    rest.tubes.forEach((t, ti) => {
      if (t.cut) return;
      let best = 1e9, bi = 0, bs = 0;
      for (let i = 0; i < Math.max(1, t.pts.length - 1); i++) { const a = t.pts[i], b = t.pts[Math.min(t.pts.length - 1, i + 1)], d = sub(b, a), l = dot(d, d), q = l ? clamp(dot(sub(p, a), d) / l) : 0, c = add(a, d, q), e = Math.hypot(...sub(p, c.slice(0, 3))) - (a[3] + (b[3] - a[3]) * q + a[4] + (b[4] - a[4]) * q) / 2; if (e < best) { best = e; bi = i; bs = q; } }
      near.push([best, ti, bi, bs]);
    });
    near.sort((a, b) => a[0] - b[0]);
    const lead = near[0][0], list = near.slice(0, 4).map(q => [Math.exp(-(q[0] - lead) / 0.022), ...q.slice(1)]).filter(q => q[0] > 0.04), W = list.reduce((a, q) => a + q[0], 0);
    return { on: list.map(([w, ti, bi, bs]) => { const f = between(rails(rest.tubes[ti]), bi, bs), d = sub(p, f.p); return { w: w / W, ti, bi, bs, at: [dot(d, f.d), dot(d, f.a), dot(d, f.b)], n: [dot(nn, f.d), dot(nn, f.a), dot(nn, f.b)] }; }) };
  });
  const frames = [], clips = {};
  const still = (t) => (more.hold === undefined ? standing(build, t, more.legs) : build(more.hold)); // `hold`: the moment a bird has both feet down
  const pose = { move: (t) => build(t), stand: still, graze: (t) => grazing(still(t), more.graze), lie: (t) => lying(still(t), { ...more.lie, neck: more.graze?.neck, poll: more.graze?.poll }) };
  for (const [name, { frames: count, seconds, from = 'move' }] of Object.entries(more.clips ?? { move: { frames: 16, seconds: creature.motion.seconds } })) {
    clips[name] = { at: frames.length, frames: count, seconds };
    for (let k = 0; k < count; k++) {
      const b = pose[from](k / count), fp = new Float32Array(n * 3), fn = new Float32Array(n * 3);
      rides.forEach((r, i) => {
        let q = [0, 0, 0], nn = [0, 0, 0];
        if (r.on) for (const o of r.on) { const f = between(rails(b.tubes[o.ti]), o.bi, o.bs), go = (v) => [0, 1, 2].map(c => f.d[c] * v[0] + f.a[c] * v[1] + f.b[c] * v[2]); q = add(q, add(f.p, go(o.at)), o.w); nn = add(nn, go(o.n), o.w); }
        else { q = b.meshes[r.m].pos.slice(r.i * 3, r.i * 3 + 3); nn = b.meshes[r.m].nrm.slice(r.i * 3, r.i * 3 + 3); }
        fp.set(q, i * 3); fn.set(unit([...nn]), i * 3);
      });
      frames.push({ pos: fp, nrm: fn });
    }
  }
  return write(frames, clips, out, lods);
}

// ── Built and turned things ──────────────────────────────────────────────────

/** `node(solid)`: 0, or which moving group (1 to 15) the piece belongs to. `flag(solid)` and `mark(material)`: extra bits. */
export function modelMesh(model, { node = () => 0, flag = () => 0, mark = () => 0, tris = [9000, 1500], size, creased = 42 } = {}) {
  const pos = [], nrm = [], col = [], base = [], both = [], tri = [];
  for (const s of model.solids) {
    const M = s.mat, twin = s.faces?.length === 2 && s.faces[0].quads?.[0].p === s.faces[1].quads?.[0].p, bits = node(s) | flag(s) | (M.clear ? 32 : 0) | (s.sheet || twin ? 16 : 0); // a twin is one skin given once for each side
    const put = (p, n, m = M) => { const c = m.skin ? m.skin(p) : linear(m.color), q = c.map(v => Math.sqrt(clamp(v))); pos.push(...p); nrm.push(...n); col.push(...q, ...n, m.gloss ?? 0.4); base.push(...q.map(byte), 255, byte(m.gloss ?? 0.4), byte(m.metal ?? 0), byte((m.glow ?? 0) / 2), bits | mark(m)); both.push(bits & 16); return pos.length / 3 - 1; };
    const quad = (p, n, m) => { const i = p.map((q, k) => put(q, Array.isArray(n[0]) ? n[k] : n, m)); tri.push(i[0], i[1], i[2], i[0], i[2], i[3]); };
    const cap = (rings, n, m) => {
      const a = unit(Math.abs(n[1]) > 0.9 ? cross(n, [1, 0, 0]) : cross([0, 1, 0], n)), b = cross(n, a), flat = rings.map(r => r.map(p => new Vector2(dot(p, a), dot(p, b)))), at = rings.flat().map(p => put(p, n, m));
      for (const t of ShapeUtils.triangulateShape(flat[0], flat.slice(1))) tri.push(at[t[0]], at[t[1]], at[t[2]]);
    };
    if (s.sphere) {
      const { c, r } = s.sphere, U = 14, V = 9, at = [];
      for (let i = 0; i <= V; i++) for (let j = 0; j <= U; j++) { const e = (i / V) * Math.PI, a = (j / U) * 2 * Math.PI, n = [Math.sin(e) * Math.cos(a), Math.cos(e), Math.sin(e) * Math.sin(a)]; at.push(put(add(c, n, r), n)); }
      for (let i = 0; i < V; i++) for (let j = 0; j < U; j++) { const o = i * (U + 1) + j; tri.push(at[o], at[o + 1], at[o + U + 2], at[o], at[o + U + 2], at[o + U + 1]); }
    } else if (s.hose) {
      const { pts, r } = s.hose, at = pts.map((p, i) => { const d = unit(sub(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)])), a = unit(Math.abs(d[1]) > 0.9 ? cross(d, [1, 0, 0]) : cross(d, [0, 1, 0])), b = cross(d, a); return Array.from({ length: 7 }, (_, j) => { const q = (j / 6) * 2 * Math.PI, n = add(a.map(v => v * Math.cos(q)), b, Math.sin(q)); return put(add(p, n, r), n); }); });
      for (let i = 0; i < at.length - 1; i++) for (let j = 0; j < 6; j++) tri.push(at[i][j], at[i][j + 1], at[i + 1][j + 1], at[i][j], at[i + 1][j + 1], at[i + 1][j]);
    } else for (const f of twin ? s.faces.slice(0, 1) : s.faces) {
      if (f.kind === 'cap') { cap([f.p, ...f.holes], f.n); continue; }
      // A skin made of tiles is smooth where its tiles nearly agree.
      const key = (p) => p.map(v => Math.round(v * 2e3)).join(), around = new Map();
      if (f.kind === 'patch' && !f.quads[0].corner) for (const q of f.quads) for (const p of q.p) { const k = key(p); around.has(k) ? around.get(k).push(q.n) : around.set(k, [q.n]); }
      for (const q of f.quads) quad(q.p, q.corner ?? (q.n0 ? [q.n0, q.n1, q.n1, q.n0] : around.size ? q.p.map(p => unit(around.get(key(p)).filter(n => dot(n, q.n) > Math.cos((creased * Math.PI) / 180)).reduce((a, n) => add(a, n), [0, 0, 0]))) : q.n));
    }
    for (const m of s.paints ?? []) {
      if (!m.width) { cap([m.p.map(p => add(p, m.n, 0.006))], m.n, m.mat); continue; }
      for (let i = 0; i < m.p.length - 1; i++) { const [a, b] = [m.p[i], m.p[i + 1]].map(p => add(p, m.n, 0.007)), w = unit(cross(m.n, sub(b, a))).map(v => (v * m.width) / 2); quad([sub(a, w), sub(b, w), add(b, w), add(a, w)], m.n, m.mat); }
    }
  }
  const P = Float32Array.from(pos), N = Float32Array.from(nrm), T = facing(Uint32Array.from(tri), P, N), open = sky(P, N, T, both, size);
  const { keep, lods } = pack(levels(T, P, Float32Array.from(col), tris), P.length / 3), out = new Uint8Array(keep.length * 8);
  keep.forEach((v, i) => { for (let k = 0; k < 8; k++) out[i * 8 + k] = base[v * 8 + k]; out[i * 8 + 3] = byte(open[v]); });
  const take = (A) => Float32Array.from(keep.flatMap(v => [A[v * 3], A[v * 3 + 1], A[v * 3 + 2]]));
  return write([{ pos: take(P), nrm: take(N) }], { still: { at: 0, frames: 1, seconds: 1 } }, out, lods);
}

/**
 * Many meshes in one file: a length, a JSON list, then the numbers. Poses are kept as steps from the moment before, coordinate by
 * coordinate, `fine` units of 1/32767 a step, which zips to about a third.
 */
const FINE = 12;
export function bundle(meshes) {
  const parts = [], list = {}; let at = 0;
  const push = (a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), here = at; parts.push(b); at += b.length; const pad = (4 - (at % 4)) % 4; if (pad) { parts.push(Buffer.alloc(pad)); at += pad; } return here; };
  for (const [name, m] of Object.entries(meshes)) {
    const wide = m.nv > 65535, N = m.nv, F = m.poses.length / N / 4, b8 = new Int8Array(m.poses.buffer, m.poses.byteOffset), first = new Int16Array(N * 3), steps = new Int16Array(N * 3 * (F - 1)), turns = new Int8Array(N * 2 * F);
    let o = 0; const q = (f, i, c) => Math.max(-2730, Math.min(2730, Math.round(m.poses[(f * N + i) * 4 + c] / FINE)));
    for (let f = 0; f < F; f++) { for (let c = 0; c < 3; c++) for (let i = 0; i < N; i++) if (f) steps[o++] = q(f, i, c) - q(f - 1, i, c); else first[c * N + i] = q(0, i, c); for (let c = 0; c < 2; c++) for (let i = 0; i < N; i++) turns[f * N * 2 + c * N + i] = b8[(f * N + i) * 8 + 6 + c] - (f ? b8[((f - 1) * N + i) * 8 + 6 + c] : 0); }
    list[name] = { nv: N, scale: m.scale, clips: m.clips, fine: FINE, wide, base: push(m.base), first: push(first), steps: push(steps), poses: push(turns), lods: m.lods.map(l => ({ at: push(wide ? l : Uint16Array.from(l)), n: l.length })) };
  }
  let head = Buffer.from(JSON.stringify(list)); head = Buffer.concat([head, Buffer.alloc((4 - (head.length % 4)) % 4, 32)]);
  const size = Buffer.alloc(4); size.writeUInt32LE(head.length);
  return Buffer.concat([size, head, ...parts]);
}
