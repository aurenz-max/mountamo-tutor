/**
 * Draws a model as SVG. Every shape, shade and shadow is worked out from the model: perspective, one light, shadows that
 * pieces cast on each other, reflections on paint and steel. Output is plain paths and gradients, sharp at any size.
 */
import ClipperLib from 'clipper-lib';
import { KEY, hex, shade as lightOn, stand } from './light.mjs';
import { rays } from './rays.mjs';
import { add, cross, dot, mean, sub, unit, vertsOf } from './solids.mjs';

const EPS = 1e-4, UNIT = 1e5;

export function camera({ from, to, fov = 24, size = 1000 }) {
  const f = unit(sub(to, from)), r = unit(cross(f, [0, 1, 0])), u = cross(r, f), k = size / Math.tan((fov * Math.PI) / 360) / 2;
  const project = (p) => { const d = sub(p, from), z = dot(d, f); return [(dot(d, r) / z) * k, (-dot(d, u) / z) * k]; };
  return { eye: from, project, scale: (p) => k / dot(sub(p, from), f), depth: (p) => dot(sub(p, from), f) };
}

const hull = (pts) => {
  const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => { const h = []; for (const p of list) { while (h.length > 1 && turn(h.at(-2), h.at(-1), p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
  return [...half(s), ...half([...s].reverse())];
};
/** Do two convex outlines overlap by more than a hair? */
function overlap(a, b) {
  for (const [p, q] of [[a, b], [b, a]]) {
    for (let i = 0; i < p.length; i++) {
      const s = p[i], e = p[(i + 1) % p.length], n = [e[1] - s[1], s[0] - e[0]], l = Math.hypot(...n) || 1;
      const inner = Math.min(...p.map(v => (n[0] * v[0] + n[1] * v[1]) / l)), outer = Math.max(...p.map(v => (n[0] * v[0] + n[1] * v[1]) / l));
      const lo = Math.min(...q.map(v => (n[0] * v[0] + n[1] * v[1]) / l)), hi = Math.max(...q.map(v => (n[0] * v[0] + n[1] * v[1]) / l));
      if (lo > outer - 0.05 || hi < inner + 0.05) return false;
    }
  }
  return true;
}

/** Flat walls of a piece that can stand between it and another piece. */
const walls = (s) => s.walls ??= s.faces.flatMap(f => (f.kind === 'cap' ? [{ o: f.p[0], n: f.n }] : f.kind === 'patch' ? [] : f.quads.map(q => ({ o: q.p[0], n: q.n }))));

/** 1: a is in front of b. -1: behind. 0: no flat wall separates them. */
function inFront(a, b, eye) {
  for (const [s, t, sign] of [[a, b, 1], [b, a, -1]]) {
    const tv = vertsOf(t), sv = vertsOf(s), slack = 0.004;
    for (const w of walls(s)) {
      if (tv.some(p => dot(sub(p, w.o), w.n) < -slack) || sv.some(p => dot(sub(p, w.o), w.n) > slack)) continue;
      return dot(sub(eye, w.o), w.n) > 0 ? -sign : sign;
    }
  }
  return 0;
}

/** Paint order, far to near. */
export function order(solids, cam) {
  const outline = solids.map(s => {
    const pts = vertsOf(s).map(cam.project);
    if (s.hose) { const w = s.hose.r * cam.scale(s.hose.pts[0]); return hull(pts.flatMap(p => [[p[0] - w, p[1] - w], [p[0] + w, p[1] + w], [p[0] - w, p[1] + w], [p[0] + w, p[1] - w]])); }
    return hull(pts);
  });
  const near = solids.map(s => { const d = vertsOf(s).map(cam.depth); return { mid: d.reduce((a, b) => a + b, 0) / d.length, min: Math.min(...d), max: Math.max(...d) }; });
  const over = solids.map(() => []); // over[i]: pieces that must be painted before i
  for (let i = 0; i < solids.length; i++) for (let j = i + 1; j < solids.length; j++) {
    if (outline[i].length < 3 || outline[j].length < 3 || !overlap(outline[i], outline[j])) continue;
    let side = inFront(solids[i], solids[j], cam.eye), sure = side !== 0;
    if (solids[i].over === solids[j].tag && solids[j].tag) { side = 1; sure = true; }
    if (solids[j].over === solids[i].tag && solids[i].tag) { side = -1; sure = true; }
    if (!side) side = near[i].mid < near[j].mid ? 1 : -1;
    (side > 0 ? over[i] : over[j]).push({ s: side > 0 ? j : i, sure });
  }
  const state = solids.map(() => 0), out = [], start = solids.map((_, i) => i).sort((a, b) => near[b].mid - near[a].mid);
  const visit = (i) => {
    if (state[i]) return;
    state[i] = 1;
    for (const o of over[i].sort((a, b) => b.sure - a.sure || near[b.s].mid - near[a.s].mid)) if (!state[o.s]) visit(o.s);
    state[i] = 2;
    out.push(solids[i]);
  };
  start.forEach(visit);
  return out;
}

// ── Shadows ──────────────────────────────────────────────────────────────────

const above = (poly, o, n, lift) => { // the part of a flat shape on the lit side of a wall
  const out = [];
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length], da = dot(sub(a, o), n) - lift, db = dot(sub(b, o), n) - lift;
    if (da >= 0) out.push(a);
    if ((da > 0) !== (db > 0) && Math.abs(da - db) > 1e-9) out.push(add(a, sub(b, a), da / (da - db)));
  });
  return out;
};
const flats = (s) => s.flats ??= s.sphere ? [hullOfBall(s)] : s.hose ? [] : s.faces.flatMap(f => (f.kind === 'cap' ? [[f.p, ...f.holes]] : f.quads.map(q => [q.p])));
const hullOfBall = (s) => { const a = unit(cross(KEY, [0, 1, 0])), b = cross(KEY, a); return [Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * 2 * Math.PI; return add(add(s.sphere.c, a, s.sphere.r * Math.cos(t)), b, s.sphere.r * Math.sin(t)); })]; };

