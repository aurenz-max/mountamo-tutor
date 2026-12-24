/**
 * What is inside a living body, for its look inside (living-views.mjs): bones laid along the body's own tubes, so they fit and
 * stand as it stands, and soft parts (a heart, a tummy). Gentle and plain: smooth bones, clean shapes, nothing wet or red.
 */
import { Body, along } from './flesh.mjs';
import { add, sub, unit } from './solids.mjs';

const mixp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), clamp = (t) => Math.max(0, Math.min(1, t));
export const named = (body, ...names) => body.tubes.filter(t => !t.cut && names.some(n => (n instanceof RegExp ? n.test(t.name) : n === t.name)));

const first = (t) => t.pts[0].slice(0, 3), last = (t) => t.pts.at(-1).slice(0, 3);

/** One long bone, wider at both ends, where it meets the next. */
export function bone(b, name, p, q, r, { knob = 1.55, k = r * 0.8 } = {}) {
  const at = (t, w) => [...mixp(p, q, t).slice(0, 3), r * w, r * w];
  b.tube(name, [at(0.02, knob), at(0.13, 1.08), at(0.5, 0.82), at(0.87, 1.08), at(0.98, knob)], { k, steps: 4 });
}
/** A chain of bones through `pts`, with a gap at each joint. `r` is one thickness or one for each bone. */
export const chain = (b, name, pts, r, o) => pts.slice(1).forEach((q, i) => bone(b, name, mixp(pts[i], q, 0.05), mixp(pts[i], q, 0.95), Array.isArray(r) ? r[i] : r, o));

/** `n` points along a smooth line, the same distance apart. */
export function evenly(pts, n) {
  const c = along(pts, 200), far = [0]; for (let i = 1; i < c.length; i++) far.push(far[i - 1] + Math.hypot(...sub(c[i], c[i - 1]).slice(0, 3)));
  return Array.from({ length: n }, (_, i) => c[Math.min(c.length - 1, far.findIndex(d => d >= (far.at(-1) * i) / (n - 1) - 1e-9))]);
}

/** Backbone bones along a line of [x, y, z, r]: round beads, each with a little spine that points up (or along `up`). */
export function beads(b, name, line, n, { r, up = [0, 1, 0], spine = 1.5, gap = 0.7 } = {}) {
  const L = evenly(line, n);
  L.forEach((p, i) => {
    const R = r ?? p[3], d = unit(sub(L[Math.min(n - 1, i + 1)], L[Math.max(0, i - 1)])), step = Math.hypot(...sub(L[Math.min(n - 1, i + 1)], L[Math.max(0, i - 1)])) / (i && i < n - 1 ? 2 : 1), h = Math.max(0.001, step * gap / 2 - R * 0.35);
    b.tube(name, [[...add(p.slice(0, 3), d, -h), R, R], [...add(p.slice(0, 3), d, h), R, R]], { k: R * 0.15 });
    if (spine) b.tube(name, [[...p.slice(0, 3), R * 0.5, R * 0.5], [...add(add(p.slice(0, 3), up, R * (0.7 + spine)), d, R * 0.35), R * 0.3, R * 0.25]], { k: R * 0.3 });
  });
  return L;
}

/** Stations along a trunk tube from the head end, each with the way to its back (`up`) and to its tail (`d`). An upright animal's back faces right. */
function stations(tube, n) {
  let P = along(tube.pts, n);
  const a = P[0], z = P.at(-1); // the head end is to the left of the tail end, or above it
  if (a[0] - z[0] + (z[1] - a[1]) > 0) P = P.reverse();
  return P.map((p, i) => { const q = P[Math.max(0, i - 2)], w = P[Math.min(n - 1, i + 2)], d = unit([w[0] - q[0], w[1] - q[1], 0]); return { p, d, up: [-d[1], d[0], 0] }; });
}
/** The line of the back inside a trunk tube, from the head end: `high` 0 is its middle and 1 its top edge. */
export const backLine = (tube, high = 0.6, [from, to] = [0, 1]) => stations(tube, 60).slice(Math.round(from * 59), Math.round(to * 59) + 1).map(({ p, up }) => [...add(p.slice(0, 3), up, p[3] * high), p[3], p[4]]);

