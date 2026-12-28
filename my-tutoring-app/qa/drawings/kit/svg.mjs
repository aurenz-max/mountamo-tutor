/**
 * Draws a model as SVG. Every shape, shade and shadow is worked out from the model: perspective, one light, shadows that
 * pieces cast on each other, reflections on paint and steel. Output is plain paths and gradients, sharp at any size.
 */
import ClipperLib from 'clipper-lib';
import { KEY, hex as dayHex, shade as lightOn, stand } from './light.mjs';
import { fillAt, halo, lineOf } from './night.mjs';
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

/** Does piece a say it lies over b? `over` is one tag or a list of them. */
const lies = (a, b) => !!b.tag && (Array.isArray(a.over) ? a.over.includes(b.tag) : a.over === b.tag);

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

/** Paint order, far to near. `among(k)`: every piece as it stands at frame k; two travelling pieces are compared where both are seen. */
export function order(every, cam, among) {
  const solids = every.filter(s => s.host === undefined);
  const outlineOf = (s) => {
    if (s.outline) return s.outline;
    const pts = vertsOf(s).map(cam.project);
    if (s.hose) { const w = s.hose.r * cam.scale(s.hose.pts[0]); return (s.outline = hull(pts.flatMap(p => [[p[0] - w, p[1] - w], [p[0] + w, p[1] + w], [p[0] - w, p[1] + w], [p[0] + w, p[1] - w]]))); }
    return (s.outline = hull(pts));
  };
  const midOf = (s) => s.far ??= vertsOf(s).reduce((a, p) => a + cam.depth(p), 0) / vertsOf(s).length;
  const over = solids.map(() => []); // over[i]: pieces that must be painted before i
  for (let i = 0; i < solids.length; i++) for (let j = i + 1; j < solids.length; j++) {
    let a = solids[i], b = solids[j];
    if (a.span && b.span) {
      const from = Math.max(a.span[0], b.span[0]), to = Math.min(a.span[1], b.span[1]);
      if (from >= to) continue; // never seen together
      const k = (from + to) >> 1;
      if (k !== a.span[2]) a = among(k)[a.id];
      if (k !== b.span[2]) b = among(k)[b.id];
    }
    if (outlineOf(a).length < 3 || outlineOf(b).length < 3 || !overlap(outlineOf(a), outlineOf(b))) continue;
    let side = inFront(a, b, cam.eye), sure = side !== 0;
    if (lies(a, b)) { side = 1; sure = true; }
    if (lies(b, a)) { side = -1; sure = true; }
    if (!side) side = midOf(a) < midOf(b) ? 1 : -1;
    (side > 0 ? over[i] : over[j]).push({ s: side > 0 ? j : i, sure });
  }
  const near = solids.map(s => ({ mid: midOf(s) }));
  const state = solids.map(() => 0), out = [], start = solids.map((_, i) => i).sort((a, b) => near[b].mid - near[a].mid);
  const visit = (i) => {
    if (state[i]) return;
    state[i] = 1;
    for (const o of over[i].sort((a, b) => b.sure - a.sure || near[b.s].mid - near[a.s].mid)) if (!state[o.s]) visit(o.s);
    state[i] = 2;
    out.push(solids[i]);
  };
  start.forEach(visit);
  // A piece fixed to a host goes straight after it: after the last drawing of the host that is seen in the same frames.
  const together = (a, b) => !a.span || !b.span || (a.span[0] < b.span[1] && b.span[0] < a.span[1]), after = new Map();
  for (const s of every) if (s.host !== undefined) {
    const host = out.findLast(o => o.id === s.host && together(o, s));
    after.has(host) ? after.get(host).push(s) : after.set(host, [s]);
  }
  return out.flatMap(o => [o, ...(after.get(o) ?? [])]);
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

/** The shell in a look inside: a thin pale line, and a fill that lets what is behind it through. */
const GHOST = { line: '#93a9c9', fill: '#1b2b46', solid: 0.5 };

// ── Drawing ──────────────────────────────────────────────────────────────────

const f1 = (x) => { const s = x.toFixed(1); return s.endsWith('.0') ? s.slice(0, -2) : s; };
const ring = (pts) => 'M' + pts.map(p => `${f1(p[0])} ${f1(p[1])}`).join('L') + 'Z';

/** Is time x inside [a, b], which may run past the end? */
const shown = ([a, b], x) => (a < b ? x >= a && x < b : x >= a || x < b);

/** `model.time`: the moment of the movement a still picture shows. */
export function drawSvg(model, cam, { motion, ...how } = {}) {
  stand(model.solids.flatMap(vertsOf));
  const now = model.solids.filter(s => s.blink !== 1 && (!s.when || shown(s.when, model.time ?? 0)));
  const still = paintAll({ still: now }, cam, how);
  const moving = motion && paintAll(film(motion, cam), cam, how);
  return { ...still, moving };
}

/**
 * `still`: pieces that do not travel. `passing`: for a film, the travelling pieces, once for each `span` of frames that one drawing of
 * them lasts. `among(k)` gives every piece as it stands at frame k, for light and shade.
 * `cls`: the CSS class that carries a piece. `floors`: shadows that travel over the ground.
 */
function paintAll({ still, passing = [], among, floors = [], css = '', reachOf = [] }, cam, { pad = 14, ground = true, title, night = false } = {}) {
  if (night) ground = false; // nothing stands on the night
  /** The daylight colours of the piece being drawn, which give the hue of its line. */
  let tones = [];
  const hex = night ? (rgb) => { const day = dayHex(rgb); tones.push(day); return fillAt(day, rgb.edge); } : dayHex;
  const defs = [], seen = new Map(), P = cam.project, everything = [...still, ...passing];
  let low = Infinity, high = -Infinity;
  for (const s of everything) for (const p of vertsOf(s)) { if (p[1] < low) low = p[1]; if (p[1] > high) high = p[1]; }
  const reach = (high - low) * 0.28;
  // Light and shade are read among the pieces that stand together at that moment.
  const world = (list) => { const solids = list.filter(s => !s.loose && !s.ghost); return { solids, air: rays(solids) }; }, alone = world(still), worlds = new Map();
  const worldAt = (k) => { if (!worlds.has(k)) worlds.set(k, world(among(k))); return worlds.get(k); };
  let { solids, air } = alone;
  const shade = (mat, p, n, eye, more) => lightOn(mat, p, n, eye, { open: 0.22 + 0.78 * air.open(p, n, reach) ** 1.15, ...more });
  /** Is every one of these spots behind something? Then the child never sees it, and it is left out. */
  const behind = (p, among, s) => { const d = sub(p, cam.eye), l = Math.hypot(...d); return among.blocked(cam.eye, unit(d), l - 0.02, s); };
  const hidden = (spots, s) => {
    if (s.loop || s.blink !== undefined) return false;
    if (!s.span) return spots.every(p => behind(p, air, s));
    // Something that travels, or stands behind what travels, is looked for at the start, middle and end of its time.
    const [from, to, d] = s.span, at0 = basis(vertsOf(s), pose(s));
    return [d, from, to].every(k => {
      const there = among(k)[s.id], c = k === d ? null : carry(at0, basis(vertsOf(there), pose(s)));
      return spots.every(p => behind(c ? [0, 1, 2].map(i => c[i * 3] * p[0] + c[i * 3 + 1] * p[1] + c[i * 3 + 2] * p[2] + c[9 + i]) : p, worldAt(k).air, there));
    });
  };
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
    if (w * h > 60 && dot(f.n, KEY) > 0.03 && !s.mat.glow && !s.unshaded) {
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
    const outline = def(`<clipPath id="ID"><path d="${res.map(r => ring(r.map(p => [p.X / S, p.Y / S]))).join('')}"/></clipPath>`, 'c'), blur = def(`<filter id="ID"><feGaussianBlur stdDeviation="${f1(size * (night ? 1 : 0.62))}"/></filter>`, 'f');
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

  /** The shape of a piece on the page, in hundredths of a unit. */
  const shapeOf = (s) => {
    const clip = new ClipperLib.Clipper(), res = new ClipperLib.Paths(), S = 100, { ptSubject } = ClipperLib.PolyType, { pftNonZero } = ClipperLib.PolyFillType, put = (pts) => { const l = pts.map(P).map(p => ({ X: Math.round(p[0] * S), Y: Math.round(p[1] * S) })); if (!ClipperLib.Clipper.Orientation(l)) l.reverse(); clip.AddPath(l, ptSubject, true); };
    for (const f of s.faces) {
      if (f.kind === 'cap' && f.holes.length) { // a window in a wall shows as one
        if (!sees(f.p[0], f.n)) continue;
        const cut = new ClipperLib.Clipper(), left = new ClipperLib.Paths(), flat = (pts) => pts.map(P).map(p => ({ X: Math.round(p[0] * S), Y: Math.round(p[1] * S) }));
        cut.AddPath(flat(f.p), ptSubject, true); f.holes.forEach(h => cut.AddPath(flat(h), ClipperLib.PolyType.ptClip, true));
        cut.Execute(ClipperLib.ClipType.ctDifference, left, pftNonZero, pftNonZero); clip.AddPaths(left, ptSubject, true);
      } else if (f.kind === 'cap' || f.kind === 'side') { if (sees(f.p[0], f.n)) put(f.p); } else for (const q of f.quads) if (sees(q.p[0], q.n)) put(q.p);
    }
    clip.Execute(ClipperLib.ClipType.ctUnion, res, pftNonZero, pftNonZero);
    return res;
  };
  const halos = [];
  /** The bright line round a piece, and its share of the light round the whole thing. Small pieces get a finer line, and the smallest none. */
  const drawLine = (s, out) => {
    const line = (d, c, w, big) => {
      const id = def(`<path id="ID" fill="none" d="${d}"/>`, 'p').slice(5, -1);
      if (big) halos.push(`<g${s.cls ? ` class="${s.cls}"` : ''}>${halo(id, c)}</g>`);
      out.push(`<use href="#${id}" stroke="${c}" stroke-width="${f1(w)}"/>`);
    };
    const wide = (size) => (s.ghost ? 1 : Math.min(2.4, 0.5 + size * 0.016)), c = s.ghost ? GHOST.line : lineOf(tones);
    if (s.hose) return;
    if (s.ghost && s.sphere) return;
    if (s.sphere) { const o = P(s.sphere.c), r = s.sphere.r * cam.scale(s.sphere.c), w = wide(r * 2); if (r > 3) line(`M${f1(o[0] - r)} ${f1(o[1])}a${f1(r)} ${f1(r)} 0 1 0 ${f1(r * 2)} 0a${f1(r)} ${f1(r)} 0 1 0 ${f1(-r * 2)} 0Z`, c, w, r > 20); return; }
    const S = 100, res = shapeOf(s);
    const rings = ClipperLib.Clipper.CleanPolygons(res, S * (passing.length ? 0.5 : 0.25)).filter(r => r.length > 2 && Math.abs(ClipperLib.Clipper.Area(r)) > 12 * S * S);
    if (!rings.length) return;
    const xs = rings.flat().map(p => p.X / S), ys = rings.flat().map(p => p.Y / S), size = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    if (s.ghost) out.push(path(rings.map(r => ring(r.map(p => [p.X / S, p.Y / S]))).join(''), GHOST.fill, ` fill-opacity="${GHOST.solid}"`));
    if (size > (passing.length ? 12 : 7)) line(rings.map(r => ring(r.map(p => [p.X / S, p.Y / S]))).join(''), c, wide(size), !s.ghost && size > (passing.length ? 90 : 45));
  };

  /**
   * What the child sees of each named part of a view (`s.name`, set by views.mjs), as one outline: a place to touch and to light.
   * A piece in front takes its shape away from the parts behind it.
   */
  const areasOf = (pieces) => {
    const S = 100, { ctUnion, ctDifference } = ClipperLib.ClipType, { ptSubject, ptClip } = ClipperLib.PolyType, { pftNonZero } = ClipperLib.PolyFillType, seenOf = new Map(), Area = ClipperLib.Clipper.Area;
    const mix = (how, a, b) => { const c = new ClipperLib.Clipper(), r = new ClipperLib.Paths(); c.AddPaths(a, ptSubject, true); c.AddPaths(b, ptClip, true); c.Execute(how, r, pftNonZero, pftNonZero); return r; };
    const wide = (path, w, open) => { const o = new ClipperLib.ClipperOffset(2, 20), r = new ClipperLib.Paths(); o[open ? 'AddPath' : 'AddPaths'](path, ClipperLib.JoinType.jtRound, open ? ClipperLib.EndType.etOpenRound : ClipperLib.EndType.etClosedPolygon); o.Execute(r, w * S); return r; };
    const flat = (pts) => pts.map(p => ({ X: Math.round(p[0] * S), Y: Math.round(p[1] * S) }));
    /** The same outline with only the points it needs to stay within `off` of where it was. */
    const fewer = (r, off) => {
      const keep = (a, b) => { const p = r[a], q = r[b % r.length], l = Math.hypot(q.X - p.X, q.Y - p.Y); let far = off, at = -1; for (let i = a + 1; i < b; i++) { const o = l ? Math.abs((q.X - p.X) * (p.Y - r[i].Y) - (p.X - r[i].X) * (q.Y - p.Y)) / l : Math.hypot(r[i].X - p.X, r[i].Y - p.Y); if (o > far) { far = o; at = i; } } return at < 0 ? [p] : [...keep(a, at), ...keep(at, b)]; };
      const half = r.length >> 1;
      return r.length < 5 ? r : [...keep(0, half), ...keep(half, r.length)];
    };
    for (const s of pieces) {
      if (s.ghost || (s.mat.clear && !s.name)) continue;
      let shape;
      if (s.hose) shape = wide(flat(s.hose.pts.map(P)), Math.max(1, s.hose.r * cam.scale(mean(s.hose.pts))), true);
      else if (s.sphere) { const o = P(s.sphere.c), r = s.sphere.r * cam.scale(s.sphere.c); shape = [flat(Array.from({ length: 32 }, (_, i) => [o[0] + r * Math.cos(i / 16 * Math.PI), o[1] + r * Math.sin(i / 16 * Math.PI)]))]; }
      else shape = shapeOf(s);
      if (!shape.length) continue;
      for (const [name, seen] of seenOf) if (name !== s.name) seenOf.set(name, mix(ctDifference, seen, shape));
      if (s.name) seenOf.set(s.name, mix(ctUnion, seenOf.get(s.name) ?? [], shape));
    }
    return [...seenOf].map(([name, seen]) => {
      // Hairline gaps between the pieces of one part close up, and specks go.
      const whole = wide(wide(seen, 1.2), -1.2), rings = whole.map(r => fewer(r, 0.45 * S)).filter(r => r.length > 2 && Math.abs(Area(r)) > 40 * S * S);
      return { name, d: rings.map(r => `M${r.map(p => `${f1(p.X / S)} ${f1(p.Y / S)}`).join('L')}Z`).join('') };
    });
  };

  const drawn = [], uses = new Map();
  const turnedWorlds = new Map();
  const inOrder = order(everything, cam, among).flatMap(s => (s.turned ? [s, s.turned] : [s]));
  // The faint shell of a look inside goes under what it holds.
  for (const s of [...inOrder.filter(s => s.ghost), ...inOrder.filter(s => !s.ghost)]) {
    if (s.stands && !turnedWorlds.has(s.stands)) turnedWorlds.set(s.stands, world(s.stands));
    ({ solids, air } = s.stands ? turnedWorlds.get(s.stands) : s.span ? worldAt(s.span[2]) : alone);
    const out = [];
    tones = [];
    if (s.ghost) { drawLine(s, out); if (s.faces.length) mark(vertsOf(s).map(P)); }
    else if (s.mat.crystal) drawCrystal(s, out);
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
    if (night && out.length && tones.length && !s.mat.crystal) drawLine(s, out);
    if (!out.length) continue;
    // A bolt head on a wheel's face looks the same all the way round, so one drawing does.
    const colours = out.join('').match(/#[0-9a-f]{6}|url/g)?.join() ?? '';
    if (s.stands && colours === s.before.colours && !colours.includes('url')) continue;
    if (s.turned) s.colours = colours;
    // What looks the same at several moments is written once.
    const own = s.span ? out.join('') : '';
    if (own.length > 160) { const n = uses.get(own); if (n) { n.count++; out.splice(0, out.length, n); } else { const u = { id: `u${uses.size.toString(36)}`, body: own, count: 1 }; uses.set(own, u); out.splice(0, out.length, u); } }
    const last = drawn.at(-1), cls = s.cls ?? '';
    if (last?.part === s.part && last.cls === cls) last.out.push(...out); else drawn.push({ part: s.part, cls, out });
  }

  let floor = '';
  if (ground) {
    const outline = (list) => { const dark = shadowOn([0, 0, 0], [0, 1, 0], list, null, null); dark.forEach(p => mark(p.map(P))); return dark.map(p => ring(p.map(P))).join(''); };
    const paths = [`<path d="${outline(still)}"/>`, ...floors.map(f => { const d = outline(f.solids); return d && `<path class="${f.cls}" d="${d}"/>`; })];
    defs.push('<filter id="soft" x="-10%" y="-20%" width="120%" height="140%"><feGaussianBlur stdDeviation="5"/></filter>');
    floor = `<g data-part="shadow" fill="#020617" fill-rule="nonzero" opacity=".5" filter="url(#soft)">${paths.join('')}</g>`;
  }
  mark(reachOf); // room to move in
  const W = Math.ceil(x1 - x0 + pad * 2), H = Math.ceil(y1 - y0 + pad * 2);
  const body = drawn.map(g => `<g data-part="${g.part}"${g.cls ? ` class="${g.cls}"` : ''}>${g.out.map(o => (typeof o === 'string' ? o : o.count === 1 ? o.body : `<use href="#${o.id}"/>`)).join('')}</g>`).join('\n');
  for (const u of uses.values()) if (u.count > 1) defs.push(`<g id="${u.id}">${u.body}</g>`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg"${css ? ' id="still"' : ''} viewBox="${f1(x0 - pad)} ${f1(y0 - pad)} ${W} ${H}">${title ? `<title>${title}</title>` : ''}${css}<defs>${defs.join('')}</defs>\n${floor}\n<g stroke-width=".5" stroke-linejoin="round">${halos.length ? `<g data-part="halo">${halos.join('')}</g>` : ''}${body}</g>\n</svg>\n`;
  return { width: W, height: H, svg, ...(inOrder.some(s => s.name) ? { areas: areasOf(inOrder) } : {}) };
}

/** Where a piece is and which way it faces, as three points that move with it. */
const pose = (s) => {
  if (s.mark) return s.mark;
  const v = vertsOf(s), o = v[0];
  let a = v[1], b = v[2], best = -1;
  for (const p of v) if (Math.hypot(...sub(p, o)) > Math.hypot(...sub(a, o)) + 1e-9) a = p;
  const ia = v.indexOf(a), u = unit(sub(a, o));
  let ib = 1;
  v.forEach((p, i) => { const h = Math.hypot(...cross(u, sub(p, o))); if (h > best + 1e-9) { best = h; ib = i; } });
  return (s.mark = [0, ia, ib]);
};
const basis = (v, [i, j, k]) => { const x = unit(sub(v[j], v[i])), z = unit(cross(x, sub(v[k], v[i]))); return { o: v[i], x, y: cross(z, x), z }; };
/** The turn and slide from one place to another, as 12 numbers. */
function carry(a, b) {
  const r = [0, 1, 2].map(i => [0, 1, 2].map(j => a.x[j] * b.x[i] + a.y[j] * b.y[i] + a.z[j] * b.z[i]));
  return [...r.flat(), ...[0, 1, 2].map(i => b.o[i] - dot(r[i], a.o))];
}
/** The flat slide, turn and stretch that best takes one set of screen points to another, and how far off it is at worst. */
function fit(from, to, even = false) {
  const c = (l) => [l.reduce((s, p) => s + p[0], 0) / l.length, l.reduce((s, p) => s + p[1], 0) / l.length], p0 = c(from), q0 = c(to);
  let xx = 0, xy = 0, yy = 0, ax = 0, ay = 0, bx = 0, by = 0;
  from.forEach((p, i) => { const x = p[0] - p0[0], y = p[1] - p0[1], u = to[i][0] - q0[0], v = to[i][1] - q0[1]; xx += x * x; xy += x * y; yy += y * y; ax += u * x; ay += u * y; bx += v * x; by += v * y; });
  // A thin bar says little about its own width, so a plain turn is mixed in.
  // `even`: and its change in size, so a bar that shrinks gets thinner too.
  const w = Math.atan2(bx - ay, ax + by), k = (xx + yy) * 0.002 + 1e-6, z = k * (even ? Math.hypot(bx - ay, ax + by) / (xx + yy || 1) : 1), cw = Math.cos(w) * z, sw = Math.sin(w) * z;
  xx += k; yy += k; ax += cw; ay -= sw; bx += sw; by += cw;
  const det = xx * yy - xy * xy, a = (ax * yy - ay * xy) / det, g = (ay * xx - ax * xy) / det, b = (bx * yy - by * xy) / det, h = (by * xx - bx * xy) / det;
  const e = q0[0] - a * p0[0] - g * p0[1], f = q0[1] - b * p0[0] - h * p0[1];
  const off = Math.max(...from.map((p, i) => Math.hypot(a * p[0] + g * p[1] + e - to[i][0], b * p[0] + h * p[1] + f - to[i][1])));
  return { m: [a, b, g, h].map(v => +v.toFixed(5)).concat(+e.toFixed(2), +f.toFixed(2)), off };
}
const some = (list, n = 160) => (list.length <= n ? list : Array.from({ length: n }, (_, i) => list[Math.floor((i * list.length) / n)]));

/**
 * Movement. The model is built again at every frame. Pieces that travel together are one group; the camera sees where the
 * group's points go, and the nearest flat slide, turn and stretch carries its drawing there. When the group has turned so
 * far that its light or its visible sides would be wrong, it is drawn afresh and the new drawing takes over. So a thing may
 * turn any way in space, with true light, and most of a moving picture is still drawn only once.
 *
 * A piece with `loop: n` repeats a short movement n times (track shoes, sleepers, wheel bolts) and may end where the next one
 * began. It is drawn once, or twice when it turns (its light at the start and at the end). A piece with `when: [a, b]` is there only from
 * time a to time b (0..1; past the end when a > b). A `loose` piece (a tumbling stone) shades nothing and may turn further before it is drawn afresh.
 * A piece with `blink: 0` or `1` is a lamp that is lit half the time.
 *
 * `even`: things grow and shrink the same way in every direction, thin bars too.
 * `once`: the thing changes (a seed grows) and stays as it is at the end. There a piece with `when: [a, 1]` stays too.
 */
function film({ seconds, frames, build, turn = 9, slip = 2.2, once = false, even = false }, cam) {
  const at = Array.from({ length: frames + 1 }, (_, k) => build(k / frames).solids), first = at[0], P = cam.project;
  if (at.some(l => l.length !== first.length)) throw new Error('the moving model gains or loses pieces, so they cannot be matched');
  const pct = (k, n = frames) => +((k / n) * 100).toFixed(2);
  const steps = 8, loops = new Map();
  const loopAt = (n, k) => { const key = `${n}/${k}`; if (!loops.has(key)) loops.set(key, build((k / steps) * (1 - 1e-6) / n).solids); return loops.get(key); };
  const rules = [], times = new Map(), cuts = new Set();
  /** A class for what is there only part of the time. */
  const shownIn = ([a, b]) => {
    if (once && b >= 1) b = 2;
    const k = `${a}-${b}`, v = (on) => `{visibility:${on ? 'visible' : 'hidden'}}`;
    if (!times.has(k)) { const n = `w${times.size}`, wrap = a > b; times.set(k, n); rules.push(`@keyframes ${n}{0%${v(shown([a, b], 0))}${pct(Math.min(a, b), 1)}%${v(!wrap)}${b === 2 ? `100%${v(true)}` : `${pct(Math.max(a, b), 1)}%${v(wrap)}100%${v(wrap)}`}}.${n}{animation:${n} ${seconds}s step-end infinite${shown([a, b], 0) ? '' : ';visibility:hidden'}}`); }
    return times.get(k);
  };
  const still = [], groups = [], looped = new Map(), reachOf = [];
  first.forEach((s, i) => {
    const v = vertsOf(s), where = (o) => carry(basis(v, pose(s)), basis(vertsOf(o), s.mark)), key = (list) => list.map(o => (s.hose ? vertsOf(o).flat() : where(o)).map(x => x.toFixed(4)).join()).join(';');
    if (s.loop) { const k = `${s.loop}:${key(Array.from({ length: steps + 1 }, (_, j) => loopAt(s.loop, j)[i]))}`; looped.has(k) ? looped.get(k).push(i) : looped.set(k, [i]); still.push(s); return; }
    const moves = at.some(l => vertsOf(l[i]).some((p, j) => Math.hypot(...sub(p, v[j])) > 1e-4));
    if (!moves && s.when) { s.cls = shownIn(s.when); still.push(s); return; }
    if (!moves) { if (s.blink !== undefined) s.cls = `b${s.blink}`; still.push(s); return; }
    if (s.when) s.when.forEach(x => cuts.add(Math.round(x * frames)));
    // The same way within half a millimetre is one group: rounding must not part a bucket from its teeth.
    const way = at.flatMap(l => (s.hose ? vertsOf(l[i]).flat() : where(l[i]))), when = `${s.when ?? ''}${s.hose ? 'hose' : ''}`;
    const same = groups.find(g => g.when === when && g.way.length === way.length && g.way.every((x, q) => Math.abs(x - way[q]) < 5e-4));
    same ? same.list.push(i) : groups.push({ when, way, list: [i] });
  });

  const angle = (a, b) => Math.acos(Math.max(-1, Math.min(1, (dot(a.x, b.x) + dot(a.y, b.y) + dot(a.z, b.z) - 1) / 2))) * 180 / Math.PI;

  let L = 0;
  for (const [k, list] of looped) {
    const n = +k.split(':')[0], cls = `l${L++}`, pts = (l) => some(list.flatMap(i => vertsOf(l[i]))).map(P), from = pts(first);
    const keys = Array.from({ length: steps + 1 }, (_, j) => { const to = pts(loopAt(n, j)); reachOf.push(...to); return `${pct(j, steps)}%{transform:matrix(${fit(from, to).m.join()})}`; });
    rules.push(`@keyframes ${cls}{${keys.join('')}}.${cls}{animation:${cls} ${+(seconds / n).toFixed(3)}s linear infinite}`);
    for (const i of list) first[i].cls = cls;
    // A piece that turns ends in another light than it began in, and would jump back to the first when the loop starts again.
    // So it is drawn a second time as it stands at the end, and that drawing comes up over the first one as it turns.
    const last = loopAt(n, steps), lead = list[0];
    if (first[lead].hose || angle(basis(vertsOf(first[lead]), pose(first[lead])), basis(vertsOf(last[lead]), pose(first[lead]))) < 3) continue;
    const back = pts(last);
    rules.push(`@keyframes ${cls}e{${Array.from({ length: steps + 1 }, (_, j) => `${pct(j, steps)}%{transform:matrix(${fit(back, pts(loopAt(n, j))).m.join()});opacity:${j / steps}}`).join('')}}.${cls}e{opacity:0;animation:${cls}e ${+(seconds / n).toFixed(3)}s linear infinite}`);
    for (const i of list) first[i].turned = { ...last[i], cls: `${cls}e`, stands: last, before: first[i], outline: undefined };
  }

  const teams = groups.map(({ list }) => ({ list, pts: at.map(l => some(list.flatMap(i => vertsOf(l[i]))).map(P)), way: at.map(l => basis(vertsOf(l[list[0]]), pose(first[list[0]]))) }));
  teams.forEach(t => t.pts.forEach(p => reachOf.push(...p)));
  // A blade seen from its edge has no width to stretch, so while it opens it is only slid along until it is drawn afresh.
  const carried = (a, b) => {
    const { m } = fit(a, b, even);
    if (!once || (Math.max(...m.slice(0, 4).map(Math.abs)) < 1.8 && m[0] * m[3] - m[1] * m[2] > 0.3)) return m;
    const mid = (l) => [0, 1].map(i => l.reduce((s, p) => s + p[i], 0) / l.length), [p, q] = [mid(a), mid(b)];
    return [1, 0, 0, 1, +(q[0] - p[0]).toFixed(2), +(q[1] - p[1]).toFixed(2)];
  };
  const passing = [], floors = [], seenIn = new Map();
  /** The rule that shows a drawing from frame i to frame j. */
  const during = (i, j) => {
    const k = `v${i}_${j}`;
    if (!seenIn.has(k)) { seenIn.set(k, k); rules.push(`@keyframes ${k}{0%{visibility:${i ? 'hidden' : 'visible'}}${i ? `${pct(i)}%{visibility:visible}` : ''}${j < frames ? `${pct(j)}%{visibility:hidden}` : ''}100%{visibility:${j < frames ? 'hidden' : 'visible'}}}`); }
    return `${k} ${seconds}s step-end infinite`;
  };
  teams.forEach((t, g) => {
    const { when: w, loose } = first[t.list[0]], most = loose ? turn * 4 : turn;
    const holds = (i, j) => { const d = (i + j) >> 1; for (let k = i; k <= j; k++) if (angle(t.way[d], t.way[k]) > most || fit(t.pts[d], t.pts[k]).off > slip) return false; return true; };
    for (let i = 0; i < frames;) {
      let j = i + 1;
      while (j < frames && !(w && w.some(x => Math.round(x * frames) === j)) && holds(i, j + 1)) j++;
      const from = i;
      i = j;
      if (w && !shown(w, (from + j) / 2 / frames)) continue;
      const d = (from + j) >> 1, cls = `m${g}_${from}`, whole = j - from === frames;
      const rests = t.pts.slice(from, j + 1).every(l => l.every((p, q) => Math.hypot(p[0] - t.pts[d][q][0], p[1] - t.pts[d][q][1]) < 0.15));
      const carryBy = (name, a, to) => {
        const runs = [];
        if (!rests) { const keys = []; for (let k = from; k <= j; k++) keys.push(`${pct(k)}%{transform:matrix(${carried(a, to(k)).join()})}`); rules.push(`@keyframes ${name}{${keys.join('')}}`); runs.push(`${name} ${seconds}s linear infinite`); }
        if (!whole) runs.push(during(from, j));
        rules.push(`.${name}{${runs.length ? `animation:${runs.join()}` : ''}${from ? ';visibility:hidden' : ''}}`);
      };
      carryBy(cls, t.pts[d], k => t.pts[k]);
      const own = t.list.map(q => ({ ...at[d][q], span: [from, j, d], cls }));
      passing.push(...own);
      if ((loose && !rests) || !own.some(s => !s.noShadow && !s.mat.clear && !s.hose)) continue;
      const onFloor = (l) => some(t.list.flatMap(q => vertsOf(l[q]))).map(v => P(add(v, KEY, -v[1] / KEY[1])));
      carryBy(`${cls}s`, onFloor(at[d]), k => onFloor(at[k]));
      floors.push({ cls: `${cls}s`, solids: own });
    }
  });
  for (const b of [0, 1]) if (still.some(s => s.blink === b)) { rules.push(`@keyframes b${b}{0%{visibility:${b ? 'hidden' : 'visible'}}50%{visibility:${b ? 'visible' : 'hidden'}}100%{visibility:${b ? 'hidden' : 'visible'}}}.b${b}{animation:b${b} .9s step-end infinite}`); }
  const css = `<style>${rules.join('')}@media (prefers-reduced-motion:reduce){g,path{animation:none!important}}#still:target *{animation:none!important}</style>`;
  return { still, passing, among: (k) => at[k], floors, css: rules.length ? (once ? css.replaceAll(' infinite', ' both') : css) : '', reachOf };
}
