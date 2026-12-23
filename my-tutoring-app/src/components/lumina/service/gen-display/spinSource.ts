/**
 * The spin engine: draws a 3D model as live SVG from any side, so a child can turn it with a finger. It is part of the
 * display kit (`sdkSource.ts` appends it) and is plain JavaScript in a string, because a canvas runs it in a frame of its own.
 *
 * A model file is made by `scripts/drawing-spin.mjs` from the same 3D models the picture library is drawn from. It holds small
 * skins (triangles), how much sky and lamp each corner sees, and the order to paint the skins in from any side. For each frame
 * the engine lights every corner, then traces each step of light across a skin as one outline. The output is plain
 * <path> elements with one fill each: no filter, picture, canvas or WebGL.
 *
 * `Spin3D.read(json)` unpacks a file. `Spin3D.frame(model, view)` gives the paths for one view, and needs no page.
 */
export const SPIN_SOURCE = `
const Spin3D = (function () {
  const KEY = [-0.421, 0.741, 0.522], RIM = [0.775, 0.339, -0.533];
  const KEYC = [1.72, 1.6, 1.42], SKYC = [0.46, 0.53, 0.66], GROUNDC = [0.2, 0.2, 0.22], RIMC = [0.07, 0.36, 0.55], DUST = [0.2, 0.145, 0.075];
  const lin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // Light to screen colour (the film curve of the picture library), looked up for speed.
  const TONE = new Float32Array(2049);
  for (let i = 0; i <= 2048; i++) { const c = (i / 512) * 0.82, f = Math.min(1, (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14)); TONE[i] = 255 * (f <= 0.0031308 ? f * 12.92 : 1.055 * Math.pow(f, 1 / 2.4) - 0.055); }
  const tone = (c) => TONE[c <= 0 ? 0 : c >= 4 ? 2048 : (c * 512) | 0];
  const bytes = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };

  function read(d) {
    const m = { size: d.size, floor: d.floor, mats: d.mats.map((q) => Object.assign({}, q, { rgb: [1, 3, 5].map((i) => lin(parseInt(q.color.slice(i, i + 2), 16) / 255)) })), order: d.order, shade: d.shade.map((h) => bytes(h, Int16Array)), yaws: d.yaws, front: d.front === undefined ? 90 : d.front };
    const P = bytes(d.pos, Int16Array), n = P.length / 3, k = d.unit;
    m.n = n; m.pos = new Float32Array(P.length); for (let i = 0; i < P.length; i++) m.pos[i] = P[i] * k;
    m.nrm = Float32Array.from(bytes(d.nrm, Int8Array), (v) => v / 127); m.open = Float32Array.from(bytes(d.open, Uint8Array), (v) => v / 255); m.gain = Float32Array.from(bytes(d.gain, Uint8Array), (v) => v / 100); m.lit = bytes(d.lit, Uint8Array);
    m.unit = k;
    const T = bytes(d.tri, Uint16Array);
    m.surfs = d.surfs.map((s) => {
      const [mat, v0, nv, t0, nt, sheet] = s, tri = T.subarray(t0 * 3, (t0 + nt) * 3), ids = new Map(), te = new Int32Array(nt * 3), ends = [], used = [];
      for (let t = 0; t < nt * 3; t++) { const a = tri[t], b = tri[t - (t % 3) + ((t + 1) % 3)], key = a < b ? a * 65536 + b : b * 65536 + a; let e = ids.get(key); if (e === undefined) { e = used.length; ids.set(key, e); used.push(0); ends.push(a, b); } used[e]++; te[t] = e; }
      const rim = []; for (let e = 0; e < used.length; e++) if (used[e] === 1) rim.push(e);
      const out = { mat, v0, nv, nt, tri, te, ends: Int32Array.from(ends), rim: Int32Array.from(rim), ne: used.length, over: (s[6] || []).map((o) => ({ mat: o[0], mask: Float32Array.from(bytes(o[1], Uint8Array), (v) => v / 255 - 0.5) })), sheet };
      // Which way the skin faces as a whole, so one that is turned away is left out before it is lit.
      const c = [0, 0, 0, 0, 0, 0]; for (let i = v0 * 3; i < (v0 + nv) * 3; i++) { c[i % 3] += m.nrm[i]; c[3 + (i % 3)] += m.pos[i] / nv; } const l = Math.hypot(c[0], c[1], c[2]) || 1; let least = 1; for (let i = v0 * 3; i < (v0 + nv) * 3; i += 3) least = Math.min(least, (m.nrm[i] * c[0] + m.nrm[i + 1] * c[1] + m.nrm[i + 2] * c[2]) / l);
      let wide = 0; for (let i = v0 * 3; i < (v0 + nv) * 3; i += 3) wide = Math.max(wide, Math.hypot(m.pos[i] - c[3], m.pos[i + 1] - c[4], m.pos[i + 2] - c[5]));
      out.face = [c[0] / l, c[1] / l, c[2] / l, c[3], c[4], c[5]]; out.away = least > 0 ? -Math.sqrt(1 - Math.min(1, least) ** 2) - wide / (m.size * 3.4) - 0.01 : -2;
      out.next = new Int32Array(nv + used.length).fill(-1);
      return out;
    });
    const N = n * 3; m.W = new Float32Array(N); m.L = new Float32Array(N); m.X = new Float32Array(n); m.Y = new Float32Array(n); m.F = new Float32Array(n); m.lum = new Float32Array(n); m.rgb = new Float32Array(N); m.f = new Float32Array(n);
    let far = 0, lo = 1e9, hi = -1e9; for (let i = 0; i < n; i++) { const q = m.pos[i * 3] * KEY[0] + m.pos[i * 3 + 1] * KEY[1] + m.pos[i * 3 + 2] * KEY[2]; lo = Math.min(lo, q); hi = Math.max(hi, q); }
    m.mid = (lo + hi) / 2; m.fall = 0.5 / (hi - lo || 1);
    return m;
  }

  // Colours the corners of one skin for one material, into rgb and lum.
  function light(m, s, mat, eye, slot, mix) {
    const metal = mat.metal || 0, gloss = mat.gloss === undefined ? 0.4 : mat.gloss, glow = mat.glow || 0, rough = 1 - gloss, power = 4 + 900 * Math.pow(gloss, 4), hard = 0.04 + gloss * gloss * 3.4, B = mat.rgb;
    const W = m.W, L = m.L, rgb = m.rgb, half = m.yaws, y2 = (slot + 1) % half;
    let lo = 1e9, hi = -1e9;
    for (let i = s.v0; i < s.v0 + s.nv; i++) {
      const o = i * 3, px = W[o], py = W[o + 1], pz = W[o + 2], nx = L[o], ny = L[o + 1], nz = L[o + 2];
      let vx = eye[0] - px, vy = eye[1] - py, vz = eye[2] - pz; const vl = 1 / Math.sqrt(vx * vx + vy * vy + vz * vz); vx *= vl; vy *= vl; vz *= vl;
      const raw = nx * vx + ny * vy + nz * vz; m.F[i] = raw; if (raw < -0.4) { m.lum[i] = -1; continue; }
      const nv = raw < 0.02 ? 0.02 : raw, k = Math.max(0, nx * KEY[0] + ny * KEY[1] + nz * KEY[2]);
      const at = i * half, a = m.lit[(at + slot) >> 1], b = m.lit[(at + y2) >> 1], la = (at + slot) & 1 ? a >> 4 : a & 15, lb = (at + y2) & 1 ? b >> 4 : b & 15, lit = (la * (1 - mix) + lb * mix) / 15;
      const open = m.open[i], lamp = lit * Math.max(0.55, Math.min(1.35, 1 + (px * KEY[0] + py * KEY[1] + pz * KEY[2] - m.mid) * m.fall)), up = ny * 0.5 + 0.5;
      const rx = 2 * raw * nx - vx, ry = 2 * raw * ny - vy, rz = 2 * raw * nz - vz;
      let hx = KEY[0] + vx, hy = KEY[1] + vy, hz = KEY[2] + vz; const hl = 1 / Math.sqrt(hx * hx + hy * hy + hz * hz), nh = Math.max(0, (nx * hx + ny * hy + nz * hz) * hl);
      const shine = nh > 0.5 ? Math.pow(nh, power) * hard * k * lamp : 0, e = 1 - nv, edge = e * e * e * e * e, rim = Math.max(0, nx * RIM[0] + ny * RIM[1] + nz * RIM[2]);
      const base = ry < 0 ? step(-0.6, 0, ry) * 0.35 : 0.62 - 0.3 * step(0, 0.9, ry), sun = step(0.3, 0.46, ry) * (1 - step(0.72, 0.9, ry)) * step(-0.9, 0.2, -rx + 0.5 * rz) * 1.9;
      const soil = mat.dust ? Math.max(0, mat.dust * (1 - step(0, 1.7, (m.pos[o + 1] - m.floor) + 0.25 * Math.sin(m.pos[o] * 5 + m.pos[o + 2] * 3))) * (0.45 + 0.4 * ny)) : 0, g = m.gain[i];
      for (let c = 0; c < 3; c++) {
        const col = B[c] + (DUST[c] - B[c]) * soil, f0 = 0.04 * (1 - metal) + col * metal, f = f0 + (1 - f0) * edge * gloss, room = base * (c === 0 ? 0.8 : c === 1 ? 0.92 : 1.12) + sun * (c === 2 ? 1.02 : 1);
        const flat = col * (1 - metal) * (KEYC[c] * k * lamp + (SKYC[c] * up + GROUNDC[c] * (1 - up)) * open), env = room * (1 - rough * 0.6) + SKYC[c] * rough * 0.35 * up;
        rgb[o + c] = tone(g * (flat + env * f * (0.35 + 0.65 * gloss + metal * 0.4) * open + shine * (metal ? col * 1.4 : 0.55) + rim * open * RIMC[c] * (0.1 + 0.5 * gloss) * (metal ? 0.6 : 0.35 + col) + col * glow));
      }
      const l = 0.3 * rgb[o] + 0.59 * rgb[o + 1] + 0.11 * rgb[o + 2]; m.lum[i] = l;
      if (raw > 0) { if (l < lo) lo = l; if (l > hi) hi = l; }
    }
    return [lo, hi];
  }

  // The outline of the places where f > 0 on one skin, as path data.
  function trace(m, s, near) {
    const f = m.f, v0 = s.v0, nv = s.nv, next = s.next, tri = s.tri, te = s.te, E = s.ends, X = m.X, Y = m.Y, starts = [];
    const link = (a, b) => { if (next[a] === -1) { next[a] = b; starts.push(a); } };
    for (let t = 0; t < s.nt * 3; t += 3) {
      const a = f[v0 + tri[t]] > 0, b = f[v0 + tri[t + 1]] > 0, c = f[v0 + tri[t + 2]] > 0;
      if (a === b && b === c) continue;
      // Inside is on the left of a corner-to-corner walk, so the cut runs from the side the walk leaves by to the side it comes back by.
      const p = nv + te[t], q = nv + te[t + 1], r = nv + te[t + 2];
      const out = a && !b ? p : b && !c ? q : r, back = !a && b ? p : !b && c ? q : r;
      link(out, back);
    }
    for (let i = 0; i < s.rim.length; i++) {
      const e = s.rim[i], a = E[e * 2], b = E[e * 2 + 1], fa = f[v0 + a] > 0, fb = f[v0 + b] > 0;
      if (fa && fb) link(a, b); else if (fa) link(a, nv + e); else if (fb) link(nv + e, b);
    }
    let d = '';
    for (let i = 0; i < starts.length; i++) {
      let k = starts[i]; if (next[k] < 0) continue;
      let n = 0, lx = 0, ly = 0, part = '';
      while (next[k] >= 0) {
        let x, y;
        if (k < nv) { x = X[v0 + k]; y = Y[v0 + k]; } else { const e = k - nv, a = v0 + E[e * 2], b = v0 + E[e * 2 + 1], t = f[a] / (f[a] - f[b]); x = X[a] + (X[b] - X[a]) * t; y = Y[a] + (Y[b] - Y[a]) * t; }
        x = Math.round(x); y = Math.round(y);
        if (!n) { part = 'M' + x + ' ' + y; n = 1; lx = x; ly = y; } else if (Math.abs(x - lx) + Math.abs(y - ly) > near) { part += (n === 1 ? 'L' : ' ') + x + ' ' + y; n++; lx = x; ly = y; }
        const q = next[k]; next[k] = -2; k = q;
      }
      if (n > 2) d += part + 'Z';
    }
    for (let i = 0; i < starts.length; i++) next[starts[i]] = -1;
    return d;
  }

  const hex = (r, g, b) => '#' + ((1 << 24) + (Math.round(r) << 16) + (Math.round(g) << 8) + Math.round(b)).toString(16).slice(1);
  function hull(p) { // p: [x, y] pairs
    p.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const h = [], turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    for (let pass = 0; pass < 2; pass++) { const at = h.length; for (const q of p) { while (h.length - at > 1 && turn(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); p.reverse(); }
    return h;
  }

  /**
   * One view. yaw turns the thing; pitch lifts the eye (degrees). tones: how far apart two steps of light are, of 255.
   * Gives [fill, opacity, path data, width of its edge] in paint order, in a square of 10000 by 10000.
   */
  function frame(m, view) {
    const D = Math.PI / 180, yaw = (view.yaw || 0) * D, pitch = (view.pitch === undefined ? 16 : view.pitch) * D, tones = view.tones || 6, c = Math.cos(yaw), s = Math.sin(yaw), size = m.size, far = size * 4.6;
    const cp = Math.cos(pitch), sp = Math.sin(pitch), eye = [0, sp * far, cp * far], zoom = (view.zoom || 1) * 4550 * 4.6 * 0.985, X = m.X, Y = m.Y, W = m.W, L = m.L, P = m.pos, N = m.nrm;
    for (let i = 0; i < m.n; i++) {
      const o = i * 3, x = P[o] * c + P[o + 2] * s, y = P[o + 1], z = P[o + 2] * c - P[o] * s;
      W[o] = x; W[o + 1] = y; W[o + 2] = z; L[o] = N[o] * c + N[o + 2] * s; L[o + 1] = N[o + 1]; L[o + 2] = N[o + 2] * c - N[o] * s;
      const q = zoom / (far - y * sp - z * cp); X[i] = 5000 + x * q; Y[i] = 5000 - (y * cp - z * sp) * q;
    }
    const out = [];
    // The shadow on the floor: three lamps a little apart make its soft edge.
    if (view.floor !== false && pitch > 0.02) {
      const fade = Math.min(1, pitch / 0.12), key = Math.round(yaw * 2000);
      if (m.shadeAt !== key) {
        m.shadeAt = key; m.shadow = [-0.05, 0, 0.05].map((w) => m.shade.map((h) => { const pts = []; for (let i = 0; i < h.length; i += 3) { const x = h[i] * m.unit, y = h[i + 1] * m.unit, z = h[i + 2] * m.unit, t = Math.max(0, y - m.floor); pts.push([x * c + z * s - t * (KEY[0] / KEY[1] + w), z * c - x * s - t * (KEY[2] / KEY[1] + w)]); } return hull(pts); }));
      }
      for (const set of m.shadow) { let d = ''; for (const h of set) { for (let i = 0; i < h.length; i++) { const q = zoom / (far - m.floor * sp - h[i][1] * cp); d += (i ? ' ' : 'M') + Math.round(5000 + h[i][0] * q) + ' ' + Math.round(5000 - (m.floor * cp - h[i][1] * sp) * q); } d += 'Z'; } out.push(['#020617', 0.2 * fade, d, 0]); }
    }
    const turnAt = (((yaw / (2 * Math.PI)) % 1) + 1) % 1 * m.yaws, slot = Math.floor(turnAt) % m.yaws, mix = turnAt - Math.floor(turnAt);
    const ex = eye[0] * c - eye[2] * s, ez = eye[0] * s + eye[2] * c; // the eye, from where the thing stands
    const tiny = tones > 16 ? Math.min(240, 90 + (tones - 16) * 11) : 8, near = tones > 8 ? 26 : 14; // a slow device leaves out specks while the thing moves
    const paint = (s, matId, mask) => {
      const q = s.face, dx = ex - q[3], dy = eye[1] - q[4], dz = ez - q[5]; if (q[0] * dx + q[1] * dy + q[2] * dz < s.away * Math.sqrt(dx * dx + dy * dy + dz * dz)) return;
      const mat = m.mats[matId], r = light(m, s, mat, eye, slot, mix), F = m.F, f = m.f, v0 = s.v0, v1 = s.v0 + s.nv;
      if (r[0] > r[1]) return;
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = v0; i < v1; i++) { if (X[i] < x0) x0 = X[i]; if (X[i] > x1) x1 = X[i]; if (Y[i] < y0) y0 = Y[i]; if (Y[i] > y1) y1 = Y[i]; }
      if (Math.min(x1 - x0, y1 - y0) < 8 || Math.max(x1 - x0, y1 - y0) < tiny) return;
      const small = Math.max(x1 - x0, y1 - y0), gap = small < 300 ? 400 : small < 700 ? tones * 2.5 : small < 1200 ? tones * 1.5 : tones, first = Math.floor(r[0] / gap), count = Math.min(80, Math.floor(r[1] / gap) - first + 1), sums = new Float32Array((count + 1) * 4);
      for (let i = v0; i < v1; i++) if (F[i] > 0 && (!mask || mask[i - v0] > 0)) { const b = Math.max(0, Math.min(count - 1, Math.floor(m.lum[i] / gap) - first)) * 4, o = i * 3; sums[b] += m.rgb[o]; sums[b + 1] += m.rgb[o + 1]; sums[b + 2] += m.rgb[o + 2]; sums[b + 3]++; }
      // The middle tone fills the whole outline; lighter steps go on it, then darker ones. Were they all piled up from the
      // darkest, a dark line would show wherever two skins meet.
      let total = 0, base = 0; for (let b = 0; b < count; b++) total += sums[b * 4 + 3];
      for (let b = 0, n = 0; b < count; b++) { n += sums[b * 4 + 3]; if (n * 2 >= total) { base = b; break; } }
      if (!total) return;
      const put = (b, dir) => {
        const q = sums[b * 4 + 3]; if (!q) return;
        const l = (first + b + (dir < 0 ? 1 : 0)) * gap;
        for (let i = v0; i < v1; i++) { let v = F[i] * 400; if (dir) { const w = (m.lum[i] - l) * dir; if (w < v) v = w; } if (mask) { const w = mask[i - v0] * 200; if (w < v) v = w; } f[i] = v; }
        const d = trace(m, s, near), r = small < 300 ? 10 : 1, k = (j) => Math.min(255, Math.round(sums[b * 4 + j] / q / r) * r);
        if (d) out.push([hex(k(0), k(1), k(2)), mat.clear ? 0.62 : 1, d, 14]);
      };
      put(base, 0);
      if (!mat.clear) { for (let b = base + 1; b < count; b++) put(b, 1); for (let b = base - 1; b >= 0; b--) put(b, -1); }
    };
    const walk = (list) => {
      for (const it of list) {
        if (typeof it === 'number') { const s = m.surfs[it]; paint(s, s.mat); for (const o of s.over) paint(s, o.mat, o.mask); }
        else { const up = ex * it[0] + eye[1] * it[1] + ez * it[2] > it[3]; walk(up ? it[4] : it[5]); walk(up ? it[5] : it[4]); } // the far side first
      }
    };
    walk(m.order);
    // Neighbours in paint order with one colour are one path.
    const joined = []; for (const p of out) { const q = joined[joined.length - 1]; if (q && q[0] === p[0] && q[1] === p[1] && q[3] === p[3] && p[1] === 1) q[2] += p[2]; else joined.push(p); }
    return joined;
  }

  /**
   * Shows a model in an <svg> and lets a finger, mouse or the arrow keys turn it. It coasts to a stop after a flick, draws
   * coarser light while it moves on a slow device, and draws the fine picture once it rests.
   * o: yaw, pitch, idle (turn slowly until first touched), low and high (how far the eye may go down and up), onTurn({ yaw, pitch, held }).
   */
  function mount(svg, model, o) {
    o = o || {};
    const NS = 'http://www.w3.org/2000/svg', pool = [], calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches, low = o.low === undefined ? -28 : o.low, high = o.high === undefined ? 78 : o.high;
    let yaw = o.yaw || 0, pitch = o.pitch === undefined ? 16 : o.pitch, vy = 0, vp = 0, held = null, idle = o.idle && !calm, raf = 0, last = 0, tones = 11, rest = 0, shown = 0, goal = null, gone = false, cost = 12;
    svg.setAttribute('viewBox', '0 0 10000 10000'); svg.style.touchAction = 'none'; svg.style.cursor = 'grab'; svg.style.userSelect = 'none';
    const g = document.createElementNS(NS, 'g'); g.setAttribute('stroke-linejoin', 'round'); svg.appendChild(g);
    const draw = (t) => {
      const list = frame(model, { yaw, pitch, tones: t, zoom: o.zoom });
      for (let i = 0; i < list.length; i++) {
        let e = pool[i]; const p = list[i];
        if (!e) { e = pool[i] = { el: document.createElementNS(NS, 'path') }; g.appendChild(e.el); }
        if (e.f !== p[0]) { e.el.setAttribute('fill', p[0]); e.el.setAttribute('stroke', p[1] < 1 ? 'none' : p[0]); e.f = p[0]; e.s = p[1] < 1; } else if (e.s !== p[1] < 1) { e.s = p[1] < 1; e.el.setAttribute('stroke', e.s ? 'none' : p[0]); }
        if (e.o !== p[1]) { e.el.setAttribute('opacity', p[1]); e.o = p[1]; }
        if (e.w !== p[3]) { e.el.setAttribute('stroke-width', p[3]); e.w = p[3]; }
        if (e.d !== p[2]) { e.el.setAttribute('d', p[2]); e.d = p[2]; }
      }
      for (let i = list.length; i < shown; i++) if (pool[i].d) { pool[i].el.setAttribute('d', ''); pool[i].d = ''; }
      shown = list.length;
    };
    const tick = (now) => {
      raf = 0; if (gone) return;
      const gap = last ? now - last : 16, dt = Math.min(50, gap) / 1000; last = now;
      if (rest === 0 && gap < 400) { cost = cost * 0.85 + gap * 0.15; if (cost > 24 && tones < 40) tones += 1; else if (cost < 18 && tones > 8) tones -= 0.25; }
      if (goal) { const a = 1 - Math.exp(-dt * 7), dy = goal.yaw - yaw, dp = goal.pitch - pitch; yaw += dy * a; pitch += dp * a; if (Math.abs(dy) + Math.abs(dp) < 0.3) { yaw = goal.yaw; pitch = goal.pitch; goal = null; } }
      else if (!held && idle) yaw += dt * 24;
      else if (!held) { yaw += vy * dt; pitch += vp * dt; const k = Math.exp(-dt * 2.6); vy *= k; vp *= k; if (Math.abs(vy) < 3) vy = 0; if (Math.abs(vp) < 3) vp = 0; }
      if (pitch < low) { pitch = low; vp = 0; } if (pitch > high) { pitch = high; vp = 0; }
      const moving = held ? held.moved : idle || goal || vy || vp;
      if (moving) { rest = 0; if (held) held.moved = false; draw(tones); if (o.onTurn) o.onTurn({ yaw, pitch, held: !!held }); go(); }
      else if (rest < 6) { rest++; if (rest === 6) { draw(4); last = 0; } else go(); }
    };
    const go = () => { if (!raf && !gone) raf = requestAnimationFrame(tick); };
    const wake = () => { rest = 0; go(); };
    const on = {
      pointerdown(e) { if (held) return; svg.style.outline = 'none'; idle = false; goal = null; vy = vp = 0; held = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, moved: false }; try { svg.setPointerCapture(e.pointerId); } catch (x) {} svg.style.cursor = 'grabbing'; wake(); },
      pointermove(e) { if (!held || e.pointerId !== held.id) return; const k = 230 / (svg.clientWidth || 500), dx = (e.clientX - held.x) * k, dy = (e.clientY - held.y) * k, dt = Math.max(4, e.timeStamp - held.t) / 1000; yaw += dx; pitch += dy * 0.7; vy = vy * 0.6 + (dx / dt) * 0.4; vp = vp * 0.6 + ((dy * 0.7) / dt) * 0.4; held.x = e.clientX; held.y = e.clientY; held.t = e.timeStamp; held.moved = true; wake(); },
      pointerup(e) { if (!held || e.pointerId !== held.id) return; if (e.timeStamp - held.t > 90 || calm) vy = vp = 0; vy = Math.max(-700, Math.min(700, vy)); vp = Math.max(-300, Math.min(300, vp)); held = null; svg.style.cursor = 'grab'; wake(); },
      keydown(e) { const d = { ArrowLeft: [-30, 0], ArrowRight: [30, 0], ArrowUp: [0, 15], ArrowDown: [0, -15] }[e.key]; if (!d) return; e.preventDefault(); svg.style.outline = ''; idle = false; vy = vp = 0; const from = goal || { yaw, pitch }; goal = { yaw: from.yaw + d[0], pitch: Math.max(low, Math.min(high, from.pitch + d[1])) }; wake(); },
    };
    on.pointercancel = on.pointerup;
    for (const k in on) svg.addEventListener(k, on[k]);
    draw(4); go();
    return {
      /** Turns it to a side by itself: { yaw, pitch }. */
      turnTo(v) { idle = false; vy = vp = 0; goal = { yaw: v.yaw === undefined ? yaw : v.yaw, pitch: v.pitch === undefined ? pitch : v.pitch }; if (calm) { yaw = goal.yaw; pitch = goal.pitch; goal = null; draw(4); } else wake(); },
      get view() { return { yaw, pitch, tones, cost }; },
      stop() { gone = true; if (raf) cancelAnimationFrame(raf); for (const k in on) svg.removeEventListener(k, on[k]); g.remove(); },
    };
  }
  return { read, frame, mount };
})();
`;