/** Ribs hung from the back, inside a trunk tube. `span` is where they begin and end along it, from the head end. */
export function ribs(b, tube, { span = [0.08, 0.62], n = 10, r = 0.012, high = 0.6, name = 'ribs', fit = 0.84, sweep = 0.05, round = 0.92, breast = true, sides = [1, -1] } = {}) {
  const line = stations(tube, 60), low = [];
  for (let i = 0; i < n; i++) {
    const t = i / Math.max(1, n - 1), { p, d, up } = line[Math.round((span[0] + (span[1] - span[0]) * t) * 59)], [, , , R, W] = p, c = p.slice(0, 3), end = Math.PI * (round - 0.3 * clamp((t - 0.62) / 0.38));
    for (const s of sides) {
      const a0 = Math.acos(clamp(high / fit)) * 0.6, pts = Array.from({ length: 11 }, (_, j) => { const a = a0 + (end - a0) * (j / 10), q = add(add(c, d, sweep * Math.sin(a * 0.5) ** 2 - 0.5 * sweep * (j / 10) ** 3), up, R * fit * Math.cos(a)); return [q[0], q[1], q[2] + s * W * fit * Math.sin(a), r * (1 - 0.25 * j / 10), r * 1.15]; });
      b.tube(name, pts, { k: r * 0.5, steps: 2 });
    }
    if (t < 0.7) low.push([...add(add(c, d, sweep * 0.4), up, -R * fit * 0.97), r * 1.2, r * 2]);
  }
  if (breast && low.length > 1) b.tube('breastbone', low, { k: r });
}
/** One bone down the middle of each of these tubes, as thick as `fit` of the tube's thin end. */
export const boneIn = (b, body, names, { name = 'leg bones', fit = 0.42, least = 0, knob = 1.4 } = {}) => { for (const t of named(body, ...names)) { const p = first(t), q = last(t), r = Math.max(least, Math.min(...[t.pts[0], t.pts.at(-1)].map(s => Math.min(s[3], s[4]))) * fit); bone(b, name, mixp(p, q, 0.04), mixp(p, q, 0.96), r, { knob }); } };
/** Where things sit in a trunk: `t` along it from the head end, `y` toward the back (1) or the front (-1). */
export function spots(tube) { const S = stations(tube, 60); return (t, y = 0, z = 0) => { const { p, up } = S[Math.round(t * 59)], c = add(p.slice(0, 3), up, p[3] * y); return { at: [c[0], c[1], c[2] + p[4] * z], r: p[3], w: p[4] }; }; }

/** A skull: the head's own tubes, drawn in a little, with hollows for the eyes. */
export function skull(b, body, names, { fit = 0.8, socket = 1.35, name = 'skull', k = 0.02, eyes = true } = {}) {
  for (const t of named(body, ...names)) b.tubes.push({ name, k: Math.min(t.k, k), axis: t.axis, cut: false, pts: t.pts.map(p => [p[0], p[1], p[2], p[3] * fit, p[4] * fit]) });
  if (eyes) for (const e of body.eyes ?? []) b.tube('socket', [[...e.at, e.r * socket, e.r * socket], [...mixp(e.at, [e.at[0], e.at[1], 0], 0.3), e.r * socket * 0.8, e.r * socket * 0.8]], { k: e.r * 0.3, cut: true });
}

/** The leg bones of an animal made with `legs` (legs.mjs), joint to joint. */
export function legBones(b, body, { name = 'leg bones', r = 1, foot = name, blade = name } = {}) {
  for (const n of ['LF', 'RF', 'LH', 'RH']) {
    const T = (w) => named(body, `${n} ${w}`)[0], fore = n[1] === 'F', cannon = T('cannon'), pastern = T('pastern');
    if (!cannon) continue;
    const width = cannon.pts[0][3] * 0.62 * r, toes = named(body, `${n} paw`).slice(1);
    let top;
    if (fore) {
      const s = T('shoulder'), a = T('arm'), f = T('foreleg'), sh = first(a), el = first(f);
      // The shoulder blade is broad and flat.
      b.tube(blade, [[...first(s), width * 2.2, width * 0.6], [...mixp(first(s), sh, 0.5), width * 1.7, width * 0.6], [...mixp(first(s), sh, 0.92), width * 0.9, width * 0.7]], { k: width });
      chain(b, name, [sh, el, first(cannon)], [width * 1.25, width * 1.1]); top = first(cannon);
    } else {
      const h = T('thigh'), g = T('gaskin');
      chain(b, name, [first(h), first(g), last(g)], [width * 1.35, width * 1.15]);
      b.tube(name, [[...last(named(body, `${n} hock`)[0] ?? g), width, width], [...named(body, `${n} cord`)[0].pts.at(-1).slice(0, 3), width * 0.8, width * 0.8]], { k: width }); // the heel
      top = last(g);
    }
    const end = last(cannon), low = last(pastern);
    bone(b, name, mixp(top, end, 0.06), mixp(top, end, 0.95), width);
    if (toes.length) for (const t of toes) { const q = t.pts; chain(b, foot, [mixp(end, first(t), 0.25), first(t), last(t)], width * 0.42); } else { bone(b, foot, mixp(end, low, 0.08), low, width * 0.85); const hoof = body.meshes.filter(m => m.name === `${n} hoof`); for (const m of hoof) { const c = [0, 1, 2].map(i => m.pos.reduce((s, v, j) => s + (j % 3 === i ? v : 0), 0) / (m.pos.length / 3)); bone(b, foot, low, mixp(low, c, 0.9), width * 0.75); } }
  }
}

