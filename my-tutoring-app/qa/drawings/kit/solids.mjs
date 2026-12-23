/**
 * Solid pieces a drawing is built from. A drawing is a small 3D model in metres: x runs left to right in the picture,
 * y is up, z comes toward the child. `svg.mjs` draws the model as an SVG with true perspective, light and shadow.
 *
 * A piece belongs to the part named by `m.part(name, fn)`; the SVG keeps one <g data-part> per run of pieces of a part, so
 * a canvas can find, recolour or hide it. `m.move(matrix, fn)` places everything made inside it.
 */
import * as THREE from 'three';

export const rad = (d) => (d * Math.PI) / 180;
export const at = (x, y, z = 0, deg = 0) => new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationZ(rad(deg)));
export const turnY = (deg) => new THREE.Matrix4().makeRotationY(rad(deg));
export const turnX = (deg) => new THREE.Matrix4().makeRotationX(rad(deg));

export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mean = (ps) => ps.reduce((s, p) => add(s, p, 1 / ps.length), [0, 0, 0]);

/** Rounds the corners of a flat outline. `r` is one radius, or one per corner. */
export function round(pts, r, steps = 6) {
  const out = [];
  pts.forEach((p, i) => {
    const want = Array.isArray(r) ? r[i] : r;
    const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length];
    if (!want) { out.push(p); return; }
    const u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]];
    const lu = Math.hypot(...u), lv = Math.hypot(...v), half = Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / lu / lv))) / 2;
    const cut = Math.min(want / Math.tan(half), lu * 0.499, lv * 0.499);
    const s = [p[0] + (u[0] / lu) * cut, p[1] + (u[1] / lu) * cut], e = [p[0] + (v[0] / lv) * cut, p[1] + (v[1] / lv) * cut];
    // A rational quadratic with this weight is an exact arc.
    const w = Math.sin(half);
    for (let k = 0; k <= steps; k++) {
      const t = k / steps, c0 = (1 - t) ** 2, c1 = 2 * t * (1 - t) * w, c2 = t * t, d = c0 + c1 + c2;
      out.push([(c0 * s[0] + c1 * p[0] + c2 * e[0]) / d, (c0 * s[1] + c1 * p[1] + c2 * e[1]) / d]);
    }
  });
  return out;
}
export const circle = (r, n = 36, cx = 0, cy = 0, from = 0) => Array.from({ length: n }, (_, i) => { const a = from + (i / n) * 2 * Math.PI; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
export const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
const ccw = (p) => (area(p) < 0 ? [...p].reverse() : p);

/** Moves an outline inward by d (outward for a hole). */
function inset(p, d) {
  return p.map((c, i) => {
    const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length];
    const n = (s, e) => { const l = Math.hypot(e[0] - s[0], e[1] - s[1]) || 1; return [-(e[1] - s[1]) / l, (e[0] - s[0]) / l]; };
    const u = n(a, c), v = n(c, b), k = Math.max(0.35, 1 + u[0] * v[0] + u[1] * v[1]);
    return [c[0] + ((u[0] + v[0]) * d) / k, c[1] + ((u[1] + v[1]) * d) / k];
  });
}

const PLACE = { z: (u, v, w) => [u, v, w], y: (u, v, w) => [u, w, -v], x: (u, v, w) => [w, v, -u] };

export class Model {
  /** Bevels narrower than this are left off: a thing a child can spin (spin.mjs) is redrawn all the time, and they would not show. */
  static fine = 0;
  constructor() { this.solids = []; this.stack = [new THREE.Matrix4()]; this.name = 'body'; }
  part(name, fn) { const was = this.name; this.name = name; fn(); this.name = was; }
  move(matrix, fn) { this.stack.push(this.stack.at(-1).clone().multiply(matrix)); fn(); this.stack.pop(); }
  point(p) { const v = new THREE.Vector3(...p).applyMatrix4(this.stack.at(-1)); return [v.x, v.y, v.z]; }
  dir(p) { const v = new THREE.Vector3(...p).transformDirection(this.stack.at(-1)); return [v.x, v.y, v.z]; }

  /**
   * A flat outline pushed out along an axis. Outlines are [x, y] for axis z, [x, -z] for axis y and [-z, y] for axis x.
   * `bevel` cuts the rim of both ends, which is what catches the light on real metal.
   */
  ext({ pts, holes = [], axis = 'z', from, to, bevel = 0, mat, crease = 28, ...more }) {
    const place = (p, w) => this.point(PLACE[axis](p[0], p[1], w)), faces = [];
    const outer = ccw(pts), inner = holes.map(h => ccw(h).reverse());
    const b = bevel < Model.fine ? 0 : Math.min(bevel, Math.abs(to - from) * 0.45);
    const rings = [outer, ...inner], shrunk = b ? rings.map(r => inset(r, b)) : rings;
    faces.push({ kind: 'cap', p: shrunk[0].map(q => place(q, to)), holes: shrunk.slice(1).map(h => h.map(q => place(q, to))), n: this.dir(PLACE[axis](0, 0, 1)) });
    faces.push({ kind: 'cap', p: shrunk[0].map(q => place(q, from)).reverse(), holes: shrunk.slice(1).map(h => h.map(q => place(q, from)).reverse()), n: this.dir(PLACE[axis](0, 0, -1)) });
    rings.forEach((ring, r) => {
      const n = ring.length, normals = ring.map((a, i) => { const c = ring[(i + 1) % n], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [(c[1] - a[1]) / l, -(c[0] - a[0]) / l]; });
      const sharp = (i) => { const a = normals[(i + n - 1) % n], c = normals[i]; return a[0] * c[0] + a[1] * c[1] < Math.cos(rad(crease)); };
      const start = Math.max(0, ring.findIndex((_, i) => sharp(i))), closed = !ring.some((_, i) => sharp(i));
      const strips = b ? [[ring, from + b, ring, to - b, 0], [ring, to - b, shrunk[r], to, 1], [shrunk[r], from, ring, from + b, -1]] : [[ring, from, ring, to, 0]];
      for (const [low, wl, high, wh, tilt] of strips) {
        let run = [];
        const flush = () => { if (run.length) faces.push({ kind: run.length > 1 ? 'band' : 'side', quads: run, closed: closed && run.length === n, axis: this.dir(PLACE[axis](0, 0, 1)), bevel: tilt !== 0, p: run[0].p, n: run[0].n }); run = []; };
        for (let k = 0; k < n; k++) {
          const i = (start + k) % n, j = (i + 1) % n;
          if (k && sharp(i)) flush();
          const lean = (q) => this.dir(unit(PLACE[axis](q[0], q[1], tilt)));
          const na = normals[(i + n - 1) % n], nb = normals[i], nc = normals[(i + 1) % n];
          const soft = (u, v, s) => (s ? nb : [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2]);
          run.push({ p: [place(low[i], wl), place(low[j], wl), place(high[j], wh), place(high[i], wh)], n: lean(nb), n0: lean(soft(na, nb, sharp(i))), n1: lean(soft(nb, nc, sharp(j))) });
        }
        flush();
      }
    });
    return this.keep({ faces, mat, ...more });
  }

  box({ x, y, z, mat, bevel = 0, r = 0, ...more }) {
    return this.ext({ pts: r ? round(rect(x[0], y[0], x[1], y[1]), r) : rect(x[0], y[0], x[1], y[1]), from: z[0], to: z[1], bevel, mat, ...more });
  }

  /** A round bar from one point to another. */
  rod(a, b, r, mat, { n = 20, bevel = 0, ...more } = {}) {
    const d = sub(b, a), l = Math.hypot(...d);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...unit(d)));
    let out;
    this.move(new THREE.Matrix4().compose(new THREE.Vector3(...a), q, new THREE.Vector3(1, 1, 1)), () => { out = this.ext({ pts: circle(r, n), from: 0, to: l, bevel, mat, ...more }); });
    return out;
  }

  /** A round shape turned about the y axis from [radius, height] points, bottom first. Ball: `ball`. */
  lathe({ line, mat, n = 48, ...more }) {
    const faces = [], ring = ([r, y]) => circle(r, n).map(q => this.point([q[0], y, -q[1]]));
    const [first, last] = [line[0], line.at(-1)];
    if (first[0] > 0) faces.push({ kind: 'cap', p: ring(first).reverse(), holes: [], n: this.dir([0, -1, 0]) });
    if (last[0] > 0) faces.push({ kind: 'cap', p: ring(last), holes: [], n: this.dir([0, 1, 0]) });
    const tilt = (i) => { const a = line[Math.max(0, i)], b = line[Math.min(line.length - 1, i + 1)]; return unit([b[1] - a[1], -(b[0] - a[0]), 0]); };
    for (let k = 0; k < line.length - 1; k++) {
      const [r0, y0] = line[k], [r1, y1] = line[k + 1], here = tilt(k);
      const soften = (o) => (dot(here, o) > Math.cos(rad(28)) ? unit(add(here, o)) : here);
      const low = k ? soften(tilt(k - 1)) : here, high = k < line.length - 2 ? soften(tilt(k + 1)) : here;
      const quads = Array.from({ length: n }, (_, i) => {
        const a0 = (i / n) * 2 * Math.PI, a1 = ((i + 1) / n) * 2 * Math.PI, am = (a0 + a1) / 2;
        const pt = (r, a, y) => this.point([r * Math.cos(a), y, -r * Math.sin(a)]), nn = (m, a) => this.dir([m[0] * Math.cos(a), m[1], -m[0] * Math.sin(a)]);
        return { p: [pt(r0, a0, y0), pt(r0, a1, y0), pt(r1, a1, y1), pt(r1, a0, y1)], n: nn(here, am), corner: [nn(low, a0), nn(low, a1), nn(high, a1), nn(high, a0)] };
      });
      faces.push({ kind: 'patch', quads, p: quads[0].p, n: quads[0].n });
    }
    return this.keep({ faces, mat, round: true, ...more });
  }

  ball({ at: c, r, mat, ...more }) { return this.keep({ faces: [], sphere: { c: this.point(c), r }, mat, ...more }); }
  /** A hose or cable along points. */
  hose({ pts, r, mat, ...more }) { return this.keep({ faces: [], hose: { pts: pts.map(p => this.point(p)), r }, mat, ...more }); }

  /** Paint on the last piece: a filled outline, or a line when `width` is given. It lies on the surface whose outward normal is n. */
  paint({ p, n, mat, width, curve, opacity = 1 }, solid = this.solids.at(-1)) {
    (solid.paints ??= []).push({ p: p.map(q => this.point(q)), n: this.dir(n), mat, width, curve, opacity });
  }
  /** `on: '<tag>'` fixes a piece to the last piece with that tag, as a window to a cab: it is painted straight after it. */
  keep(solid) { if (solid.on) solid.host = this.solids.findLast(s => s.tag === solid.on).id; this.solids.push({ part: this.name, id: this.solids.length, ...solid }); return this.solids.at(-1); }
}

export function vertsOf(s) {
  if (s.verts) return s.verts;
  if (s.sphere) {
    const { c, r } = s.sphere, out = [];
    for (let i = 0; i <= 8; i++) for (let j = 0; j < 16; j++) { const a = (i / 8) * Math.PI, b = (j / 16) * 2 * Math.PI; out.push([c[0] + r * Math.sin(a) * Math.cos(b), c[1] + r * Math.cos(a), c[2] + r * Math.sin(a) * Math.sin(b)]); }
    return (s.verts = out);
  }
  if (s.hose) return (s.verts = s.hose.pts);
  return (s.verts = s.faces.flatMap(f => (f.kind === 'cap' ? f.p : f.quads.flatMap(q => q.p))));
}
