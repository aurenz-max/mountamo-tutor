/**
 * The other two ways Lumina shows a thing (service/pictures/look.ts): `parts`, one colour for each part, and `inside`, a
 * faint shell with the working parts lit. Both start from the same model and camera as the whole drawing, so the three lie
 * exactly over each other and a lesson can fade from one to the next.
 *
 * A spec asks for them in its model.mjs:
 *   export const views = {
 *     parts:  { shows: [{ name: 'Boom', hue: 'orange', of: ['boom'], at: [x, y, z] }] },
 *     inside: { build: () => model, shows: [{ name: 'Engine', hue: 'amber', of: ['engine'], at: [x, y, z] }] },
 *   };
 * `inside.motion`: { seconds, frames, build: (t) => model }, when the working parts can be shown at work (specs/toaster). The rules of
 * `motion` in a spec hold, and it starts from the inside as it is drawn still. `travels: true` when named parts
 * leave the place their name points to: the names then wait until it stops.
 * `says`: one or two short sentences a child reads under that view (`whole: { says }` for the first one).
 * `topics`: the words that make a lesson's topic about this thing, when the library's own words are too wide ("plant").
 * `tells`: what the tutor says when a child who cannot read taps the part: one plain sentence of 3 to 9 words, starting with "It" or "They".
 * `of`: names of model parts, or a test of a piece. `at`: a place on that part the child can see, where its name points; found
 * from the model when it is left out.
 * For a living body the same `views` are drawn by living-views.mjs.
 * `put`: where the name is written, in percent of the picture (past 0 or 100 is beside it), when the app's own choice covers something.
 * `plain`: pieces of no named part, which stay pale.
 */
import { rays } from './rays.mjs';
import { add, cross, dot, mean, sub, unit } from './solids.mjs';

export const HUES = { blue: '#3b82f6', amber: '#f59208', purple: '#a855f7', cyan: '#12b8d4', orange: '#f97316', pink: '#ec4899', slate: '#94a3b8' };
/** The same hues as the app writes a part's name and line in. */
export const LABEL_HUES = { blue: '#60a5fa', amber: '#fbbf24', purple: '#c084fc', cyan: '#22d3ee', orange: '#fb923c', pink: '#f472b6', slate: '#cbd5e1' };

const rgb = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), lum = (h) => { const c = rgb(h); return (0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]) / 255; };
/** A material in another hue: as light or dark, and as shiny, as it was. */
const dyed = (mat, hue, bright) => {
  if (mat.clear) return mat;
  const k = bright ? 1 : Math.min(1, 0.34 + lum(mat.color) * 0.95), c = rgb(hue).map(v => Math.round(v * k).toString(16).padStart(2, '0')).join('');
  return { color: `#${c}`, gloss: mat.gloss, glow: mat.glow };
};

/** A hue mixed with a lot of white, for drops and sparks that travel along a part of that hue. */
const pale = (hue) => `#${rgb(hue).map(v => Math.round(v + (255 - v) * 0.7).toString(16).padStart(2, '0')).join('')}`;

/** Colours or fades the pieces of a model for a view. */
export function dress(model, view, { shows, plain = () => false }) {
  const of = (s) => shows.find(p => p.of.some(o => (typeof o === 'string' ? o === s.part : o(s))));
  for (const s of model.solids) {
    const p = plain(s) ? undefined : of(s);
    if (p && s.bead) { s.name = p.name; s.mat = { color: pale(HUES[p.hue]), glow: 0.7, gloss: 0.2 }; continue; }
    if (!p && view === 'inside') { s.ghost = true; continue; }
    if (p) s.name = p.name;
    const hue = HUES[p?.hue ?? 'slate'];
    s.mat = dyed(s.mat, hue, !!s.hose);
    if (s.hose && view === 'inside') s.hose = { ...s.hose, r: s.hose.r * 1.4 };
    // A mark painted on a piece may be a part of its own: a test in `of` is asked again with the mark after the piece.
    s.paints = s.paints?.map(q => ({ ...q, mat: dyed(q.mat, HUES[shows.find(p => p.of.some(o => typeof o === 'function' && o(s, q)))?.hue] ?? hue) }));
  }
  return model;
}