/** A plain heart: two rounded halves that meet in a point. */
export function heart(b, [x, y, z], s, { name = 'heart', lean = 0.25 } = {}) {
  for (const d of [-1, 1]) b.tube(name, [[x + d * 0.34 * s, y + 0.32 * s, z, 0.42 * s, 0.4 * s], [x + d * 0.24 * s + lean * 0.1 * s, y - 0.1 * s, z, 0.4 * s, 0.38 * s], [x + lean * 0.5 * s, y - 0.72 * s, z, 0.1 * s, 0.12 * s]], { k: 0.1 * s, steps: 7 });
}
/** A soft bag along points of [x, y, z, r, w]. */
export const bag = (b, name, pts, k = 0.02) => b.tube(name, pts, { k, steps: 8 });
/** A winding tube that fills an egg-shaped room: the gut. */
export function coil(b, name, [x, y, z], [a, c, d], r, { turns = 4 } = {}) {
  const pts = Array.from({ length: turns * 10 + 1 }, (_, i) => { const t = i / (turns * 10), u = -1 + 2 * t, k = Math.sqrt(1 - (u * 0.92) ** 2); return [x + a * u, y + c * k * Math.sin(turns * 2 * Math.PI * t), z + d * k * 0.5 * Math.cos(turns * 2 * Math.PI * t), r, r]; });
  b.tube(name, pts, { k: r * 0.25, steps: 3 });
}

/** Pieces on the far side of the body are darker, so near and far read apart. */
export const depthGain = (deep = 0.62, wide = 0.05) => (name, p) => 1 - (1 - deep) * clamp((-p[2] + wide * 0.2) / wide);

/**
 * The whole skeleton of a four-legged animal made with legs.mjs, with a heart and a tummy.
 * trunk, neck, head, tail: names of its tubes. `n`: how many bones to draw in the back, the neck and the tail.
 */
export function fourLegs(body, { trunk = 'trunk', neck = 'neck', head = ['head', 'muzzle', 'jaw', 'chin'], tail = 'tail', n = [17, 6, 14], r = 0.024, high = 0.62, ribs: R = {}, legs: G = {}, skull: K = {}, organs = true, heart: H, tummy } = {}) {
  const b = new Body(), T = named(body, trunk)[0], N = neck && named(body, neck)[0], back = backLine(T, high, [0.02, 0.98]).map(p => [p[0], p[1], p[2], r]);
  beads(b, 'backbone', back, n[0], { spine: 1.6 });
  if (N) { // from the first bone of the back up to the skull, along the upper part of the neck
    const low = back[0], P = N.pts, up = P.at(-1)[1] > P[0][1] ? 1 : -1, clear = P.filter((p) => p[0] < low[0] - r * 5 && (p[1] - low[1]) * up > -r * 4), pick = [0.25, 0.6, 1].map(t => clear[Math.round(t * (clear.length - 1))]).filter(Boolean);
    const line = [[low[0] - r * 1.6, low[1] + r * 0.4 * up, low[2]], ...pick.map(p => [p[0] + p[3] * 0.12, p[1] + p[3] * 0.12, p[2]])];
    chain(b, 'neck bones', evenly(line, n[1] + 1), r * 0.85, { knob: 1.3 });
  }
  const tails = tail && named(body, tail)[0];
  if (tails) { const P = tails.pts; beads(b, 'tail bones', P.map(p => [p[0], p[1], p[2], Math.min(r * 0.9, Math.max(p[3] * 0.42, r * 0.22))]), n[2], { spine: 0 }); }
  ribs(b, T, { r: r * 0.5, high, ...R });
  // The hip bone joins the back to the thighs.
  const hip = named(body, 'LH thigh')[0], end = back.at(-3);
  if (hip) for (const s of [1, -1]) { const h = first(hip); b.tube('hip', [[end[0] - r * 3, end[1], s * r, r * 1.5, r * 0.8], [h[0], h[1] + r * 1.5, s * Math.abs(h[2]) * 0.85, r * 1.6, r], [h[0] + r * 5, h[1] - r * 0.5, s * Math.abs(h[2]) * 0.6, r * 1.1, r * 0.8]], { k: r }); }
  legBones(b, body, G);
  skull(b, body, head, K);
  if (organs) {
    const at = (t, y) => { const p = along(T.pts, 60)[Math.round(t * 59)]; return [p[0], p[1] + p[3] * y, 0, p[3], p[4]]; };
    if (H !== false) { const p = at(H?.at ?? 0.27, H?.y ?? -0.3); heart(b, [p[0], p[1], p[4] * 0.2], p[3] * (H?.size ?? 0.38)); }
    if (tummy !== false) { const a = at(0.44, -0.12), c = at(0.56, -0.3), d = at(0.66, -0.12); bag(b, 'tummy', [[a[0], a[1], 0, a[3] * 0.22, a[4] * 0.3], [c[0], c[1], 0, c[3] * 0.36, c[4] * 0.5], [d[0], d[1], 0, d[3] * 0.2, d[4] * 0.3]], 0.03); }
  }
  b.gain = depthGain();
  return b;
}

