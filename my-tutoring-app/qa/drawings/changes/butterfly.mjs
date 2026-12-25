/** A monarch caterpillar hangs from a twig, turns into a chrysalis, and comes out as a butterfly. One unit is about 5 cm. */
import { Body, frame } from '../kit/flesh.mjs';
import { TAU, clamp, ease, mix } from '../kit/legs.mjs';
import { BACK, FRONT, build as flying, mats as wingMats, paint as wingPaint } from '../specs/butterfly/model.mjs';

const RAD = Math.PI / 180, grown = (t, a, b) => ease(clamp((t - a) / (b - a))), TWIG = 1.0, N = 60;
/** When each thing happens, as shares of the frames. */
const AT = { hangs: [0.16, 0.32], case: [0.34, 0.5], clear: [0.58, 0.66], opens: [0.66, 0.72], out: [0.68, 0.82], wings: [0.8, 0.93], spread: [0.92, 1] };

/** The caterpillar, and later the case it turns into: a line that starts at its tail, held to the twig, and bends down as it lets go. */
function line(t) {
  const drop = grown(t, ...AT.hangs), change = grown(t, ...AT.case), walk = (1 - grown(t, 0.08, 0.16)), long = mix(1.05, 0.62, change), pts = [];
  let x = 0.36 * walk + 0.02, y = TWIG - 0.1;
  for (let i = 0; i <= N; i++) {
    const u = i / N, curl = drop * (1 - change) * 150 * clamp((u - 0.55) / 0.45) ** 1.3, deg = 180 + 90 * drop * ease(clamp(u * 6 + drop - 0.2)) - curl;
    pts.push([x, y + (1 - drop) * 0.03 * Math.max(0, Math.sin(TAU * (u * 1.2 + t * 22))) ** 2 * walk]);
    x += (long / N) * Math.cos(deg * RAD); y += (long / N) * Math.sin(deg * RAD);
  }
  return { pts, drop, change };
}
const worm = (u) => 0.088 * Math.sqrt(1 - clamp((0.05 - u) / 0.06) ** 2) * (1 - 0.18 * u) * Math.sqrt(1 - clamp((u - 0.95) / 0.056) ** 2);
/** A monarch's case: a short stalk, widest in its upper half, round at the end. */
const pod = (u) => (u < 0.07 ? 0.022 + 0.012 * (u / 0.07) : 0.034 + 0.146 * Math.sin(Math.PI * clamp((u - 0.07) / 0.94) ** 0.68) ** 0.72);