/** Fills in each `at` that is left out: the spot nearest the middle of what the child sees of that part. */
export function pointAt(model, view, shows, cam) {
  if (shows.every(p => p.at)) return shows;
  const solids = model.solids.filter(s => !s.ghost), air = rays(solids), first = (s) => shows.find(p => p.of.some(o => (typeof o === 'string' ? o === s.part : o(s))));
  return shows.map(show => {
    if (show.at) return show;
    const spots = [];
    for (const s of solids.filter(s => first(s) === show)) {
      if (s.hose || s.sphere) { const c = s.sphere ? add(s.sphere.c, unit(sub(cam.eye, s.sphere.c)), s.sphere.r) : mean(s.hose.pts); if (!air.blocked(cam.eye, unit(sub(c, cam.eye)), Math.hypot(...sub(c, cam.eye)) * 0.999, s)) spots.push([c, 1]); continue; }
      const tiles = s.faces.flatMap(f => (f.kind === 'cap' ? [{ p: f.p, n: f.n }] : f.quads)), every = Math.max(1, Math.floor(tiles.length / 400));
      tiles.forEach(({ p, n }, i) => {
        if (i % every) return;
        const c = mean(p), d = sub(c, cam.eye), l = Math.hypot(...d);
        if (dot(d, n) < 0 && !air.blocked(cam.eye, unit(d), l * 0.999, s)) spots.push([c, Math.hypot(...cross(sub(p[1], p[0]), sub(p.at(-1), p[0])))]);
      });
    }
    if (!spots.length) throw new Error(`"${show.name}" cannot be seen in its view`);
    const flat = spots.map(([c, w]) => [cam.project(c), w, c]), all = flat.reduce((s, f) => s + f[1], 0), mid = [0, 1].map(i => flat.reduce((s, f) => s + f[0][i] * f[1], 0) / all);
    return { ...show, at: flat.sort((a, b) => Math.hypot(a[0][0] - mid[0], a[0][1] - mid[1]) - Math.hypot(b[0][0] - mid[0], b[0][1] - mid[1]))[0][2] };
  });
}

const FRAME = /viewBox="([^"]+)"/;
/** Every view in one frame, so they lie over each other. */
export function together(drawings) {
  const boxes = drawings.map(d => FRAME.exec(d.svg)[1].split(' ').map(Number)), x = Math.min(...boxes.map(b => b[0])), y = Math.min(...boxes.map(b => b[1]));
  const width = Math.ceil(Math.max(...boxes.map(b => b[0] + b[2])) - x), height = Math.ceil(Math.max(...boxes.map(b => b[1] + b[3])) - y);
  return drawings.map(d => ({ ...d, width, height, svg: d.svg.replace(FRAME, `viewBox="${x} ${y} ${width} ${height}"`) }));
}

const ringsOf = (d) => d.split('M').filter(Boolean).map(s => s.replace('Z', '').split('L').map(q => q.split(' ').map(Number)));
const sides = (rings) => rings.flatMap(p => p.map((q, i) => [p[(i + p.length - 1) % p.length], q]));
const within = (rings, x, y) => sides(rings).reduce((c, [a, b]) => ((a[1] > y) !== (b[1] > y) && x < (a[0] - b[0]) * (y - b[1]) / (a[1] - b[1]) + b[0] ? !c : c), false);
const edge = (rings, x, y) => Math.min(...sides(rings).map(([a, b]) => { const u = b[0] - a[0], v = b[1] - a[1], l = u * u + v * v, t = l ? Math.max(0, Math.min(1, ((x - a[0]) * u + (y - a[1]) * v) / l)) : 0; return Math.hypot(x - a[0] - t * u, y - a[1] - t * v); }));
/** The place a name points to, moved onto what the child sees of the part when it fell beside it or on a part in front. */
export function onPart(area, [x, y]) {
  const rings = ringsOf(area);
  if (within(rings, x, y) || edge(rings, x, y) < 2.5) return [x, y];
  const all = rings.flat(), [x0, y0, x1, y1] = [Math.min(...all.map(p => p[0])), Math.min(...all.map(p => p[1])), Math.max(...all.map(p => p[0])), Math.max(...all.map(p => p[1]))];
  let best = [x, y], most = -Infinity;
  for (let i = 0.5; i < 60; i++) for (let k = 0.5; k < 60; k++) {
    const q = [x0 + (x1 - x0) * i / 60, y0 + (y1 - y0) * k / 60];
    if (!within(rings, ...q)) continue;
    const good = Math.min(edge(rings, ...q), 12) - Math.hypot(q[0] - x, q[1] - y) * 0.15;
    if (good > most) { most = good; best = q; }
  }
  return best;
}

/**
 * Where each name points, in percent from the top left of the drawing, what the tutor says about the part (`tells`), and
 * what the child sees of it as an SVG path in the drawing's own frame (`area`), which is where a finger finds it.
 */
export function labelsOf({ shows }, cam, { svg, areas = [] }) {
  const [x, y, w, h] = FRAME.exec(svg)[1].split(' ').map(Number);
  return shows.filter(p => p.at).map(({ name, hue, at, put, tells }) => {
    const area = areas.find(a => a.name === name)?.d, [u, v] = area ? onPart(area, cam.project(at)) : cam.project(at);
    return { name, color: LABEL_HUES[hue], x: +((u - x) / w * 100).toFixed(1), y: +((v - y) / h * 100).toFixed(1), ...(put ? { put: { x: put[0], y: put[1] } } : {}), ...(tells ? { tells } : {}), ...(area ? { area } : {}) };
  });
}