/** Teeth along the line of the mouth: small pegs, up and down. */
export function teeth(b, body, { r = 0.008, long = 2.2, names = ['lip', 'mouth'], n = 7, name = 'teeth', fit = 0.94 } = {}) {
  for (const t of body.tubes.filter(q => names.includes(q.name))) along(t.pts, n).forEach((p, i) => { for (const d of [1, -1]) b.tube(name, [[p[0] + (d < 0 ? r : 0), p[1] + d * r * 0.8, p[2] * fit, r, r * 0.8], [p[0] + (d < 0 ? r : 0), p[1] - d * r * long * 0.6, p[2] * fit, r * 0.4, r * 0.4]], { k: r * 0.3 }); });
}
/** The four rooms of a grass eater's tummy, in the back half of its trunk. `at` places them along it. */
export function fourRooms(b, T, name = 'tummy') {
  const at = (t, y, r, w) => { const p = along(T.pts, 60)[Math.round(t * 59)]; return [p[0], p[1] + p[3] * y, p[4] * 0.12, p[3] * r, p[4] * w]; };
  bag(b, name, [at(0.4, -0.05, 0.34, 0.5), at(0.52, -0.12, 0.56, 0.7), at(0.66, -0.05, 0.4, 0.5)], 0.012);
  bag(b, name, [at(0.33, -0.3, 0.24, 0.4)], 0.012); bag(b, name, [at(0.4, -0.58, 0.22, 0.4)], 0.012); bag(b, name, [at(0.5, -0.72, 0.14, 0.34), at(0.63, -0.6, 0.17, 0.36)], 0.012);
}
/** Two lungs, high in the chest. */
export function lungs(b, T, { from = 0.2, to = 0.44, name = 'lungs', y = 0.14, size = 0.4 } = {}) {
  const L = along(T.pts, 60), at = (t, k, s) => { const p = L[Math.round(t * 59)]; return [p[0], p[1] + p[3] * y, s * p[4] * 0.42, p[3] * size * k, p[4] * 0.3]; };
  for (const s of [1, -1]) bag(b, name, [at(from, 0.5, s), at((from + to) / 2, 1, s), at(to, 0.75, s)], 0.02);
}

