/**
 * The parts and inside views (views.mjs) of a living body (flesh.mjs). They share the still drawing's pose, camera and frame.
 * A creature's model.mjs exports the same `views` as a solid model, with two differences:
 *   of: names of tubes and sheets, a RegExp that names match, or a test (name, p, u) => boolean. The first show that fits wins.
 *   inside.build(body): a second Body (bones, a heart, a tummy) that is lit inside a faint shell of the first.
 *   inside.motion: { seconds, frames, build(t, inside), shell(t, body) }: the second Body and the first at every moment, t from 0 to 1.
 * `gain(name, p, u)` may make a spot of a view lighter or darker, for bands and grooves.
 */
import { stand } from './light.mjs';
import { contour, fill, light, toSvg, trace } from './living.mjs';
import { skin } from './flesh.mjs';
import { dot, sub, unit } from './solids.mjs';
import { camera } from './svg.mjs';
import { HUES } from './views.mjs';

const lum = (h) => [0.3, 0.59, 0.11].reduce((s, k, i) => s + k * parseInt(h.slice(1 + i * 2, 3 + i * 2), 16) / 255, 0);
const test = (o) => (typeof o === 'string' ? (n) => n === o : o instanceof RegExp ? (n) => o.test(n) : o);
const finder = (shows) => { const list = shows.map(s => s.of.map(test)); return (name, p, u) => list.findIndex(l => l.some(f => f(name, p, u))); };

/** Keeps, for each part, the spots of it that the child sees: where its name should point, and the outline a finger can touch. */
function spotter(cam, box, count) {
  const seen = Array.from({ length: count }, () => new Map()), [, , W, H] = box, shape = seen.map(() => new Float32Array(W * H).fill(-0.5));
  return {
    /** The outline of part i in the drawing's own frame, which counts half pixels. */
    area: (i) => contour(o => shape[i][o], W, H, 0.6, 2).map(r => 'M' + r.map(q => q.map(v => Math.round(v * 2)).join(' ')).join('L') + 'Z').join(''),
    mark(i, p) { const at = cam.project(p), ox = Math.round(at[0] - box[0] - 0.5), oy = Math.round(at[1] - box[1] - 0.5); if (ox >= 0 && oy >= 0 && ox < W && oy < H) shape[i][ox + oy * W] = 0.5; const q = cam.project(p), x = Math.round((q[0] - box[0]) / 3), y = Math.round((q[1] - box[1]) / 3); seen[i].set(x * 4096 + y, p); },
    /** The spot of part i that is furthest from its edge. */
    middle(i) {
      let ring = seen[i], left = ring;
      while (left.size) { ring = left; left = new Map([...ring].filter(([k]) => [k - 4096, k + 4096, k - 1, k + 1].every(q => ring.has(q)))); }
      const all = [...ring], c = all.reduce((s, [k]) => [s[0] + (k >> 12) / all.length, s[1] + (k & 4095) / all.length], [0, 0]);
      return all.sort(([a], [b]) => Math.hypot((a >> 12) - c[0], (a & 4095) - c[1]) - Math.hypot((b >> 12) - c[0], (b & 4095) - c[1]))[0]?.[1];
    },
  };
}
const areas = (shows, spots) => shows.map((s, i) => ({ name: s.name, d: spots.area(i) }));
const pointed = (shows, spots) => shows.map((s, i) => { const at = s.at ?? spots.middle(i); if (!at) throw new Error(`"${s.name}" cannot be seen in its view`); return { ...s, at }; });

function partsView(spec, body, cam, box, view) {
  const find = finder(view.shows), spots = spotter(cam, box, view.shows.length), top = Math.max(...Object.values(spec.mats).map(m => lum(m.color)));
  // One colour for each part. It keeps a little of its own light and dark, so stripes and spots still show.
  const mats = Object.fromEntries([...new Set([...view.shows.map(s => s.hue), 'slate'])].map(h => [`~${h}`, { color: HUES[h], gloss: 0.3 }])), own = Object.fromEntries(Object.entries(spec.mats).map(([m, M]) => [m, 0.74 + 0.26 * lum(M.color) / top]));
  for (const [m, M] of Object.entries(spec.mats)) mats[`eye ${m}`] = M; // an eye keeps its own colours
  const paint = (name, u, up, side, p, b, upper) => {
    const said = spec.paint(name, u, up, side, p, b, upper), i = find(name, p, u), hue = view.shows[i]?.hue ?? 'slate';
    if (i >= 0) spots.mark(i, p);
    const one = (l) => { const [m, g = 1] = Array.isArray(l) ? l : [l]; return i < 0 && /eye|glint|pupil/.test(name) ? [`eye ${m}`, g] : [`~${hue}`, own[m] * Math.max(0.72, Math.min(1.25, g)) * (view.gain?.(name, p, u) ?? 1)]; };
    return one(Array.isArray(said) && Array.isArray(said[0]) ? said.at(-1) : said); // a mark on the skin is the same part, so only its lightness counts
  };
  const shot = light(body, cam, { ...spec, mats, paint, box, ground: false, fill: 0.45 });
  return { svg: toSvg(trace([shot], { step: 0.04, tol: 0.25, base: 0, box, mats }), box), shows: pointed(view.shows, spots), areas: areas(view.shows, spots) };
}

