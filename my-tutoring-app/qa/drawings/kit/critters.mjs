/** Parts that small sitting and standing animals share: a head built in its own frame, ears, paws, tufts of wool. */
import { TAU, clamp } from './legs.mjs';

/** Lays tubes in a frame `H`: `T(name, [[forward, up, side, r, w], ...], options)`. */
export const inFrame = (b, H, k = 0.035) => (name, st, q) => b.tube(name, st.map(([f, u, z, r, w = r]) => [...H(f, u, z), r, w]), { k, ...q });

/** An upright cupped ear. `lean` sets it back, `out` sideways; `point` 0 is round and 1 is sharp. `s` is the side, 1 or -1. */
export function ear(b, H, s, { f = 0, u = 0.1, z = 0.1, tall = 0.15, wide = 0.08, lean = 0.02, out = 0.04, point = 0, turn = 0.6, name = 'ear' }) {
  b.loft(name, Array.from({ length: 13 }, (_, i) => {
    const q = i / 12, w = wide * (point ? (1 - q) ** 0.6 * (1 + 0.5 * q) : Math.sqrt(1 - clamp((q - 0.35) / 0.66) ** 2) * (0.75 + 0.25 * clamp(q * 3))) + 0.002;
    return Array.from({ length: 18 }, (_, j) => { const a = (j / 18) * TAU, x = Math.sin(a), c = Math.cos(a), deep = w * 0.42 * (c > 0 ? -0.35 * c : c); return H(f - lean * q + deep * (1 - turn * 0.4) - x * w * (1 - turn), u + tall * q, s * (z + out * q + deep * turn * 0.7 + x * w * Math.min(1, 0.3 + turn))); });
  }));
}
/** A hanging ear, from the top of the head down past the cheek. */
export function lopEar(b, H, s, { f = 0, u = 0.12, z = 0.14, long = 0.3, wide = 0.1, back = 0.04, off = 0.07 }) {
  b.loft('ear', Array.from({ length: 14 }, (_, i) => {
    const q = i / 13, w = wide * Math.sin(Math.PI * (0.18 + 0.77 * q)) ** 0.6 + 0.003;
    return Array.from({ length: 18 }, (_, j) => { const a = (j / 18) * TAU, across = w * Math.sin(a); return H(f - back * q + across, u - long * q + across * 0.25 * (1 - q), s * (z + off * Math.sin(Math.min(1, q * 1.7) * Math.PI / 2) + 0.018 * Math.cos(a) - (0.4 * across * across) / w * (1 - q))); });
  }));
}
/** Two closed-eye-free round eyes set into the head at (f, u, z). */
export const eyes = (b, H, [f, u, z], r, n = [-0.4, 0.1, 0.9], sink = 0.35) => { for (const s of [1, -1]) b.eye('eye', b.outside(H(f, u, s * z), [n[0], n[1], s * n[2]], -r * sink), r); };
/** A ball of curly wool. */
export function pom(b, name, [x, y, z], r, n = 16) {
  b.tube(name, [[x, y, z, r * 0.8, r * 0.8]], { k: 0.02 });
  for (let i = 0; i < n; i++) { const v = 1 - (2 * (i + 0.5)) / n, a = i * 2.4, q = Math.sqrt(1 - v * v); b.tube(name, [[x + r * 0.68 * q * Math.cos(a), y + r * 0.68 * v, z + r * 0.68 * q * Math.sin(a), r * 0.36, r * 0.36]], { k: 0.012 }); }
}
/** A flat foot with toes, pointing left from its heel at [x, y, z]. */
export function sole(b, [x, y, z], long, { r = 0.04, toes = 4, name = 'foot', splay = 0.04, claw = 0 } = {}) {
  b.tube(name, [[x, y, z, r, r * 1.1], [x - long * 0.7, y - r * 0.2, z + splay * 0.4, r * 0.85, r * 1.25]], { k: 0.03 });
  for (let i = 0; i < toes; i++) { const o = i - (toes - 1) / 2, Z = z + splay * 0.5 + o * r * 0.62; b.tube(name, [[x - long * 0.7, y - r * 0.25, Z, r * 0.5, r * 0.42], [x - long * (1 - 0.05 * Math.abs(o)), y - r * 0.45, Z + o * r * 0.1, r * 0.42, r * 0.36]], { k: 0.008 }); if (claw) b.lock('claw', [[x - long, y - r * 0.35, Z], [x - long - claw * 0.6, y - r * 0.4, Z], [x - long - claw, y - r * 0.85, Z]], r * 0.22, { n: 6, flat: 0.8, root: 1, tip: 0.15 }); }
}
/** Whiskers from the sides of a muzzle at (f, u). */
export function whiskers(b, H, f, u, z, long, n = 4) {
  for (const s of [1, -1]) for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.28, r = b.outside(H(f, u - 0.01 * i, s * z), [-0.1, 0, s], -0.002); b.lock('whisker', [r, [r[0] + 0.01, r[1] + a * long * 0.4, r[2] + s * long * 0.5], [r[0] + 0.05, r[1] + a * long * 0.9, r[2] + s * long]], 0.0024, { n: 7, flat: 1, tip: 0.35, root: 1 }); }
}
/**
 * The same body with every piece put through `move(p, name)`, so a still animal can be made to move without posing it anew. Give a
 * `move` that leaves every point where it is at the moment the still shows. `outside` has no name to give, so go by place there.
 */
export function moved(b, move) {
  const all = (l, name) => l.map(p => [...move(p.slice(0, 3), name), ...p.slice(3)]);
  return Object.assign(Object.create(b), {
    tube: (name, st, o) => b.tube(name, all(st, name), o), lock: (name, pts, ...o) => b.lock(name, all(pts, name), ...o),
    loft: (name, rings, o) => b.loft(name, rings.map(r => all(r, name)), o), sheet: (name, rows, o) => b.sheet(name, rows.map(r => all(r, name)), o),
    eye: (name, p, ...o) => b.eye(name, move(p, name), ...o), feather: (name, root, ...o) => b.feather(name, move(root, name), ...o),
    // The point on the moved skin, told as the place it is moved from.
    outside: (p, ...o) => { const r = b.outside(move(p), ...o); let q = r; for (let i = 0; i < 6; i++) { const f = move(q); q = q.map((v, k) => v + r[k] - f[k]); } return q; },
  });
}
/** Turns p about c in the plane of the page, by so many degrees. For an animal that faces left, plus lowers its nose. */
export const about = ([x, y, z], [cx, cy], deg) => { const a = (deg * Math.PI) / 180, C = Math.cos(a), S = Math.sin(a); return [cx + (x - cx) * C - (y - cy) * S, cy + (x - cx) * S + (y - cy) * C, z]; };
/**
 * A finished body in another shape, for a young animal made from its own grown-up: `to(p, name)` gives where a spot goes and how
 * many times wider the flesh is there ([x, y, z, wider]). The coat's marks are still worked out from `body.was(p)` where that is set.
 */
export function reshaped(body, to) {
  for (const t of body.tubes) { delete t.flat; t.pts = t.pts.map((p) => { const [x, y, z, k] = to(p.slice(0, 3), t.name); return [x, y, z, p[3] * k, p[4] * k]; }); }
  for (const m of body.meshes) for (let i = 0; i < m.pos.length; i += 3) { const q = to(m.pos.slice(i, i + 3), m.name); for (let c = 0; c < 3; c++) m.pos[i + c] = q[c]; }
  for (const e of body.eyes ?? []) { const q = to(e.at, 'eye'); e.at = q.slice(0, 3); e.r *= q[3]; }
  return body;
}