const say = (name, hue, of, tells) => ({ name, hue, of, tells });
/** The names that most looks inside a backboned animal share. A spec changes or adds what is special about its own. */
export const BONES = {
  skull: say('Skull', 'amber', ['skull', 'socket'], 'It keeps the brain safe.'),
  heart: say('Heart', 'pink', ['heart'], 'It pumps blood around the body.'),
  tummy: say('Tummy', 'orange', ['tummy'], 'It breaks up the food.'),
  ribs: say('Ribs', 'cyan', ['ribs', 'breastbone'], 'They keep the heart safe.'),
  tail: say('Tail bones', 'blue', ['tail bones'], 'They bend so the tail can move.'),
  back: say('Backbone', 'purple', ['backbone', 'neck bones', 'hip'], 'It holds the body up and bends.'),
  legs: say('Leg bones', 'slate', ['leg bones'], 'They hold the body up.'),
};
/** `BONES` in order, with some changed (`{ legs: { tells } }`), left out (`{ tail: null }`) or added. */
export const bones = (change = {}) => Object.entries({ ...BONES, ...change }).filter(([, v]) => v).map(([k, v]) => ({ ...BONES[k], ...v }));
/** The outside parts of an animal on four legs. */
export const OUTSIDE = {
  eye: null,
  ear: say('Ear', 'purple', ['ear'], 'It hears.'),
  nose: say('Nose', 'pink', ['nose', 'nostril'], 'It smells things.'),
  head: say('Head', 'amber', ['head', 'lid', 'lip', 'mouth', 'muzzle', 'jaw', 'chin', 'pad', 'brow', 'cheek'], 'It holds the eyes, nose and mouth.'),
  feet: say('Paws', 'orange', [/paw|claw|hoof$/], 'They are soft and quiet.'),
  tail: say('Tail', 'cyan', ['tail', 'tuft', 'switch', 'brush'], 'It moves from side to side.'),
  legs: say('Legs', 'blue', [/^[LR][FH]/], 'They walk and run.'),
};
export const outside = (change = {}) => Object.entries({ ...OUTSIDE, ...change }).filter(([, v]) => v).map(([k, v]) => ({ ...OUTSIDE[k], ...v }));

/** The legs, with the front ones cut off above `top`: where a shoulder only just breaks the skin, or shows past a mane, it reads as a stray patch. */
export const legsUpTo = (top) => [(n, p) => /^[LR]H/.test(n) || (/^[LR]F/.test(n) && p[1] < top)];

/** Points along a tube, from the head end: `y` toward its back (1) or front (-1), `z` to its side. */
export const path = (tube, [from, to], n, { y = 0, z = 0 } = {}) => { const at = spots(tube); return Array.from({ length: n }, (_, i) => at(from + ((to - from) * i) / (n - 1), y, z).at); };
/** A bag inside a tube that fills `fill` of it, thickest in the middle. */
export const pouch = (b, name, tube, [from, to], { y = 0, z = 0, fill = 0.5, k = 0.01, n = 5, wide = fill } = {}) => { const at = spots(tube); b.tube(name, Array.from({ length: n }, (_, i) => { const t = i / (n - 1), v = at(from + (to - from) * t, y, z), g = 0.35 + 0.65 * Math.sin(Math.PI * (0.12 + 0.76 * t)); return [...v.at, v.r * fill * g, v.w * wide * g]; }), { k, steps: 6 }); };
/** One even tube along points: a gut, a windpipe, a vein. */
export const pipe = (b, name, pts, r, { k = r * 0.3, steps = 7 } = {}) => b.tube(name, pts.map((p, i) => { const R = typeof r === 'function' ? r(i / (pts.length - 1)) : r; return [...p.slice(0, 3), R, R]; }), { k: typeof r === 'function' ? 0.004 : k, steps });
/** The middle of each ring of a sheet or loft with `m` points in a ring. */
export const middles = (mesh, m) => Array.from({ length: mesh.pos.length / 3 / m }, (_, i) => [0, 1, 2].map(c => { let s = 0; for (let j = 0; j < m; j++) s += mesh.pos[(i * m + j) * 3 + c]; return s / m; }));

/**
 * The inside of a bird: light bones, the wing's arm bones (`wing`: shoulder, elbow, wrist and tip of the near wing), a big
 * breastbone for the flying muscles, and a tummy that grinds.
 */