/** The shade other pieces throw on a flat place, as outlines in space. */
export function shadowOn(o, n, solids, within, self) {
  const a = unit(Math.abs(n[1]) > 0.9 ? cross(n, [1, 0, 0]) : cross(n, [0, 1, 0])), b = cross(n, a), slope = dot(KEY, n);
  const flat = (p) => { const q = add(p, KEY, -dot(sub(p, o), n) / slope), d = sub(q, o); return { X: Math.round(dot(d, a) * UNIT), Y: Math.round(dot(d, b) * UNIT) }; };
  const clip = new ClipperLib.Clipper(), { ptSubject, ptClip } = ClipperLib.PolyType, { pftNonZero, pftEvenOdd } = ClipperLib.PolyFillType;
  let any = false;
  const frame = within?.[0].map(flat), box = frame && [Math.min(...frame.map(p => p.X)), Math.min(...frame.map(p => p.Y)), Math.max(...frame.map(p => p.X)), Math.max(...frame.map(p => p.Y))];
  for (const s of solids) {
    if (s === self || s.mat.clear || s.noShadow || !vertsOf(s).some(p => dot(sub(p, o), n) > 0.012)) continue;
    for (const [outer, ...holes] of flats(s)) {
      const top = above(outer, o, n, 0.006);
      if (top.length < 3) continue;
      const path = top.map(flat);
      if (box && (Math.max(...path.map(p => p.X)) < box[0] || Math.min(...path.map(p => p.X)) > box[2] || Math.max(...path.map(p => p.Y)) < box[1] || Math.min(...path.map(p => p.Y)) > box[3])) continue;
      if (holes.length) { // the light comes through a window
        const cut = new ClipperLib.Clipper(), res = new ClipperLib.Paths();
        cut.AddPath(path, ptSubject, true);
        holes.map(h => above(h, o, n, 0.006)).filter(h => h.length > 2).forEach(h => cut.AddPath(h.map(flat), ptClip, true));
        cut.Execute(ClipperLib.ClipType.ctDifference, res, pftNonZero, pftNonZero);
        clip.AddPaths(res, ptSubject, true);
      } else {
        if (!ClipperLib.Clipper.Orientation(path)) path.reverse();
        clip.AddPath(path, ptSubject, true);
      }
      any = true;
    }
  }
  if (!any) return [];
  const res = new ClipperLib.Paths();
  if (within) {
    const all = new ClipperLib.Paths();
    clip.Execute(ClipperLib.ClipType.ctUnion, all, pftNonZero, pftNonZero);
    const c2 = new ClipperLib.Clipper();
    c2.AddPaths(all, ptSubject, true);
    within.forEach(w => c2.AddPath(w.map(flat), ptClip, true));
    c2.Execute(ClipperLib.ClipType.ctIntersection, res, pftNonZero, pftEvenOdd);
  } else clip.Execute(ClipperLib.ClipType.ctUnion, res, pftNonZero, pftNonZero);
  return ClipperLib.Clipper.CleanPolygons(res, UNIT * 0.004).filter(p => p.length > 2 && Math.abs(ClipperLib.Clipper.Area(p)) > UNIT * UNIT * 0.0004)
    .map(p => p.map(q => add(add(o, a, q.X / UNIT), b, q.Y / UNIT)));
}

// ── Drawing ──────────────────────────────────────────────────────────────────

const f1 = (x) => { const s = x.toFixed(1); return s.endsWith('.0') ? s.slice(0, -2) : s; };
const ring = (pts) => 'M' + pts.map(p => `${f1(p[0])} ${f1(p[1])}`).join('L') + 'Z';