const SHELL = { line: '#93a9c9', fill: '#1b2b46', glow: '#8fb0dc' };
/** The body as a faint shell: clear where it faces the child, and lighter where it turns away. */
function shell(body, spec, cam, box) {
  const m = skin(body, spec.cell), [bx, by, W, H] = box, P = m.pos, n = m.nv, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), T = m.tri;
  for (let i = 0; i < n; i++) { const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], q = cam.project(p); X[i] = q[0] - bx; Y[i] = q[1] - by; Z[i] = cam.depth(p); }
  const depth = new Float32Array(W * H).fill(1e9), all = new Float32Array(W * H);
  let turn = new Float32Array(W * H);
  for (let t = 0; t < m.nt; t++) { const [i, j, k] = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]]; fill(X[i], Y[i], X[j], Y[j], X[k], Y[k], W, H, (o, u, v, w) => {
    const z = Z[i] * u + Z[j] * v + Z[k] * w; if (z >= depth[o]) return;
    const L = (A, c) => A[i * 3 + c] * u + A[j * 3 + c] * v + A[k * 3 + c] * w, p = [L(P, 0), L(P, 1), L(P, 2)];
    depth[o] = z; all[o] = 1; turn[o] = 1 - Math.abs(dot(unit([L(m.nrm, 0), L(m.nrm, 1), L(m.nrm, 2)]), unit(sub(cam.eye, p))));
  }); }
  // Hair and feathers are too fine to read as glass, so the light is smoothed a little.
  for (let r = 0; r < 2; r++) { const B = turn.slice(); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const o = x + y * W; if (!all[o]) continue; let s = 0, c = 0; for (const q of [o, o - 1, o + 1, o - W, o + W, o - W - 1, o - W + 1, o + W - 1, o + W + 1]) if (all[q]) { s += turn[q]; c++; } B[o] = s / c; } turn = B; }
  const d = (rings) => rings.map(r => 'M' + r.map(([x, y]) => `${Math.round(x * 2)} ${Math.round(y * 2)}`).join('L') + 'z').join(''), out = [];
  const whole = d(contour(i => all[i] - 0.5, W, H, 0.3, 6));
  out.push(`<path id="sh" d="${whole}" fill="${SHELL.fill}" fill-opacity=".62" stroke="none"/>`, ...[0.3, 0.42, 0.54, 0.66, 0.78].map(l => `<path fill="${SHELL.glow}" fill-opacity=".085" d="${d(contour(i => (all[i] ? turn[i] - l : -0.2), W, H, 0.4, 14))}"/>`));
  return `<g data-part="shell" stroke-linejoin="round"><g fill="none">${[8, 16, 26].map(w => `<path d="${whole}" stroke="${SHELL.line}" stroke-opacity=".07" stroke-width="${w}"/>`).join('')}</g>${out.join('')}<path d="${whole}" fill="none" stroke="${SHELL.line}" stroke-opacity=".8" stroke-width="2.4"/></g>`;
}

function insideView(spec, body, cam, box, view, quick) {
  const find = finder(view.shows), hues = [...new Set([...view.shows.map(s => s.hue), 'slate'])], spots = spotter(cam, box, view.shows.length);
  const mats = Object.fromEntries(hues.map(h => [h, { color: HUES[h], gloss: 0.42 }]));
  const inner = view.build(body), paint = (name, u, up, side, p) => { const i = find(name, p, u); if (i >= 0) spots.mark(i, p); return [view.shows[i]?.hue ?? 'slate', (view.gain?.(name, p, u) ?? 1) * (inner.gain?.(name, p, u) ?? 1)]; };
  const lamp = { mats, paint, cell: view.cell ?? spec.cell * 0.72, box, ground: false, fill: 0.34 }, shot = light(inner, cam, lamp);
  const lit = toSvg(trace([shot], { step: 0.045, tol: 0.25, least: 4, base: 0, box, mats }), box);
  const made = { svg: lit.replace(/(<svg[^>]*>)/, `$1${shell(body, spec, cam, box)}`), shows: pointed(view.shows, spots), areas: areas(view.shows, spots) };
  return view.motion && !quick ? { ...made, moving: insideMoves(spec, cam, box, view, mats, lamp) } : made;
}

/** The inside at work. Both the shell and what is in it are drawn again at every moment, in half as fine a grid as the still. */
function insideMoves(spec, cam, box, { motion, build, step = 0.06 }, mats, lamp) {
  const times = Array.from({ length: motion.frames }, (_, i) => i / motion.frames);
  const shots = times.map(t => light(motion.build(t, build), cam, lamp));
  const svg = toSvg(trace(shots, { step, tol: 0.45, least: 12, base: 0, box, q: 1, mats, skip: 0.012 }), box, { ...motion, q: 1 });
  const shells = times.map((t, i) => shell(motion.shell(t, spec.build(spec.still ?? 0)), spec, cam, box).replaceAll('id="sh"', `id="sh${i}"`));
  return { svg: svg.replace(/<g id="f(\d+)">/g, (g, i) => `${g}<g transform="scale(.5)">${shells[+i]}</g>`), width: box[2], height: box[3] };
}

/** Draws the views a creature asks for, in the frame of its still drawing. */
export function livingViews(spec, views, { width, height, box }, quick = false) {
  const cam = camera(spec.view), first = spec.build(0), body = spec.build(spec.still ?? 0), out = {};
  stand([...first.tubes.flatMap(t => t.pts.map(p => p.slice(0, 3))), ...first.meshes.flatMap(m => [m.pos.slice(0, 3), m.pos.slice(-3)])]);
  for (const [way, draw] of [['parts', partsView], ['inside', insideView]]) if (views[way]?.shows) { const made = draw(spec, body, cam, box, views[way], quick); out[way] = { ...made, width, height }; }
  return out;
}

/** The camera of the drawing, moved into its frame, as `labelsOf` reads it: an SVG of a living body starts at 0 and counts half pixels. */
export const inFrame = (spec, box) => ({ project: (p) => camera(spec.view).project(p).map((v, i) => (v - box[i]) * 2) });