export function birdBones(body, { trunk = 'body', head = ['head', 'face', 'beak', 'bill', 'jaw'], wing, legs = [/leg|drum|thigh/], r = 0.012, neck, n = [12, 9], fit = 0.8, high = 0.5, keel = 0.8, crop = true, tummy = [0.5, 0.74], H = [0.3, -0.25], legFit = 0.42 } = {}) {
  const b = new Body(), T = named(body, trunk)[0], h = named(body, 'head', 'face')[0].pts[0], back = backLine(T, high, [0.1, 0.94]).map(p => p.slice(0, 3)), at = spots(T);
  beads(b, 'backbone', back, n[0], { r, spine: 1 });
  const top = [h[0] + h[3] * 0.35, h[1] - h[3] * 0.45, h[2]], bent = neck ?? [[(back[0][0] + top[0]) / 2 - r, (back[0][1] + top[1]) / 2, 0]];
  beads(b, 'neck bones', [back[0], ...bent, top], n[1], { r: r * 0.9, spine: 0.3 });
  ribs(b, T, { r: r * 0.45, n: 7, span: [0.2, 0.56], high, fit: 0.74, sweep: r, breast: false });
  // The breastbone stands out like the keel of a boat.
  b.tube('breastbone', [0.16, 0.3, 0.46, 0.58].map((t, i) => { const v = at(t, -keel + [0.12, 0, 0.04, 0.2][i]); return [...v.at, r * [1, 2, 1.7, 0.8][i], r * 0.8]; }), { k: r });
  skull(b, body, head, { fit });
  boneIn(b, body, legs, { fit: legFit, least: r * 0.45 });
  if (wing) for (const s of [1, -1]) { chain(b, 'wing bones', wing.map(p => [p[0], p[1], p[2] * s]), [r * 0.95, r * 0.8, r * 0.7]); }
  if (H) heart(b, at(H[0], H[1], 0.3).at, at(H[0]).r * 0.24);
  if (tummy) { pouch(b, 'tummy', T, tummy, { y: -0.3, z: 0.1, fill: 0.36 }); if (crop) pipe(b, 'food tube', [[top[0] - r * 2.5, top[1], 0], ...[...bent].reverse().map(p => [p[0] - r * 3, p[1] - r, 0]), at(0.12, -0.35).at, at(0.34, -0.2, 0.15).at, at(tummy[0] + 0.05, -0.3, 0.1).at], r * 0.7); }
  b.gain = depthGain();
  return b;
}
export const BIRD_BONES = {
  skull: say('Skull', 'amber', ['skull', 'socket'], 'It is thin and very light.'),
  heart: say('Heart', 'pink', ['heart'], 'It beats very fast.'),
  tummy: say('Tummy', 'orange', ['tummy', 'food tube'], 'It grinds up the food.'),
  wing: say('Wing bones', 'blue', ['wing bones'], 'They are like arm bones.'),
  breast: say('Breastbone', 'cyan', ['breastbone', 'ribs'], 'It holds the flying muscles.'),
  back: say('Backbone', 'purple', ['backbone', 'neck bones'], 'It holds the body up.'),
  legs: say('Leg bones', 'slate', ['leg bones'], 'They are thin and strong.'),
};
export const birdInside = (change = {}) => Object.entries({ ...BIRD_BONES, ...change }).filter(([, v]) => v).map(([k, v]) => ({ ...BIRD_BONES[k], ...v }));