export function drawSvg(model, cam, { pad = 14, ground = true, title, motion } = {}) {
  const defs = [], seen = new Map(), solids = model.solids, P = cam.project;
  stand(solids.flatMap(vertsOf));
  const air = rays(solids), all = solids.flatMap(vertsOf), tall = Math.max(...all.map(p => p[1])) - Math.min(...all.map(p => p[1])), reach = tall * 0.28;
  const shade = (mat, p, n, eye, more) => lightOn(mat, p, n, eye, { open: 0.22 + 0.78 * air.open(p, n, reach) ** 1.15, ...more });
  /** Is every one of these spots behind something? Then the child never sees it, and it is left out. */
  const hidden = (spots, s) => spots.every(p => { const d = sub(p, cam.eye), l = Math.hypot(...d); return air.blocked(cam.eye, unit(d), l - 0.02, s); });
  const spotsOf = (poly) => { const c = mean(poly), out = [c]; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]; out.push(add(c, sub(p, c), 0.95), add(c, sub(mean([p, q]), c), 0.93), add(c, sub(p, c), 0.5)); }); return out; };
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const mark = (pts) => { for (const [x, y] of pts) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; } };
  const def = (body, tag) => { const key = tag + body; if (!seen.has(key)) { const id = 'g' + seen.size.toString(36); seen.set(key, id); defs.push(body.replace('ID', id)); } return `url(#${seen.get(key)})`; };
  /** Leaves out colours that the ones beside them already give. */
  const thin = (stops) => {
    if (stops.some(s => s[2] !== undefined) || stops.length < 3) return stops;
    const rgb = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), out = [stops[0]];
    for (let i = 1, from = 0; i < stops.length - 1; i++) {
      const a = rgb(stops[from][1]), b = rgb(stops[i + 1][1]), T = stops[i + 1][0] - stops[from][0] || 1;
      const fine = stops.slice(from + 1, i + 1).every(([t, c]) => rgb(c).every((v, k) => Math.abs(v - (a[k] + ((b[k] - a[k]) * (t - stops[from][0])) / T)) < 4));
      if (!fine) { out.push(stops[i]); from = i; }
    }
    out.push(stops.at(-1));
    const [p, q] = [rgb(out[0][1]), rgb(out.at(-1)[1])];
    return out.length === 2 && p.every((v, k) => Math.abs(v - q[k]) < 4) ? [out[0], [1, out[0][1]]] : out;
  };
  /** A fill that runs along a screen line, from colours at places 0..1. */
  const ramp = (a, b, stops) => {
    const list = thin(stops);
    if (list.every(s => s[1] === list[0][1] && s[2] === list[0][2])) return list[0][2] === undefined ? list[0][1] : null;
    return def(`<linearGradient id="ID" gradientUnits="userSpaceOnUse" x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}">${list.map(([t, c, o]) => `<stop offset="${+t.toFixed(3)}" stop-color="${c}"${o === undefined ? '' : ` stop-opacity="${+o.toFixed(2)}"`}/>`).join('')}</linearGradient>`, 'l');
  };
  const path = (d, fill, extra = '') => `<path d="${d}" fill="${fill}"${extra}/>`;
  const sees = (p, n) => dot(sub(cam.eye, p), n) > EPS;

  /** The direction across a flat face in which its light changes most: down it, or along it when it is a thin strip. */
  const across = (pts, n) => {
    const c = mean(pts), edge = pts.map((p, i) => sub(pts[(i + 1) % pts.length], p)).reduce((m, e) => (dot(e, e) > dot(m, m) ? e : m)), long = unit(edge), wide = cross(n, long);
    const span = (d) => { const t = pts.map(p => dot(sub(p, c), d)); return Math.max(...t) - Math.min(...t); };
    const d = span(long) > 5 * span(wide) ? long : unit(Math.abs(n[1]) > 0.95 ? [0.35, 0, 1] : add([0, -1, 0], n, n[1])), t = pts.map(p => dot(sub(p, c), d));
    return { c, d, lo: Math.min(...t), hi: Math.max(...t) };
  };
  /** The middle of the face at one place along it, so the light is read on the face and not beside it. */
  const middleAt = (pts, { c, d }, t) => {
    const hits = [];
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], a = dot(sub(p, c), d) - t, b = dot(sub(q, c), d) - t; if ((a > 0) !== (b > 0)) hits.push(add(p, sub(q, p), a / (a - b))); });
    return hits.length > 1 ? mean(hits.slice(0, 2)) : c;
  };
  const ends = (l) => [P(add(l.c, l.d, l.lo)), P(add(l.c, l.d, l.hi))];
  const flatFill = (mat, pts, n, more) => {
    const l = across(pts, n), [a, b] = ends(l);
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 7) return hex(shade(mat, l.c, n, cam.eye, more));
    return ramp(a, b, [0.03, 0.25, 0.5, 0.75, 0.97].map(t => [t, hex(shade(mat, middleAt(pts, l, l.lo + (l.hi - l.lo) * t), n, cam.eye, more))]));
  };

  const drawFlat = (s, f, out, pts = f.p, holes = f.holes ?? []) => {
    if (!sees(pts[0], f.n)) return;
    const scr = pts.map(P), d = ring(scr) + holes.map(h => ring(h.map(P))).join('');
    const w = Math.max(...scr.map(p => p[0])) - Math.min(...scr.map(p => p[0])), h = Math.max(...scr.map(p => p[1])) - Math.min(...scr.map(p => p[1]));
    if (w < 0.5 || h < 0.5 || w * h < 1.2) return;
    if (!s.mat.clear && !s.mat.deep && hidden(spotsOf(pts), s)) return;
    mark(scr);
    const rule = holes.length ? ' fill-rule="evenodd"' : '';
    if (s.mat.clear) { drawGlass(s, f, pts, scr, d, out); return; }
    const fill = flatFill(s.mat, pts, f.n);
    out.push(path(d, fill, `${rule} stroke="${fill}"`));
    for (const m of s.paints ?? []) {
      if (dot(m.n, f.n) < 0.999 || Math.abs(dot(sub(m.p[0], pts[0]), f.n)) > 0.02) continue;
      const c = m.width ? hex(shade(m.mat, mean(m.p), m.n, cam.eye)) : flatFill(m.mat, m.p, m.n);
      const op = m.opacity < 1 ? ` opacity="${m.opacity}"` : '';
      out.push(m.width ? `<path d="${m.curve ? smooth(m.p.map(P)) : 'M' + m.p.map(P).map(p => `${f1(p[0])} ${f1(p[1])}`).join('L')}" fill="none" stroke="${c}" stroke-width="${f1(Math.max(0.5, m.width * cam.scale(m.p[0])))}" stroke-linecap="round" stroke-linejoin="round"${op}/>` : path(ring(m.p.map(P)), c, op));
    }
    if (w * h > 60 && dot(f.n, KEY) > 0.03 && !s.mat.glow) {
      const dark = shadowOn(pts[0], f.n, solids, [pts, ...holes], s);
      if (dark.length) {
        out.push(path(dark.map(p => ring(p.map(P))).join(''), flatFill(s.mat, pts, f.n, { lit: 0 }), ' opacity=".85"'));
      }
    }
  };

  /** Glass: the sky in it, a hard slanting reflection, and a bright rim. What is behind still shows. */
  const drawGlass = (s, f, pts, scr, d, out) => {
    const [a, b] = ends(across(pts, f.n)), side = f.n[1] > 0.5 ? 0.25 : 0;
    out.push(path(d, ramp(a, b, [[0, '#bfe9ff', 0.78 - side], [0.35, '#4aa8dc', 0.62 - side], [0.7, '#0f4c81', 0.66], [1, '#0a2a4d', 0.78]]) ?? '#3b82b6'));
    const xs = scr.map(p => p[0]), ys = scr.map(p => p[1]), l = Math.min(...xs), r = Math.max(...xs), t = Math.min(...ys), m = Math.max(...ys), w = r - l, h = m - t;
    if (w * h > 250) out.push(path(d, ramp([l + w * 0.05, t], [l + w * 0.05 + h * 0.62 + w * 0.5, t + h * 0.62], [[0, '#fff', 0], [0.28, '#fff', 0], [0.285, '#fff', 0.42], [0.5, '#fff', 0.2], [0.505, '#fff', 0], [0.56, '#fff', 0], [0.565, '#fff', 0.24], [0.64, '#fff', 0.14], [0.645, '#fff', 0], [1, '#fff', 0]])));
    out.push(`<path d="${d}" fill="none" stroke="#e0f7ff" stroke-opacity=".55" stroke-width=".7"/>`);
  };

  /** A curved strip: one shape with the light running round it. */
  const drawBand = (s, f, out) => {
    const vis = f.quads.map(q => sees(q.p[0], q.n)), n = vis.length;
    if (!vis.some(Boolean)) return;
    let runs = [], run = null;
    const first = f.closed ? Math.max(0, vis.findIndex((v, i) => v && !vis[(i + n - 1) % n])) : 0;
    for (let k = 0; k < n; k++) { const i = (first + k) % n; if (vis[i]) { if (!run) runs.push(run = []); run.push(f.quads[i]); } else run = null; }
    // A long flat stretch between rounded corners is lit as a flat face, and a run that turns back on itself is cut at the turn.
    const c0 = mean(runs[0][0].p), e0 = P(c0), e1 = P(add(c0, f.axis, 0.1)), dl = Math.hypot(e1[0] - e0[0], e1[1] - e0[1]) || 1, g = [-(e1[1] - e0[1]) / dl, (e1[0] - e0[0]) / dl];
    const along = (p) => { const q = P(p); return q[0] * g[0] + q[1] * g[1]; }, len = (q) => Math.hypot(...sub(q.p[1], q.p[0])), typical = [...f.quads].map(len).sort((a, b) => a - b)[f.quads.length >> 1];
    runs = runs.flatMap(qs => {
      const parts = [];
      let was = 0;
      for (const q of qs) {
        const way = Math.sign(along(q.p[1]) - along(q.p[0])), flat = f.quads.length > 2 && len(q) > 3.5 * typical;
        if (flat) { parts.push([q]); was = 9; } else if (was === 9 || !parts.length || (was && way && way !== was)) { parts.push([q]); was = way; } else { parts.at(-1).push(q); was = way || was; }
      }
      return parts;
    });
    for (const qs of runs) {
      if (qs.length === 1) { drawFlat(s, { n: qs[0].n, p: qs[0].p, holes: [] }, out); continue; }
      const low = [qs[0].p[0], ...qs.map(q => q.p[1])], high = [qs[0].p[3], ...qs.map(q => q.p[2])], scr = [...low, ...high.reverse()].map(P);
      if (hidden(qs.flatMap(q => [mean(q.p), mean([q.p[0], q.p[1], mean(q.p)]), mean([q.p[2], q.p[3], mean(q.p)])]), s)) continue;
      mark(scr);
      const size = Math.hypot(Math.max(...scr.map(p => p[0])) - Math.min(...scr.map(p => p[0])), Math.max(...scr.map(p => p[1])) - Math.min(...scr.map(p => p[1])));
      if (size < 1.2) continue;
      
      const spots = [[qs[0].p[0], qs[0].p[3], qs[0].n0], ...qs.map(q => [q.p[1], q.p[2], q.n1])].map(([a, b, nn]) => { const m = mean([a, b]), sp = P(m); return { t: sp[0] * g[0] + sp[1] * g[1], c: hex(shade(s.mat, m, nn, cam.eye)) }; });
      const lo = Math.min(...spots.map(p => p.t)), hi = Math.max(...spots.map(p => p.t));
      let fill;
      if (hi - lo < 1.5) fill = spots[spots.length >> 1].c;
      else {
        const o = P(mean([qs[0].p[0], qs[0].p[3]])), base = o[0] * g[0] + o[1] * g[1], A = [o[0] + g[0] * (lo - base), o[1] + g[1] * (lo - base)], B = [o[0] + g[0] * (hi - base), o[1] + g[1] * (hi - base)];
        // The strip may double back on screen (a rim seen edge on); the first colour at each place wins.
        const stops = spots.map(p => [(p.t - lo) / (hi - lo), p.c]).sort((a, b) => a[0] - b[0]).filter((p, i, l) => i === 0 || i === l.length - 1 || p[0] - l[i - 1][0] > 0.012);
        fill = ramp(A, B, stops);
      }
      out.push(path(ring(scr), fill, ` stroke="${fill}"`));
    }
  };

  /**
   * A surface that curves both ways (an apple, a cone): small tiles of the right colour, blurred together and cut to the
   * true outline, so the light runs over it with no edges.
   */
  const drawPatch = (s, quads, out) => {
    const seen = quads.filter(q => sees(q.p[0], q.n) || sees(q.p[2], q.n));
    if (!seen.length) return;
    const clip = new ClipperLib.Clipper(), res = new ClipperLib.Paths(), S = 100, tiles = [];
    let size = 0;
    for (const q of seen) {
      const scr = q.p.map(P), c = hex(shade(s.mat, mean(q.p), q.n, cam.eye)), path1 = scr.map(p => ({ X: Math.round(p[0] * S), Y: Math.round(p[1] * S) }));
      mark(scr);
      if (!ClipperLib.Clipper.Orientation(path1)) path1.reverse();
      clip.AddPath(path1, ClipperLib.PolyType.ptSubject, true);
      size += Math.sqrt(Math.abs(ClipperLib.Clipper.Area(path1))) / S / seen.length;
      tiles.push(`<path d="${ring(scr)}" fill="${c}" stroke="${c}"/>`);
    }
    clip.Execute(ClipperLib.ClipType.ctUnion, res, ClipperLib.PolyFillType.pftNonZero, ClipperLib.PolyFillType.pftNonZero);
    const outline = def(`<clipPath id="ID"><path d="${res.map(r => ring(r.map(p => [p.X / S, p.Y / S]))).join('')}"/></clipPath>`, 'c'), blur = def(`<filter id="ID"><feGaussianBlur stdDeviation="${f1(size * 0.62)}"/></filter>`, 'f');
    out.push(`<g clip-path="${outline}"><g stroke-width="${f1(size)}">${tiles.join('')}</g><g filter="${blur}" stroke-width="1">${tiles.join('')}</g></g>`);
  };

  /** Lumina glass: the far walls show through, the near walls hold the light, and every edge is a bright line. */
  const drawCrystal = (s, out) => {
    const plain = { ...s, mat: { ...s.mat, crystal: false } }, flip = (n) => [-n[0], -n[1], -n[2]], edges = [];
    if (s.sphere) {
      drawBall({ ...plain, mat: { ...plain.mat, gloss: 0.25 } }, out);
      const { c, r } = s.sphere, o = P(c), R = r * cam.scale(c), spot = (x, y, w, col, a) => `<circle cx="${f1(o[0])}" cy="${f1(o[1])}" r="${f1(R)}" fill="${def(`<radialGradient id="ID" gradientUnits="userSpaceOnUse" cx="${f1(o[0] + x * R)}" cy="${f1(o[1] + y * R)}" r="${f1(w * R)}"><stop offset="0" stop-color="${col}" stop-opacity="${a}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>`, 'r')}"/>`;
      out.push(spot(0.34, 0.52, 0.75, '#a5f3fc', 0.75), spot(0.5, 0.66, 0.3, '#f0fdff', 0.8));
      out.push(`<ellipse cx="${f1(o[0] - 0.36 * R)}" cy="${f1(o[1] - 0.52 * R)}" rx="${f1(0.3 * R)}" ry="${f1(0.15 * R)}" transform="rotate(-34 ${f1(o[0] - 0.36 * R)} ${f1(o[1] - 0.52 * R)})" fill="#fff" opacity=".7"/>`);
      out.push(`<circle cx="${f1(o[0])}" cy="${f1(o[1])}" r="${f1(R - 0.8)}" fill="none" stroke="#e0f7ff" stroke-opacity=".6" stroke-width="1.6"/>`);
      return;
    }
    const far = [], near = [], shine = [], way = unit([KEY[0] * 1.1 + unit(sub(cam.eye, [0, 0, 0]))[0], 0, KEY[2] * 0.4 + unit(sub(cam.eye, [0, 0, 0]))[2]]);
    /** The window's reflection down a round wall. */
    const streak = (qs) => {
      if (qs.length < 8 || Math.hypot(...sub(qs[0].p[0], qs[0].p[3])) < 0.2) return;
      for (const [lo, hi, a] of [[0.06, 0.3, 0.42], [0.36, 0.42, 0.3]]) {
        const hit = qs.filter(q => { const n = unit([q.n[0], 0, q.n[2]]), t = Math.asin(Math.max(-1, Math.min(1, n[2] * way[0] - n[0] * way[2]))); return dot(n, way) > 0 && t > lo && t < hi; });
        if (hit.length) shine.push(path(ring([...hit.map(q => q.p[0]), hit.at(-1).p[1], hit.at(-1).p[2], ...hit.map(q => q.p[3]).reverse()].map(P)), '#fff', ` opacity="${a}"`));
      }
    };
    for (const f of s.faces) {
      const qs = f.kind === 'cap' ? null : f.quads, back = { ...plain, mat: { ...plain.mat, deep: true } };
      if (!qs) { if (sees(f.p[0], f.n)) drawFlat(plain, f, near); else drawFlat(back, { ...f, n: flip(f.n) }, far); if (f.p.length > 3) edges.push([f.p, sees(f.p[0], f.n)]); continue; }
      if (f.kind === 'side') { if (!f.bevel) edges.push([f.p, sees(f.p[0], f.n)]); if (sees(f.p[0], f.n)) drawFlat(plain, f, near); else drawFlat(back, { ...f, n: flip(f.n), holes: [] }, far); continue; }
      const b = qs.filter(q => !sees(q.p[0], q.n)).map(q => ({ ...q, n: flip(q.n), n0: q.n0 && flip(q.n0), n1: q.n1 && flip(q.n1), corner: undefined }));
      const n = qs.filter(q => sees(q.p[0], q.n));
      if (b.length) drawPatch(back, b, far);
      if (n.length) { if (f.kind === 'band' && n.length > 2) drawBand(plain, f, near); else drawPatch(plain, n, near); streak(n); }
    }
    out.push(`<g opacity=".95">${far.join('')}</g><g opacity="${s.mat.solid ?? 0.66}">${near.join('')}</g>${shine.join('')}`);
    for (const [p, front] of edges) out.push(`<path d="${ring(p.map(P))}" fill="none" stroke="#e6fbff" stroke-width="${front ? 2.2 : 1.1}" stroke-opacity="${front ? 0.9 : 0.35}"/>`);
  };

  const drawBall = (s, out) => {
    const { c, r } = s.sphere, o = P(c), R = r * cam.scale(c), v = unit(sub(cam.eye, c)), side = unit(cross([0, 1, 0], v)), up = cross(v, side);
    mark([[o[0] - R, o[1] - R], [o[0] + R, o[1] + R]]);
    // Light on a ball is round about the point that faces the lamp, so rings of one gradient hold it.
    const l = unit(add(KEY, v, 0.9)), fx = dot(l, side), fy = -dot(l, up), stops = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10, at2 = [fx + (-fx * 1.0 / Math.hypot(fx, fy) - fx) * t, fy + (-fy * 1.0 / Math.hypot(fx, fy) - fy) * t], z = Math.sqrt(Math.max(0, 1 - at2[0] ** 2 - at2[1] ** 2));
      const n = unit(add(add([v[0] * z, v[1] * z, v[2] * z], side, at2[0]), up, -at2[1]));
      stops.push(`<stop offset="${t}" stop-color="${hex(shade(s.mat, add(c, n, r), n, cam.eye))}"/>`);
    }
    out.push(`<circle cx="${f1(o[0])}" cy="${f1(o[1])}" r="${f1(R)}" fill="${def(`<radialGradient id="ID" gradientUnits="userSpaceOnUse" cx="${f1(o[0])}" cy="${f1(o[1])}" r="${f1(R * 1.02)}" fx="${f1(o[0] + fx * R)}" fy="${f1(o[1] + fy * R)}">${stops.join('')}</radialGradient>`, 'r')}"/>`);
  };

  const drawHose = (s, out) => {
    const pts = s.hose.pts.map(P), w = s.hose.r * 2 * cam.scale(mean(s.hose.pts)), d = smooth(pts), c = mean(s.hose.pts);
    mark(pts);
    const n = unit(add([0, 1, 0], sub(cam.eye, c), 0.12)), dark = hex(shade(s.mat, c, unit([0, -0.6, 0.8]), cam.eye)), mid = hex(shade(s.mat, c, unit(sub(cam.eye, c)), cam.eye)), hi = hex(shade(s.mat, c, n, cam.eye));
    out.push(`<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="${dark}" stroke-width="${f1(w)}"/><path d="${d}" stroke="${mid}" stroke-width="${f1(w * 0.76)}" transform="translate(${f1(-w * 0.06)} ${f1(-w * 0.1)})"/><path d="${d}" stroke="${hi}" stroke-width="${f1(w * 0.22)}" transform="translate(${f1(-w * 0.1)} ${f1(-w * 0.22)})"/></g>`);
  };
  const smooth = (p) => { let d = `M${f1(p[0][0])} ${f1(p[0][1])}`; for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] ?? p[i], b = p[i], c = p[i + 1], e = p[i + 2] ?? c; d += `C${[b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, c[0], c[1]].map(f1).join(' ')}`; } return d; };

  const { moves, css } = motion ? animate(model, motion, cam) : { moves: solids.map(() => ''), css: '' };
  const drawn = [];
  for (const s of order(solids, cam)) {
    const out = [];
    if (s.mat.crystal) drawCrystal(s, out);
    else if (s.sphere) drawBall(s, out);
    else if (s.hose) drawHose(s, out);
    else {
      // Curved and side walls first, then the bevels and ends that lie over them.
      const far = (f) => -cam.depth(mean(f.kind === 'cap' ? f.p : f.quads.filter(q => sees(q.p[0], q.n)).map(q => mean(q.p)).concat(f.quads.length ? [] : [f.p[0]]).concat([mean(f.quads[0].p)]).slice(0, 40)));
      const list = s.convex === false ? [...s.faces].sort((a, b) => far(a) - far(b)) : s.faces;
      const caps = s.convex === false ? [] : list.filter(f => f.kind === 'cap'), rest = s.convex === false ? list : list.filter(f => f.kind !== 'cap');
      const tiles = [];
      for (const f of [...rest, ...caps]) {
        if (f.kind === 'band') drawBand(s, f, out);
        else if (f.kind === 'patch') tiles.push(...f.quads);
        else if (f.kind === 'side') drawFlat(s, { n: f.n, p: f.p, holes: [] }, out);
        else drawFlat(s, f, out);
      }
      if (tiles.length) drawPatch(s, tiles, out);
    }
    if (out.length) { const move = moves[s.id]; if (drawn.at(-1)?.part === s.part && drawn.at(-1).move === move) drawn.at(-1).out.push(...out); else drawn.push({ part: s.part, move, out }); }
  }

  let floor = '';
  if (ground) {
    const dark = shadowOn([0, 0, 0], [0, 1, 0], solids, null, null), d = dark.map(p => ring(p.map(P))).join('');
    dark.forEach(p => mark(p.map(P).map(([x, y]) => [x, y])));
    defs.push('<filter id="soft" x="-10%" y="-20%" width="120%" height="140%"><feGaussianBlur stdDeviation="5"/></filter>');
    floor = `<path data-part="shadow" d="${d}" fill="#020617" fill-rule="nonzero" opacity=".5" filter="url(#soft)"/>`;
  }
  if (css) for (let k = 0; k < motion.frames; k += 2) mark(motion.build(k / motion.frames).solids.flatMap(vertsOf).map(P)); // room to move in
  const W = Math.ceil(x1 - x0 + pad * 2), H = Math.ceil(y1 - y0 + pad * 2);
  const write = (moving) => {
  const body = drawn.map(g => `<g data-part="${g.part}"${moving && g.move ? ` class="${g.move}"` : ''}>${g.out.join('')}</g>`).join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f1(x0 - pad)} ${f1(y0 - pad)} ${W} ${H}">${title ? `<title>${title}</title>` : ''}${moving ? css : ''}<defs>${defs.join('')}</defs>\n${floor}\n<g stroke-width=".5" stroke-linejoin="round">${body}</g>\n</svg>\n`;
  };
  return { width: W, height: H, svg: write(false), moving: css && write(true) };
}

