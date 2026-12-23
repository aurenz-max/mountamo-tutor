/**
 * Makes the skin of a living animal (public/live-animals): node scripts/live-animal-bake.mjs dog [cat ...]
 * The skin is grown over the bones once, with the mouth open and the ears held out so nothing sticks together, and each spot learns
 * which bones carry it. The file holds, for every spot: place, facing, colour, fur and the eight bones that move it.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { Body, skin } from '../qa/drawings/kit/flesh.mjs';
import { dot3, unit3 } from '../public/live-animals/rig.js';

const OUT = new URL('../public/live-animals/', import.meta.url), SMOOTH = 14, KEEP = 8;
for (const id of process.argv.slice(2)) {
  const A = await import(new URL(`${id}.js`, OUT)), g = A.pose(A.REST), b = new Body(), carriers = [], t0 = Date.now();
  for (const t of g.tubes) { if (t.skip) continue; const axis = Array.isArray(t.axis[0]) ? t.axis[t.axis.length >> 1] : t.axis; b.tube(t.name, t.st, { k: t.k, axis, cut: t.cut, steps: t.steps }); const made = b.tubes.at(-1); made.src = t; if (!t.cut) carriers.push(made); }
  const m = thin(skin(b, A.look.cell), A.look.detail), n = m.nv, P = m.pos, N = m.nrm;
  // Which bones carry each spot: near ones, fading with distance, then evened out over the skin.
  let W = Array.from({ length: n }, () => new Map());
  const info = [0, 0];
  for (let i = 0; i < n; i++) {
    const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], d = carriers.map(t => far(t, p, info).slice()), low = Math.min(...d.map(q => q[0]));
    carriers.forEach((t, j) => {
      const own = t.src, soft = 0.22 * Math.max(own.k, 0.012), w = Math.exp(-(d[j][0] - low) / soft); if (w < 0.004) return;
      const s = d[j][1] * (own.st.length - 1), a = Math.min(own.st.length - 1, Math.floor(s)), f = s - a, add = (k, v) => v > 1e-4 && W[i].set(k, (W[i].get(k) ?? 0) + v);
      add(own.at + a, w * (1 - f)); if (f) add(own.at + Math.min(own.st.length - 1, a + 1), w * f);
    });
    norm(W[i]);
  }
  const near = Array.from({ length: n }, () => new Set()); for (let i = 0; i < m.tri.length; i += 3) { const [x, y, z] = m.tri.slice(i, i + 3); near[x].add(y).add(z); near[y].add(x).add(z); near[z].add(x).add(y); }
  const hard = m.who.map(w => (/claw|nail|nose|tongue|tusk( |$)|finger/.test(m.names[w]) ? 1 : 0));
  for (let k = 0; k < (A.look.smooth ?? SMOOTH); k++) W = W.map((w, i) => { if (hard[i] || !near[i].size) return w; const o = new Map(); for (const [b, v] of w) o.set(b, v * 0.5); for (const j of near[i]) for (const [b, v] of W[j]) o.set(b, (o.get(b) ?? 0) + (v * 0.5) / near[i].size); for (const [b, v] of o) if (v < 0.002) o.delete(b); norm(o); return o; });
  const open = sky(m);
  // Paint, then soften the colours a little so no edge is a staircase of triangles.
  const paint = Array.from({ length: n }, (_, i) => { const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], q = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]], h = p.map((v, k) => v - g.head.o[k]), H = g.head.A, u = [m.uv[i * 3], m.uv[i * 3 + 1], m.uv[i * 3 + 2]]; return A.paint({ name: m.names[m.who[i]], p, n: q, u: u[0], up: u[1], side: u[2], head: [dot3(h, H.f), dot3(h, H.u), dot3(h, H.s)], hn: [dot3(q, H.f), dot3(q, H.u), dot3(q, H.s)] }); });
  const chan = (f, k, r) => { let v = paint.map(f); for (let j = 0; j < k; j++) v = v.map((a, i) => { if (!near[i].size || (r && hard[i])) return a; let s = 0; for (const q of near[i]) s += v[q]; return a * 0.55 + (s / near[i].size) * 0.45; }); return v; };
  const col = [0, 1, 2].map(c => chan(q => q.rgb[c], 1, true)), fur = chan(q => q.fur, 3, true), gloss = chan(q => q.gloss, 1), bumps = chan(q => q.bumps ?? 0, 2, true), band = chan(q => q.band ?? 0, 0);
  const flow = [0, 1, 2].map(c => chan(q => q.flow[c], 12)), lo = [0, 1, 2].map(c => Math.min(...every(P, c))), hi = [0, 1, 2].map(c => Math.max(...every(P, c)));
  const fmax = Math.max(...fur, 0.001), pos = new Uint16Array(n * 4), nor = new Int8Array(n * 4), lay = new Int8Array(n * 4), rgb = new Uint8Array(n * 4), hair = new Uint8Array(n * 4), bone = new Uint8Array(n * KEEP), wt = new Uint8Array(n * KEEP);
  if (g.n > 255) throw new Error(`${g.n} bones do not fit in a byte`);
  for (let i = 0; i < n; i++) {
    const q = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]], f = [flow[0][i], flow[1][i], flow[2][i]], d = dot3(f, q), t = unit3(f.map((v, k) => v - q[k] * d));
    for (let c = 0; c < 3; c++) { pos[i * 4 + c] = Math.round(((P[i * 3 + c] - lo[c]) / (hi[c] - lo[c])) * 65535); nor[i * 4 + c] = Math.round(q[c] * 127); lay[i * 4 + c] = Math.round(t[c] * 127); rgb[i * 4 + c] = Math.round(col[c][i] * 255); }
    rgb[i * 4 + 3] = Math.round(open[i] * 255); hair[i * 4] = Math.round((fur[i] / fmax) * 255); hair[i * 4 + 1] = Math.round(gloss[i] * 255); hair[i * 4 + 2] = Math.round((bumps[i] ?? 0) * 255); hair[i * 4 + 3] = Math.round((band[i] ?? 0) * 255);
    const top = [...W[i]].sort((a, b) => b[1] - a[1]).slice(0, KEEP), sum = top.reduce((s, a) => s + a[1], 0); let left = 255; top.forEach(([k, v], j) => { const w = Math.round((v / sum) * 255); bone[i * KEEP + j] = k; wt[i * KEEP + j] = w; left -= w; }); wt[i * KEEP] += left;
  }
  // Triangles with fur come first, so the layers of fur are drawn over nothing else.
  const furry = (t) => fur[m.tri[t]] > 0.0016 || fur[m.tri[t + 1]] > 0.0016 || fur[m.tri[t + 2]] > 0.0016, order = [], bare = []; for (let t = 0; t < m.tri.length; t += 3) (furry(t) ? order : bare).push(m.tri[t], m.tri[t + 1], m.tri[t + 2]); m.tri = Uint32Array.from([...order, ...bare]);
  const small = n < 65536, tri = small ? Uint16Array.from(m.tri) : m.tri, blocks = { pos, nor, lay, rgb, hair, bone, wt, tri }, head = { n, tris: m.tri.length, lo, hi, fur: fmax, furry: order.length, small, bones: g.n, rest: Math.round(g.bones().reduce((a, v, i) => a + v * (1 + (i % 7)), 0) * 1000), at: {} };
  let at = 0; for (const [k, v] of Object.entries(blocks)) { head.at[k] = [at, v.length]; at += Math.ceil(v.byteLength / 4) * 4; }
  const text = Buffer.from(JSON.stringify(head).padEnd(Math.ceil((JSON.stringify(head).length + 1) / 4) * 4)), file = Buffer.alloc(4 + text.length + at); file.writeUInt32LE(text.length, 0); text.copy(file, 4);
  for (const [k, v] of Object.entries(blocks)) Buffer.from(v.buffer, v.byteOffset, v.byteLength).copy(file, 4 + text.length + head.at[k][0]);
  mkdirSync(OUT, { recursive: true }); writeFileSync(new URL(`${id}.bin`, OUT), file);
  console.log(`${id}: ${n} spots, ${m.tri.length / 3} triangles, ${g.n} bones, ${(file.length / 1024).toFixed(0)} KB (${(gzipSync(file).length / 1024).toFixed(0)} zipped), ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
/** Joins short edges where the skin is plain, so the triangles are spent on the face and the paws. `size` says how long an edge may be. */
function thin(m, size) {
  if (!size) return m;
  const n = m.nv, P = m.pos, N = m.nrm, T = Array.from(m.tri), of = Array.from({ length: n }, () => new Set()), dead = new Uint8Array(n), gone = new Uint8Array(m.nt), at = (i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], want = Float32Array.from({ length: n }, (_, i) => size(m.names[m.who[i]], at(i)));
  for (let t = 0; t < m.nt; t++) for (let c = 0; c < 3; c++) of[T[t * 3 + c]].add(t);
  const ring = (i) => { const s = new Set(); for (const t of of[i]) for (let c = 0; c < 3; c++) if (T[t * 3 + c] !== i) s.add(T[t * 3 + c]); return s; }, face = (a, b, c) => { const u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]); return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; };
  for (let round = 0, done = 1; round < 14 && done; round++) {
    done = 0; const busy = new Uint8Array(n), edges = [];
    for (let i = 0; i < n; i++) if (!dead[i]) for (const j of ring(i)) if (j > i && m.who[i] === m.who[j] | want[i] > 0.012) { const l = Math.hypot(...at(i).map((v, k) => v - at(j)[k])), w = Math.min(want[i], want[j]); if (l < w * 0.72) edges.push([l / w, i, j]); }
    edges.sort((a, b) => a[0] - b[0]);
    for (const [, a, b] of edges) {
      if (busy[a] || busy[b] || dead[a] || dead[b]) continue;
      const A = ring(a), B = ring(b); let same = 0; for (const q of A) if (B.has(q)) same++; if (same !== 2) continue;
      const mid = at(a).map((v, k) => (v + at(b)[k]) / 2); let ok = true;
      for (const [i, o] of [[a, b], [b, a]]) for (const t of of[i]) { const v = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]]; if (v.includes(o)) continue; const old = face(...v.map(at)), now = face(...v.map(q => (q === i ? mid : at(q)))); if (dot3(old, now) < 0.5 * Math.hypot(...old) * Math.hypot(...now)) { ok = false; break; } }
      if (!ok) continue;
      for (let c = 0; c < 3; c++) { P[a * 3 + c] = mid[c]; N[a * 3 + c] += N[b * 3 + c]; } const q = unit3([N[a * 3], N[a * 3 + 1], N[a * 3 + 2]]); for (let c = 0; c < 3; c++) N[a * 3 + c] = q[c];
      for (const t of of[b]) { const k = [0, 1, 2].find(c => T[t * 3 + c] === b); if ([0, 1, 2].some(c => T[t * 3 + c] === a)) { gone[t] = 1; for (let c = 0; c < 3; c++) if (T[t * 3 + c] !== b) of[T[t * 3 + c]].delete(t); } else { T[t * 3 + k] = a; of[a].add(t); } }
      dead[b] = 1; of[b].clear(); for (const q of A) busy[q] = 1; for (const q of B) busy[q] = 1; busy[a] = 1; done++;
    }
  }
  const to = new Int32Array(n).fill(-1); let k = 0; for (let i = 0; i < n; i++) if (!dead[i] && of[i].size) to[i] = k++;
  const pick = (S, w, K) => { const o = new K(k * w); for (let i = 0; i < n; i++) if (to[i] >= 0) for (let c = 0; c < w; c++) o[to[i] * w + c] = S[i * w + c]; return o; }, tri = []; for (let t = 0; t < m.nt; t++) if (!gone[t]) tri.push(to[T[t * 3]], to[T[t * 3 + 1]], to[T[t * 3 + 2]]);
  return { ...m, nv: k, nt: tri.length / 3, pos: pick(P, 3, Float32Array), nrm: pick(N, 3, Float32Array), uv: pick(m.uv, 3, Float32Array), who: pick(m.who, 1, Uint16Array), tri: Uint32Array.from(tri) };
}
function* every(a, c) { for (let i = c; i < a.length; i += 3) yield a[i]; }
function norm(w) { let s = 0; for (const v of w.values()) s += v; for (const [k, v] of w) w.set(k, v / s); }