/** The inside of a fish that hangs in the water: a backbone with long spines up and down, gills, and a bag of air. */
export function fishBones(body, { r = 0.0105, n = 24, ribs: many = 11 } = {}) {
  const b = new Body(), T = named(body, 'body')[0], L = evenly(T.pts, 80), p = (t) => L[Math.round(t * 79)], hi = (q) => q[4], wide = (q) => q[3]; // a fish's tube is given the other way round: r is its half width
  const line = L.slice(16, 79).map(q => [q[0], q[1] + hi(q) * 0.12, q[2]]), B = evenly(line, n);
  beads(b, 'backbone', line, n, { r, spine: 0 });
  B.forEach((q, i) => { const s = p(Math.min(1, 0.2 + 0.78 * i / (n - 1))), long = hi(s) * 0.62, lean = long * 0.55; if (i > n - 3) return; b.tube('fish bones', [[q[0], q[1], q[2], r * 0.42, r * 0.42], [q[0] + lean, q[1] + long, q[2], r * 0.2, r * 0.2]], { k: r * 0.2 }); if (i > many) b.tube('fish bones', [[q[0], q[1], q[2], r * 0.42, r * 0.42], [q[0] + lean, q[1] - long * 1.1, q[2], r * 0.2, r * 0.2]], { k: r * 0.2 });
    if (i <= many && i > 0) for (const side of [1, -1]) b.tube('fish bones', Array.from({ length: 6 }, (_, j) => { const a = 0.25 + 1.9 * j / 5; return [q[0] + lean * 0.9 * j / 5, q[1] - hi(s) * 0.12 + hi(s) * 0.72 * Math.cos(a) * 0.9, q[2] + side * wide(s) * 0.78 * Math.sin(a), r * 0.3, r * 0.3]; }), { k: r * 0.1, steps: 2 }); });
  const skullAt = [0.02, 0.07, 0.13, 0.19].map(t => { const q = p(t); return [q[0], q[1] + hi(q) * 0.22, q[2], wide(q) * 0.72, hi(q) * 0.55]; });
  b.tube('skull', skullAt, { k: 0.01, axis: T.axis }); b.tube('skull', [0.02, 0.07, 0.13].map(t => { const q = p(t); return [q[0], q[1] - hi(q) * 0.55, q[2], wide(q) * 0.5, hi(q) * 0.16]; }), { k: 0.004, axis: T.axis });
  for (const e of body.eyes ?? []) b.tube('socket', [[...e.at, e.r * 1.2, e.r * 1.2]], { k: e.r * 0.3, cut: true });
  // Four red-pink combs behind the head take the air out of the water.
  for (const side of [1, -1]) for (let i = 0; i < 4; i++) { const q = p(0.215 + 0.024 * i); b.tube('gills', Array.from({ length: 7 }, (_, j) => { const a = -1.1 + 2.0 * j / 6; return [q[0] + hi(q) * 0.16 * Math.cos(a), q[1] - hi(q) * 0.12 + hi(q) * 0.5 * Math.sin(a), q[2] + side * wide(q) * 0.7, r * 0.6, r * 0.6]; }), { k: 0.001, steps: 3 }); }
  const bagAt = (name, t, y, k, m = 0) => b.tube(name, t.map((u, i) => { const q = p(u), g = [0.45, 1, 0.9, 0.35][i]; return [q[0], q[1] + hi(q) * y, q[2] + wide(q) * m, wide(q) * 0.42 * g, hi(q) * k * g]; }), { k: 0.004, axis: T.axis });
  bagAt('air bag', [0.34, 0.42, 0.5, 0.58], -0.1, 0.2, 0.1); bagAt('tummy', [0.34, 0.42, 0.5, 0.57], -0.52, 0.17, 0.15);
  return b;
}
const FISH = {
  skull: say('Skull', 'amber', ['skull', 'socket'], 'It keeps the brain safe.'),
  gills: say('Gills', 'pink', ['gills'], 'They breathe under the water.'),
  air: say('Air bag', 'blue', ['air bag'], 'It helps the fish float.'),
  back: say('Backbone', 'purple', ['backbone'], 'It bends from side to side.'),
  tummy: say('Tummy', 'orange', ['tummy'], 'It breaks up the food.'),
  bones: say('Fish bones', 'cyan', ['fish bones'], 'They are thin and bendy.'),
};
export const fishInside = (change = {}) => Object.entries({ ...FISH, ...change }).filter(([, v]) => v).map(([k, v]) => ({ ...FISH[k], ...v }));

