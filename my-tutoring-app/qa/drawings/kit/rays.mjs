/** Straight-line tests against the pieces of a model: how much sky a spot can see, and whether the child can see it at all. */
import * as THREE from 'three';
import { add, cross, dot, sub, unit, vertsOf } from './solids.mjs';

export function rays(solids) {
  const items = solids.filter(s => !s.mat.clear && !s.hose).map(s => s.solidForRays ??= (() => {
    const v = vertsOf(s), lo = [0, 1, 2].map(i => Math.min(...v.map(p => p[i]))), hi = [0, 1, 2].map(i => Math.max(...v.map(p => p[i])));
    const c = lo.map((l, i) => (l + hi[i]) / 2), r2 = Math.max(...v.map(p => { const d = sub(p, c); return dot(d, d); }));
    if (s.sphere) return { s, c: s.sphere.c, r2: s.sphere.r ** 2, ball: true };
    const tri = [];
    const face = (p, holes, n) => {
      const a = unit(sub(p[1], p[0])), b = cross(n, a), flat = (q) => new THREE.Vector2(dot(sub(q, p[0]), a), dot(sub(q, p[0]), b)), all = [...p, ...holes.flat()];
      const outer = p.map(flat), inner = holes.map(h => h.map(flat));
      if (THREE.ShapeUtils.isClockWise(outer)) { /* triangulateShape takes either winding */ }
      for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(outer, inner)) tri.push([all[i], sub(all[j], all[i]), sub(all[k], all[i])]);
    };
    for (const f of s.faces) if (f.kind === 'cap') face(f.p, f.holes, f.n); else for (const q of f.quads) { tri.push([q.p[0], sub(q.p[1], q.p[0]), sub(q.p[2], q.p[0])], [q.p[0], sub(q.p[2], q.p[0]), sub(q.p[3], q.p[0])]); }
    return { s, c, r2, tri: Float64Array.from(tri.flat(2)) };
  })());
  /** Is anything between o and o + d * far? */
  const blocked = (o, d, far, skip, among = items) => {
    const [ox, oy, oz] = o, [dx, dy, dz] = d;
    for (const it of among) {
      if (it.s === skip) continue;
      const mx = it.c[0] - ox, my = it.c[1] - oy, mz = it.c[2] - oz, t = mx * dx + my * dy + mz * dz, mm = mx * mx + my * my + mz * mz, miss = mm - t * t;
      if (miss > it.r2 || (t < 0 && mm > it.r2) || t - Math.sqrt(it.r2 - miss) > far) continue;
      if (it.ball) { if (t > 0) return true; continue; }
      const q = it.tri;
      for (let i = 0; i < q.length; i += 9) { // Moller and Trumbore's test: a corner and two edges for each triangle
        const ux = q[i + 3], uy = q[i + 4], uz = q[i + 5], vx = q[i + 6], vy = q[i + 7], vz = q[i + 8];
        const hx = dy * vz - dz * vy, hy = dz * vx - dx * vz, hz = dx * vy - dy * vx, a = ux * hx + uy * hy + uz * hz;
        if (a < 1e-10 && a > -1e-10) continue;
        const sx = ox - q[i], sy = oy - q[i + 1], sz = oz - q[i + 2], x = (sx * hx + sy * hy + sz * hz) / a;
        if (x < 0 || x > 1) continue;
        const kx = sy * uz - sz * uy, ky = sz * ux - sx * uz, kz = sx * uy - sy * ux, y = (dx * kx + dy * ky + dz * kz) / a;
        if (y < 0 || x + y > 1) continue;
        const l = (vx * kx + vy * ky + vz * kz) / a;
        if (l > 1e-4 && l < far) return true;
      }
    }
    return false;
  };
  const N = 28, golden = Math.PI * (3 - Math.sqrt(5));
  const cache = new Map();
  return {
    blocked,
    /** 0..1: the share of the open air above this surface, near things and the ground counted as closed. */
    open(p, n, reach) {
      const key = [...p, ...n].map(x => Math.round(x * 50)).join();
      if (cache.has(key)) return cache.get(key);
      const a = unit(Math.abs(n[1]) > 0.9 ? cross(n, [1, 0, 0]) : cross(n, [0, 1, 0])), b = cross(n, a), o = add(p, n, 0.006);
      const near = items.filter(it => { const q = sub(it.c, o), r = reach + Math.sqrt(it.r2); return dot(q, q) < r * r; });
      let sum = 0;
      for (let i = 0; i < N; i++) {
        const r = Math.sqrt((i + 0.5) / N), t = i * golden, d = add(add([n[0] * Math.sqrt(1 - r * r), n[1] * Math.sqrt(1 - r * r), n[2] * Math.sqrt(1 - r * r)], a, r * Math.cos(t)), b, r * Math.sin(t));
        const floor = d[1] < -0.02 ? -o[1] / d[1] : Infinity;
        sum += floor < reach ? 0.35 : blocked(o, d, reach, null, near) ? 0 : 1;
      }
      const v = sum / N;
      cache.set(key, v);
      return v;
    },
  };
}