/** Distance from a spot to a tube's skin, and where along the tube it is. */
function far(t, [x, y, z], out) {
  const S = t.pts, m = S.length, [ax, ay, az] = t.axis; let best = Infinity, at = 0;
  for (let i = 0; i < Math.max(1, m - 1); i++) {
    const a = S[i], b = S[Math.min(m - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], dd = dx * dx + dy * dy + dz * dz; let px = x - a[0], py = y - a[1], pz = z - a[2], s = dd ? (px * dx + py * dy + pz * dz) / dd : 0; s = Math.max(0, Math.min(1, s)); px -= dx * s; py -= dy * s; pz -= dz * s;
    const r = a[3] + (b[3] - a[3]) * s, w = a[4] + (b[4] - a[4]) * s, h = px * ax + py * ay + pz * az, q = Math.max(0, px * px + py * py + pz * pz - h * h), k = Math.sqrt(q / r / r + (h * h) / w / w), g = Math.sqrt(q / r ** 4 + (h * h) / w ** 4), d = g > 1e-9 ? (k * (k - 1)) / g : -Math.min(r, w);
    if (d < best) { best = d; at = (i + s) / Math.max(1, m - 1); }
  }
  out[0] = best; out[1] = at; return out;
}

/** How much open sky each spot sees, 0 to 1, from the shadows of forty lamps spread over the sky and a few from the floor. */
function sky(m) {
  const n = m.nv, P = m.pos, N = m.nrm, sum = new Float32Array(n), all = new Float32Array(n), S = 260, L = 48;
  for (let l = 0; l < L; l++) {
    const y = -0.35 + 1.33 * ((l + 0.5) / L), r = Math.sqrt(1 - y * y), a = l * 2.39996, d = [r * Math.cos(a), y, r * Math.sin(a)], e = unit3(Math.abs(d[1]) > 0.9 ? [0, -d[2], d[1]] : [-d[2], 0, d[0]]), f = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]];
    const X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < n; i++) { const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]; X[i] = dot3(p, e); Y[i] = dot3(p, f); Z[i] = dot3(p, d); x0 = Math.min(x0, X[i]); x1 = Math.max(x1, X[i]); y0 = Math.min(y0, Y[i]); y1 = Math.max(y1, Y[i]); }
    const s = (S - 3) / Math.max(x1 - x0, y1 - y0), D = new Float32Array(S * S).fill(-1e9); for (let i = 0; i < n; i++) { X[i] = (X[i] - x0) * s + 1; Y[i] = (Y[i] - y0) * s + 1; }
    for (let t = 0; t < m.tri.length; t += 3) {
      const [i, j, k] = [m.tri[t], m.tri[t + 1], m.tri[t + 2]], area = (X[j] - X[i]) * (Y[k] - Y[i]) - (Y[j] - Y[i]) * (X[k] - X[i]); if (Math.abs(area) < 1e-9) continue;
      for (let v = Math.ceil(Math.min(Y[i], Y[j], Y[k])); v <= Math.max(Y[i], Y[j], Y[k]); v++) for (let u = Math.ceil(Math.min(X[i], X[j], X[k])); u <= Math.max(X[i], X[j], X[k]); u++) { const a = ((X[j] - u) * (Y[k] - v) - (Y[j] - v) * (X[k] - u)) / area, b = ((X[k] - u) * (Y[i] - v) - (Y[k] - v) * (X[i] - u)) / area, c = 1 - a - b; if (a < 0 || b < 0 || c < 0) continue; const z = Z[i] * a + Z[j] * b + Z[k] * c; if (z > D[u + v * S]) D[u + v * S] = z; }
    }
    for (let i = 0; i < n; i++) { const c = Math.max(0, N[i * 3] * d[0] + N[i * 3 + 1] * d[1] + N[i * 3 + 2] * d[2]) + 0.05; all[i] += c; if (D[Math.round(X[i]) + Math.round(Y[i]) * S] < Z[i] + 3 / s) sum[i] += c; }
  }
  return sum.map((v, i) => Math.min(1, v / all[i]));
}