/** One rounded piece through `pts` of [x, y, z, r, w]. Give [x, y, r] or [x, y, r, w] for a piece on the middle line. */
export const lump = (b, name, pts, k = 0.004) => b.tube(name, pts.map(p => (p.length < 5 ? [p[0], p[1], 0, p[2], p[3] ?? p[2]] : p)), { k, steps: 6 });
/** Beads on a string, for the nerve that runs along the belly of an insect or a worm. */
export const nerve = (b, line, n, r, name = 'nerve') => { const L = evenly(line, n); pipe(b, name, L, r * 0.4, { steps: 2 }); for (const p of L) b.tube(name, [[...p.slice(0, 3), r, r]], { k: r * 0.2 }); };
/** The soft inside of an insect. It has no bones: a brain, a food tube with a tummy, a long heart along its back and a nerve below. */
export function insect({ brain, mouth, food, tummy, heart: H, cord, muscle, r = 0.02, twin = 0.6 }) {
  const b = new Body();
  for (const s of [1, -1]) b.tube('brain', [[brain[0], brain[1], s * brain[2] * twin, brain[2], brain[2]]], { k: brain[2] * 0.3 });
  if (food) pipe(b, 'food tube', [mouth, ...food].map(p => [p[0], p[1], 0]), r * 0.75);
  if (tummy) lump(b, 'tummy', tummy);
  if (H) pipe(b, 'heart', H.map(p => [p[0], p[1], p[2] ?? 0]), r);
  if (cord) nerve(b, cord.map(p => [p[0], p[1], 0]), 9, r * 0.8);
  // The muscles that beat the wings fill the middle part, in strands.
  if (muscle) { const [x, y, a] = muscle; for (const s of [1, -1]) for (const i of [-1, 0, 1]) b.tube('muscle', [[x + i * a * 0.5 - a * 0.12, y + a * 0.62, s * a * 0.28, a * 0.12, a * 0.12], [x + i * a * 0.5, y, s * a * 0.4, a * 0.22, a * 0.24], [x + i * a * 0.5 + a * 0.12, y - a * 0.55, s * a * 0.3, a * 0.12, a * 0.12]], { k: a * 0.02 }); }
  return b;
}
export const SOFT = {
  brain: say('Brain', 'amber', ['brain'], 'It is very, very small.'),
  heart: say('Heart', 'pink', ['heart'], 'It is a long tube.'),
  muscle: say('Wing muscles', 'blue', ['muscle'], 'They pull to flap the wings.'),
  tummy: say('Tummy', 'orange', ['tummy', 'food tube'], 'It breaks up the food.'),
  nerve: say('Nerve string', 'cyan', ['nerve'], 'It carries messages from the brain.'),
};
export const soft = (change = {}) => Object.entries({ ...SOFT, ...change }).filter(([, v]) => v).map(([k, v]) => ({ ...SOFT[k], ...v }));
/** The bones of a hand made with `hand` (human.mjs): eight small wrist bones, five in the palm, two in the thumb and three in each finger. */
export function handBones(b, body, r = 0.062) {
  const base = [];
  for (let i = 0; i < 4; i++) { const L = evenly(named(body, `finger${i}`)[0].pts, 57), at = (t) => L[Math.round(((t + 0.12) / 1.12) * 56)].slice(0, 3); base.push(at(0)); chain(b, 'finger bones', [at(0), at(0.45), at(0.76), at(0.985)], [r * 0.72, r * 0.62, r * 0.5]); }
  base.forEach((p, i) => bone(b, 'palm bones', [[-0.17, -0.055, 0.06, 0.165][i], 0.2, 0.02], [p[0], p[1] - 0.02, p[2]], r * 0.74));
  const T = named(body, 'thumb')[0].pts; bone(b, 'palm bones', [0.2, 0.16, 0.08], [0.47, 0.47, 0.15], r * 0.85); chain(b, 'thumb bones', [[0.49, 0.5, 0.15], [0.69, 0.76, 0.15], T.at(-1).slice(0, 3)], [r * 0.75, r * 0.62]);
  for (const [x, y, w] of [[-0.17, 0.12, 0.052], [-0.06, 0.12, 0.06], [0.055, 0.115, 0.054], [0.16, 0.1, 0.056], [-0.17, 0.005, 0.045], [-0.075, -0.01, 0.055], [0.04, -0.015, 0.06], [0.135, -0.005, 0.05]]) b.tube('wrist bones', [[x, y, 0.02, w, w], [x + 0.008, y - 0.012, 0.03, w, w]], { k: 0.004 });
}
/** The bones of a foot made with `foot` (human.mjs): the heel, the ankle, the arch and the toes. */
export function footBones(b, body, r = 0.085) {
  b.tube('heel bone', [[0.98, 0.3, 0, 0.17, 0.15], [0.72, 0.36, 0, 0.14, 0.13], [0.42, 0.42, -0.05, 0.12, 0.12]], { k: 0.04 });
  b.tube('ankle bones', [[0.55, 0.74, 0, 0.15, 0.17], [0.3, 0.62, 0.05, 0.12, 0.13]], { k: 0.04 });
  for (const [x, y, z, w] of [[0.1, 0.56, 0.12, 0.11], [0.12, 0.42, -0.14, 0.1], [-0.08, 0.5, 0.2, 0.075], [-0.09, 0.47, 0.07, 0.07], [-0.08, 0.43, -0.05, 0.07]]) b.tube('ankle bones', [[x, y, z, w, w]], { k: 0.01 });
  for (let i = 0; i < 5; i++) { const P = evenly(named(body, `toe${i}`)[0].pts, 30), at = (t) => P[Math.round(t * 29)].slice(0, 3), knuckle = at(0.12), from = [[-0.17, 0.46, 0.22], [-0.18, 0.45, 0.09], [-0.17, 0.42, -0.04], [-0.05, 0.36, -0.15], [-0.03, 0.31, -0.24]][i]; bone(b, 'arch bones', from, knuckle, r * (i ? 0.66 : 0.95)); chain(b, 'toe bones', i ? [knuckle, at(0.5), at(0.76), at(0.97)] : [knuckle, at(0.6), at(0.97)], r * (i ? 0.5 : 0.8), { knob: 1.4 }); }
}