export function build(t = 0) {
  const b = new Body(), { pts, drop, change } = line(t), gone = grown(t, ...AT.out);
  b.floating = true; b.t = t;
  // The twig, with one leaf it was eating.
  const ring = (c, r, n = 14) => Array.from({ length: n }, (_, j) => { const a = (j / n) * TAU; return [c[0], c[1] + r * Math.cos(a), c[2] + r * Math.sin(a)]; });
  b.loft('twig', Array.from({ length: 40 }, (_, i) => { const u = i / 39; return ring([-1.15 + 2.3 * u, TWIG + 0.02 * Math.sin(u * 9) + 0.01, 0], (0.052 - 0.018 * u) * Math.sqrt(1 - clamp((Math.abs(u - 0.5) - 0.48) / 0.0202) ** 2) + 1e-3); }));
  for (const [x, s, l] of [[0.8, 1, 0.5], [-0.78, -1, 0.46]]) b.sheet('leaf', Array.from({ length: 22 }, (_, i) => { const u = i / 21, w = 0.15 * Math.sin(Math.PI * u ** 0.75) ** 0.85; return [-1, -0.6, -0.2, 0.2, 0.6, 1].map(v => [x + s * l * u * 0.8, TWIG + 0.05 + 0.32 * Math.sin(u * 1.9) + v * w * 0.8 + 0.03 * v * v, 0.02 + 0.1 * u + v * w * 0.35]); }));

  const open = grown(t, ...AT.opens), skinAt = (u) => { const k = Math.min(N - 1, Math.floor(u * N)), f = u * N - k; return [0, 1].map(i => mix(pts[k][i], pts[k + 1][i], f)); };
  if (t < AT.opens[0]) {
    const rings = 10, fat = (u) => { const f = (u * rings) % 1; return mix(worm(u) * (0.88 + 0.12 * Math.sin(Math.PI * f) ** 0.6), pod(u), change); };
    b.tube('skin', Array.from({ length: 81 }, (_, i) => { const u = i / 80, p = skinAt(u), r = Math.max(0.004, fat(u)); return [p[0], p[1], 0, r, r]; }), { k: 0.008, steps: 1 });
    if (change < 0.5) { // feet, feelers and an eye, which go with the old skin
      const d = (u) => { const a = skinAt(Math.max(0, u - 0.03)), q = skinAt(Math.min(1, u + 0.03)), l = Math.hypot(q[0] - a[0], q[1] - a[1]); return [(q[0] - a[0]) / l, (q[1] - a[1]) / l]; };
      // Its belly is on the twig's side: to the right of the way it faces.
      const spot = (u, out, z, fwd = 0) => { const p = skinAt(u), [x, y] = d(u); return [p[0] + y * out + x * fwd, p[1] - x * out + y * fwd, z]; };
      for (const s of [1, -1]) {
        for (const u of [0.1, 0.38, 0.47, 0.56, 0.65]) { const a = spot(u, 0.05, s * 0.04), e = spot(u, 0.105, s * 0.05); b.tube('foot', [[...a, 0.03, 0.026], [...e, 0.024, 0.022]], { k: 0.012 }); }
        for (const u of [0.8, 0.86, 0.92]) b.lock('leg', [spot(u, 0.05, s * 0.03), spot(u, 0.1, s * 0.05, 0.01), spot(u, 0.13, s * 0.04, 0.03)], 0.011, { flat: 1, root: 1, tip: 0.5, n: 7 });
        b.lock('feeler', [spot(0.95, -0.06, s * 0.03), spot(0.96, -0.16, s * 0.06, 0.05), spot(0.96, -0.24, s * 0.08, 0.13)], 0.011, { flat: 1, root: 1, tip: 0.5, n: 9 });
        b.lock('feeler', [spot(0.12, -0.06, s * 0.03), spot(0.11, -0.12, s * 0.05, -0.03), spot(0.1, -0.16, s * 0.06, -0.07)], 0.009, { flat: 1, root: 1, tip: 0.5, n: 9 });
      }
    }
  } else {
    // The empty case stays on the twig, split down its front and clear as glass.
    b.loft('husk', Array.from({ length: 34 }, (_, i) => { const u = i / 33, p = skinAt(Math.min(1, u)), r = Math.max(0.004, pod(u)) * 0.94; return Array.from({ length: 24 }, (_, j) => { const a = (j / 24) * TAU; return [p[0] + r * Math.cos(a), p[1], -0.02 + r * Math.sin(a) * (1 - 0.3 * open)]; }); }));
  }
  if (t >= AT.opens[0]) {
    // Head up, back to the child: the flying butterfly's long way is up the picture here.
    const big = 0.55 + 0.45 * gone, wide = 0.3 + 0.7 * grown(t, ...AT.wings), flat = grown(t, ...AT.spread), at = [skinAt(0)[0], mix(TWIG - 0.38, TWIG - 0.5, gone), mix(0.03, 0.2, gone)];
    const to = ([x, y, z]) => [at[0] + z * big, at[1] - x * big, at[2] + y * big], fly = flying(0);
    for (const q of fly.tubes) { q.pts = q.pts.map(p => [...to(p), p[3] * big, p[4] * big]); q.axis = [1, 0, 0]; q.k *= big; b.tubes.push(q); }
    for (const q of fly.meshes) if (q.name !== 'front' && q.name !== 'back') { for (let i = 0; i < q.pos.length; i += 3) { [q.pos[i], q.pos[i + 1], q.pos[i + 2]] = to(q.pos.slice(i, i + 3)); const [x, y, z] = q.nrm.slice(i, i + 3); [q.nrm[i], q.nrm[i + 1], q.nrm[i + 2]] = [z, -x, y]; } b.meshes.push(q); }
    for (const s of [1, -1]) for (const [name, W, x0, y0] of [['back', BACK, 0.04, 0.03], ['front', FRONT, -0.05, 0.05]]) {
      // Folded wings point at the child. They hang soft and small first, then fill out, then open flat.
      const lift = mix(name === 'front' ? 80 : 83, name === 'front' ? 12 : 9, flat) * RAD, soft = 0.5 * (1 - grown(t, ...AT.wings));
      const S = (r, a) => { const L = W.reach(a) * r * wide, out = L * Math.cos(a * RAD), f = L * Math.sin(a * RAD), e = lift + 0.06 * soft * Math.sin(a * 0.2 + r * 9); return to([x0 - f + soft * out * 0.8, y0 + 0.02 + out * Math.sin(e), s * (0.05 + out * Math.cos(e))]); };
      b.sheet(name, Array.from({ length: 40 }, (_, i) => Array.from({ length: 56 }, (_, j) => S(i / 39, W.from + (W.to - W.from) * (j / 55)))));
    }
  }
  return b;
}