/**
 * Movement. The model is built again at each moment; every piece that moved did so by sliding and turning in the side
 * plane (x, y), and that is carried to the screen by the camera's own slant there. So the drawing keeps its light and
 * detail, joints stay joined, and a moving picture is only a few KB larger than a still one. The movement rests when the
 * device asks for less motion.
 */
function animate(model, { seconds, frames, build }, cam) {
  const rest = model.solids, count = rest.length, paths = rest.map(() => []);
  for (let k = 0; k <= frames; k++) {
    const now = build(k === frames ? 0 : k / frames).solids;
    if (now.length !== count) throw new Error('the moving model gains or loses pieces, so they cannot be matched');
    rest.forEach((s, i) => {
      const a = vertsOf(s), b = vertsOf(now[i]);
      let far = 1; for (let j = 1; j < a.length; j++) if (Math.hypot(a[j][0] - a[0][0], a[j][1] - a[0][1]) > Math.hypot(a[far][0] - a[0][0], a[far][1] - a[0][1])) far = j;
      const turn = Math.atan2(b[far][1] - b[0][1], b[far][0] - b[0][0]) - Math.atan2(a[far][1] - a[0][1], a[far][0] - a[0][0]), c = Math.cos(turn), n = Math.sin(turn);
      paths[i].push([c, n, b[0][0] - (c * a[0][0] - n * a[0][1]), b[0][1] - (n * a[0][0] + c * a[0][1]), turn]);
    });
  }
  const still = (p) => p.every(m => Math.abs(m[4]) < 1e-5 && Math.hypot(m[2], m[3]) < 1e-4);
  const moving = rest.filter((_, i) => !still(paths[i]));
  if (!moving.length) return { moves: rest.map(() => ''), css: '' };
  // The camera's slant, read at the middle of what moves: screen = o + X * x + Y * y.
  const c = mean(moving.flatMap(vertsOf)), e = 0.5, d = (v) => { const p = cam.project(add(c, v, e)), q = cam.project(add(c, v, -e)); return [(p[0] - q[0]) / (2 * e), (p[1] - q[1]) / (2 * e)]; };
  const frame = (z) => { const X = d([1, 0, 0]), Y = d([0, 1, 0]), o0 = cam.project([c[0], c[1], z]), o = [o0[0] - X[0] * c[0] - Y[0] * c[1], o0[1] - X[1] * c[0] - Y[1] * c[1]]; return { X, Y, o, det: X[0] * Y[1] - X[1] * Y[0] }; };
  const F = frame(c[2]);
  const onScreen = ([co, si, tx, ty]) => {
    // A * M * A^-1, with A the slant and M the movement.
    const { X, Y, o, det } = F, inv = [Y[1] / det, -X[1] / det, -Y[0] / det, X[0] / det];
    const a = X[0] * co + Y[0] * si, b = X[1] * co + Y[1] * si, g = -X[0] * si + Y[0] * co, h = -X[1] * si + Y[1] * co;
    const m = [a * inv[0] + g * inv[1], b * inv[0] + h * inv[1], a * inv[2] + g * inv[3], b * inv[2] + h * inv[3]];
    const e0 = X[0] * tx + Y[0] * ty + o[0], f0 = X[1] * tx + Y[1] * ty + o[1];
    return [...m.map(v => +v.toFixed(5)), +(e0 - m[0] * o[0] - m[2] * o[1]).toFixed(2), +(f0 - m[1] * o[0] - m[3] * o[1]).toFixed(2)];
  };
  const names = new Map(), rules = [];
  const moves = rest.map((_, i) => {
    if (still(paths[i])) return '';
    const key = paths[i].map(m => m.map(v => v.toFixed(3)).join()).join(';');
    if (!names.has(key)) {
      const name = 'm' + names.size;
      names.set(key, name);
      rules.push(`@keyframes ${name}{${paths[i].map((m, k) => `${+((k / frames) * 100).toFixed(2)}%{transform:matrix(${onScreen(m).join()})}`).join('')}}.${name}{animation-name:${name}}`);
    }
    return names.get(key);
  });
  const list = [...names.values()].map(n => '.' + n).join();
  return { moves, css: `<style>${list}{animation:${seconds}s linear infinite}${rules.join('')}@media (prefers-reduced-motion:reduce){${list}{animation:none}}</style>` };
}
