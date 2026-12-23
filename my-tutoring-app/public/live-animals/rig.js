/**
 * The bones of a living animal. A pose is a set of tubes laid along bones, as in qa/drawings/kit/flesh.mjs: each station is
 * [x, y, z, r, w], its half-height and half-width. The skin is made once, in one pose, by scripts/live-animal-bake.mjs; after
 * that every station carries the skin round it, so whatever pose the animal's `pose` function works out, the skin follows.
 * Metres; the animal faces left (-x), y is up, z comes toward the child.
 */
export const mix = (a, b, t) => a + (b - a) * t, clamp = (t, a = 0, b = 1) => Math.max(a, Math.min(b, t)), ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len3 = (a) => Math.hypot(a[0], a[1], a[2]), unit3 = (a) => { const l = len3(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const RAD = Math.PI / 180;

/** Three axes: forward, up and side. */
export const axes = (yaw = 0, pitch = 0, roll = 0) => {
  // yaw turns the nose toward the child (+z), pitch lifts it, roll tips the near ear down.
  const cy = Math.cos(yaw * RAD), sy = Math.sin(yaw * RAD), cp = Math.cos(pitch * RAD), sp = Math.sin(pitch * RAD), cr = Math.cos(roll * RAD), sr = Math.sin(roll * RAD);
  const f = [-cy * cp, sp, sy * cp], s0 = [sy, 0, cy], u0 = [cy * sp, cp, -sy * sp];
  return { f, u: [0, 1, 2].map(i => u0[i] * cr + s0[i] * sr), s: [0, 1, 2].map(i => s0[i] * cr - u0[i] * sr) };
};
/** A place to build a part in. Give it (forward, up, side) and it says where that is. */
export const place = (o, A) => { const at = (f, u, s = 0) => [o[0] + A.f[0] * f + A.u[0] * u + A.s[0] * s, o[1] + A.f[1] * f + A.u[1] * u + A.s[1] * s, o[2] + A.f[2] * f + A.u[2] * u + A.s[2] * s]; at.o = o; at.A = A; return at; };
/** `a` turned about the unit axis `k`. */
export const turn3 = (a, k, deg) => { const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD), x = cross3(k, a), d = dot3(k, a) * (1 - c); return [0, 1, 2].map(i => a[i] * c + x[i] * s + k[i] * d); };
/** Axes turned about one of their own axes. */
export const spin = (A, by, deg) => { const k = A[by]; return { f: turn3(A.f, k, deg), u: turn3(A.u, k, deg), s: turn3(A.s, k, deg) }; };

/** The middle joint of two bones of lengths a and b that run from p to q. `bend` is the way it points. Also says where the far end really gets to. */
export function reach3(p, q, a, b, bend) {
  let d = sub3(q, p), l = len3(d) || 1e-6; const n = [d[0] / l, d[1] / l, d[2] / l], m = Math.min(l, (a + b) * 0.9985), x = (a * a - b * b + m * m) / (2 * m), h = Math.sqrt(Math.max(0, a * a - x * x));
  const k = dot3(bend, n), side = unit3(add3(bend, n, -k));
  return { mid: add3(add3(p, n, x), side, h), end: add3(p, n, m) };
}

export class Rig {
  tubes = []; parts = []; n = 0;
  /**
   * `axis` is the side the half-width `w` lies along. A tube of one station has no direction, so give it `fwd`. `k` is how far it
   * melts into its neighbours; `cut` takes flesh away instead. `skip` leaves it out of the skin: a bone that only carries.
   */
  tube(name, stations, { k = 0.04, axis = [0, 0, 1], fwd = null, cut = false, steps = 6, skip = false } = {}) {
    this.tubes.push({ name, k, axis, fwd, cut, steps, skip, at: this.n, st: stations });
    if (!cut) this.n += stations.length;
    return this;
  }
  /** A hard thing that rides on one bone: an eye, a lid, a tusk. `make` builds it once, in the bone's own axes. */
  part(name, at, size = 1) { this.parts.push({ name, at, size, bone: this.n++ }); return this; }

  /** Writes a 3x4 matrix for every bone, columns x, y, z, origin. */
  bones(out = new Float32Array(this.n * 12)) {
    const put = (i, X, Y, Z, o) => { const k = i * 12; out[k] = X[0]; out[k + 1] = X[1]; out[k + 2] = X[2]; out[k + 3] = Y[0]; out[k + 4] = Y[1]; out[k + 5] = Y[2]; out[k + 6] = Z[0]; out[k + 7] = Z[1]; out[k + 8] = Z[2]; out[k + 9] = o[0]; out[k + 10] = o[1]; out[k + 11] = o[2]; };
    for (const t of this.tubes) {
      if (t.cut) continue;
      const S = t.st, m = S.length;
      for (let i = 0; i < m; i++) {
        const p = S[i], a = S[Math.max(0, i - 1)], b = S[Math.min(m - 1, i + 1)];
        let d = m > 1 && !t.fwd ? sub3(b, a) : t.fwd, l = m > 1 ? len3(sub3(b, a)) / (i && i < m - 1 ? 2 : 1) : p[3];
        d = unit3(d); const ax = Array.isArray(t.axis[0]) ? t.axis[i] : t.axis, y = unit3(cross3(ax, d)), z = cross3(d, y);
        put(t.at + i, d.map(v => v * l), y.map(v => v * p[3]), z.map(v => v * p[4]), p);
      }
    }
    for (const q of this.parts) { const { f, u, s } = q.at.A, e = q.size; put(q.bone, f.map(v => v * e), u.map(v => v * e), s.map(v => v * e), q.at.o); }
    return out;
  }

  /** Where a line from the child's eye meets the animal: the part's name, the spot and how far along. */
  hit(eye, dir, grow = 0.012) {
    let best = null;
    for (const t of this.tubes) {
      if (t.cut) continue;
      for (let i = 0; i < Math.max(1, t.st.length - 1); i++) {
        const a = t.st[i], b = t.st[Math.min(t.st.length - 1, i + 1)], steps = Math.max(1, Math.ceil(len3(sub3(b, a)) / (Math.min(a[3], a[4], b[3], b[4]) * 0.7)));
        for (let j = 0; j <= steps; j++) {
          const q = j / steps, c = mix3(a, b, q), r = (mix(a[3], b[3], q) + mix(a[4], b[4], q)) / 2 + grow, w = sub3(c, eye), m = dot3(w, dir), h = dot3(w, w) - m * m;
          if (h < r * r) { const at = m - Math.sqrt(r * r - h); if (!best || at < best.d) best = { d: at, name: t.name, at: add3(eye, dir, at) }; }
        }
      }
    }
    return best;
  }
}
/** Takes `out = now * rest⁻¹`, so a bone says how far it has carried the skin from where the skin was made. */
export function carry(now, back, out) {
  for (let k = 0; k < now.length; k += 12) for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) out[k + c * 3 + r] = now[k + r] * back[k + c * 3] + now[k + 3 + r] * back[k + c * 3 + 1] + now[k + 6 + r] * back[k + c * 3 + 2] + (c === 3 ? now[k + 9 + r] : 0);
  return out;
}
export function invert(m) {
  const out = new Float32Array(m.length);
  for (let k = 0; k < m.length; k += 12) {
    const X = [m[k], m[k + 1], m[k + 2]], Y = [m[k + 3], m[k + 4], m[k + 5]], Z = [m[k + 6], m[k + 7], m[k + 8]], o = [m[k + 9], m[k + 10], m[k + 11]], rows = [cross3(Y, Z), cross3(Z, X), cross3(X, Y)], d = dot3(X, rows[0]);
    for (let r = 0; r < 3; r++) { for (let c = 0; c < 3; c++) out[k + c * 3 + r] = rows[r][c] / d; out[k + 9 + r] = -dot3(rows[r], o) / d; }
  }
  return out;
}