export const mats = { ...wingMats, yellow: { color: '#d9b310', gloss: 0.4 }, cream: { color: '#e6e0cf', gloss: 0.4 }, green: { color: '#4f9e55', gloss: 0.6 }, dark: { color: '#3b2a1c', gloss: 0.7 }, gold: { color: '#e0ab2c', gloss: 0.95 }, husk: { color: '#b9c4c4', gloss: 0.8 }, bark: { color: '#6d4a2c', gloss: 0.08 }, leaf: { color: '#4c9a22', gloss: 0.35 } };
export function paint(name, u, up, side, p, body) {
  const t = body.t;
  if (name === 'twig') return ['bark', 1 + 0.16 * Math.sin(p[0] * 60 + 3 * Math.sin(p[1] * 90))];
  if (name === 'leaf') return ['leaf', Math.abs(up) < 0.07 ? 1.35 : 1 - 0.1 * (Math.sin(u * 40 + Math.abs(up) * 6) > 0.8)];
  if (name === 'husk') return ['husk', 0.9 + 0.15 * Math.sin(u * 30)];
  if (name === 'foot' || name === 'leg' || name === 'feeler') return t < AT.opens[0] ? 'black' : wingPaint(name, u, up, side, p);
  if (name !== 'skin') return wingPaint(name, u, up, side, p);
  // The striped skin splits at the head and slides up to the tail. Under it is the green case.
  const change = grown(t, ...AT.case);
  if (u > 1.02 - 1.1 * change) {
    if (Math.abs(u - 0.33) < 0.014 && Math.sin(Math.atan2(side, up) * 14) > -0.2) return 'gold';
    if ([[0.8, 0.7], [0.72, -0.5], [0.88, 0]].some(([a, s]) => Math.hypot((u - a) * 3.4, up - s) < 0.12)) return 'gold';
    // On its last day the case turns clear, and the folded wings show through.
    const clear = grown(t, ...AT.clear);
    if (clear > 0.35 && u > 0.36) { const vein = Math.abs(((up * 2.2 + u * 1.6 + 4) % 0.5) - 0.25) < 0.05; return vein ? 'black' : ['orange', 0.5 + 0.45 * clear]; }
    return clear > 0.35 ? 'dark' : ['green', 1.05 - 0.2 * clear];
  }
  if (u > 0.955) return Math.abs(up) < 0.25 ? 'yellow' : 'black';
  const f = (u * 10) % 1;
  return f < 0.3 ? 'black' : f < 0.44 ? 'cream' : f < 0.6 ? 'yellow' : f < 0.72 ? 'black' : f < 0.86 ? 'cream' : 'yellow';
}
export const creature = { view: { from: [-1.9, 1.3, 7.4], to: [0, 0.45, 0], fov: 18, size: 1000 }, motion: { seconds: 12, frames: 64, once: true }, still: 1, step: 0.06, fill: 0.3, build, mats, paint, base: 'orange', cell: 0.0062 };
/** What the lesson says: the whole change, and each step from its share of the time on. */
export const says = "A caterpillar turns into a butterfly.";
export const steps = [
  [0, "A caterpillar eats and grows."],
  [0.16, "It hangs upside down from a twig."],
  [0.34, "Its skin splits. Under it is a chrysalis."],
  [0.5, "Inside, its body is changing."],
  [0.66, "A butterfly climbs out with small, soft wings."],
  [0.8, "The wings fill out and dry."],
  [0.92, "Now it is a butterfly."],
];
