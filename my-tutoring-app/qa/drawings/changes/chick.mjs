/** A chick hatches from a brown egg. One unit is about 12 cm, as the chick in the library. */
import { Body } from '../kit/flesh.mjs';
import { TAU, clamp, ease } from '../kit/legs.mjs';
import { build as chick, creature as bird, mats as birdMats, paint as birdPaint } from '../specs/chick/model.mjs';

const R = 0.46, HIGH = 1.2, EDGE = 0.47, N = 73, grown = (t, a, b) => ease(clamp((t - a) / (b - a)));
/** The shell at height share v (0 the bottom, 1 the top), all round. Widest a little below its middle. */
const shell = (v, a) => { const q = v * Math.PI, r = R * Math.sin(q) * (1 + 0.16 * Math.cos(q)); return [r * Math.cos(a), HIGH / 2 - (HIGH / 2) * Math.cos(q), r * Math.sin(a)]; };
/** The crack goes round in teeth, no two alike. */
const crack = (a) => EDGE + 0.05 * (Math.abs(((a / TAU) * 11 + 11) % 1 - 0.5) * 4 - 1) + 0.018 * Math.sin(a * 5 + 1);
const NEAR = 2.18; // the side of the egg that the child sees

/** A body moved, grown and turned, with everything on it. */
function placed(b, k, [dx, dy, dz]) {
  const p = ([x, y, z]) => [x * k + dx, y * k + dy, z * k + dz];
  for (const t of b.tubes) { t.pts = t.pts.map(q => [...p(q), q[3] * k, q[4] * k]); t.k *= k; }
  for (const m of b.meshes) for (let i = 0; i < m.pos.length; i += 3) [m.pos[i], m.pos[i + 1], m.pos[i + 2]] = p(m.pos.slice(i, i + 3));
  return b;
}

export function build(t = 0) {
  const lift = grown(t, 0.44, 0.7), out = grown(t, 0.46, 0.8), fall = clamp((t - 0.6) / 0.22), rock = (t < 0.44 ? 5 * Math.sin(TAU * t * 11) * grown(t, 0.04, 0.12) : 0) * Math.PI / 180;
  // The chick is not drawn while nobody can see it.
  const b = t > 0.44 ? placed(chick((t * 5) % 1), 0.66 + 0.26 * out, [0.07 * (1 - out), 0.02 + 0.09 * out, 0]) : new Body();
  if (b.tubes.length) b.tubes = b.tubes.filter(q => q.name !== 'claw' && q.name !== 'leg');
  const place = ([x, y, z]) => { const c = Math.cos(rock), s = Math.sin(rock); return [x * c - y * s - rock * -0.2, x * s + y * c, z]; };
  b.sheet('low', Array.from({ length: 30 }, (_, i) => Array.from({ length: N }, (_, j) => { const a = (j / (N - 1)) * TAU; return place(shell(0.002 + (crack(a) - 0.002) * (i / 29), a)); })));
  // The top is pushed up, tips over behind the chick, and comes to rest on the floor beside it.
  const down = fall * fall, tip = (-14 * lift - 128 * ease(fall)) * Math.PI / 180, mid = [0.86 * ease(fall) + 0.1 * lift, HIGH * 0.7 + 0.42 * lift - 0.98 * down, -0.1 * lift - 0.28 * ease(fall)], c = Math.cos(tip), s = Math.sin(tip);
  const over = ([x, y, z]) => { if (!lift) return place([x, y, z]); const u = y - HIGH * 0.7; return [mid[0] + x * c - u * s, mid[1] + x * s + u * c, mid[2] + z]; };
  b.sheet('top', Array.from({ length: 30 }, (_, i) => Array.from({ length: N }, (_, j) => { const a = (j / (N - 1)) * TAU, e = crack(a); return over(shell(e + (0.998 - e) * (i / 29), a)); })));
  b.floating = true; b.t = t;
  return b;
}

const DOTS = Array.from({ length: 60 }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / 60; return [Math.acos(-y) / Math.PI, (i * 2.39996 + Math.sin(i * 7) * 0.4 + 40 * TAU) % TAU, 0.012 + 0.02 * Math.abs(Math.sin(i * 5.3))]; });
export const mats = { ...birdMats, shell: { color: '#b97c4e', gloss: 0.42 }, dot: { color: '#8a5632', gloss: 0.42 }, line: { color: '#3a2114', gloss: 0.1 }, lining: { color: '#e4d6c4', gloss: 0.1 } };
export function paint(name, u, up, side, p, body, upper) {
  if (name !== 'low' && name !== 'top') {
    // It comes out wet, and dries to fluff.
    const said = birdPaint(name, u, up, side, p); return Array.isArray(said) && said[0] === 'down' ? ['down', said[1] * (0.72 + 0.3 * grown(body.t, 0.66, 0.92))] : said;
  }
  const a = ((up + 1) / 2) * TAU, e = crack(a), v = name === 'low' ? 0.002 + (e - 0.002) * u : e + (0.998 - e) * u;
  if (!upper) return 'lining';
  const r = Math.sin(v * Math.PI);
  if (body.t < 0.5) { const far = Math.abs(((a - NEAR + 3 * Math.PI) % TAU) - Math.PI), spread = 2.6 * grown(body.t, 0.14, 0.42); if (far < spread && Math.abs(v - e) < 0.0085 * Math.min(1, (spread - far) * 4 + 0.3)) return 'line'; }
  return DOTS.some(([y, b, q]) => Math.hypot((v - y) * 3.1, (Math.abs(((a - b + 3 * Math.PI) % TAU) - Math.PI)) * r) < q) ? 'dot' : ['shell', 0.95 + 0.2 * v];
}
export const creature = { view: { ...bird.view, from: [-4.6, 2.3, 8.2], to: [0.2, 0.62, 0] }, motion: { seconds: 8, frames: 52, once: true }, still: 1, step: 0.06, fill: 0.24, build, mats, paint, base: 'down', cell: 0.0078 };
/** What the lesson says: the whole change, and each step from its share of the time on. */
export const says = "A chick hatches from its egg.";
export const steps = [
  [0, "A chick is growing inside the egg."],
  [0.14, "It taps on the shell, and the shell cracks."],
  [0.46, "The chick pushes the top off."],
  [0.7, "It comes out wet and tired."],
  [0.88, "Soon it is dry and fluffy."],
];
