/**
 * What is under the covers of a machine, for a look `inside` (views.mjs): engines, gears, shafts, pumps, pipes, tanks, wires.
 * Each names its own part, so a view lights it by that name. Metres, like the machines: +x is the back of a vehicle facing left.
 */
import { at, circle } from './solids.mjs';
import { M } from './materials.mjs';

/** Takes parts out of a finished model: a heap of earth, a load that would hide the workings. Call it last. */
export const without = (m, ...parts) => { m.solids = m.solids.filter(s => !parts.includes(s.part)); m.solids.forEach((s, i) => { s.id = i; }); return m; };

/** Pipes, or rods, from point to point with rounded joints. */
export const pipe = (m, part, pts, r, mat = M.steel, n = 16) => m.part(part, () => { for (let i = 1; i < pts.length; i++) { m.rod(pts[i - 1], pts[i], r, mat, { n }); if (i < pts.length - 1) m.ball({ at: pts[i], r, mat }); } });
/** Bent hoses or wires. */
export const hoses = (m, part, runs, r, mat = M.steel) => m.part(part, () => { for (const pts of runs) m.hose({ pts, r, mat, tag: part }); });
/**
 * What runs through a pipe or wire, as pale beads along `path`, for an inside that moves: oil, water, electricity. Without a break with `loop: n`
 * (each bead goes on to the next one's place n times), or only from time a to time b with `during: [a, b]`, each taking `takes` of the movement.
 * `full: true` with `during`: the way is full of beads from a to b, as electricity goes everywhere at once, and `takes` is the time once along it.
 * `t` is the time; nothing is drawn without it. They lie over the part they run in, or over the tags in `over`; a piece that hides them says `over: '<part> bead'`.
 */
export const flow = (m, part, path, { t, loop, during, takes = 0.12, full, gap, r, over = [part], tag = `${part} bead` }) => {
  if (t === undefined) return;
  const far = path.reduce((s, p, i) => [...s, i ? s[i - 1] + Math.hypot(...p.map((v, k) => v - path[i - 1][k])) : 0], []), all = far.at(-1);
  const on = (d) => { const i = Math.max(1, far.findIndex(f => f >= d - 1e-9)), k = (d - far[i - 1]) / (far[i] - far[i - 1] || 1); return path[i].map((v, a) => path[i - 1][a] + (v - path[i - 1][a]) * k); };
  const n = Math.max(1, Math.round(during ? ((during[1] - during[0]) / takes) * (all / gap) : all / gap)), mat = M.white, more = { over, tag, bead: true, noShadow: true };
  if (full) {
    const count = Math.max(1, Math.round(all / gap)), [a, b] = during;
    m.part(part, () => { for (let i = 0; i < count; i++) for (let k = 0; k <= Math.ceil((b - a) / takes); k++) {
      const start = a + (k - i / count) * takes, from = Math.max(a, start), to = Math.min(b, start + takes);
      if (to - from > 0.004) m.ball({ at: on(Math.max(0, Math.min(1, (Math.max(from, Math.min(to, t)) - start) / takes)) * all), r, mat, when: [+from.toFixed(4), +to.toFixed(4)], ...more });
    } });
    return;
  }
  m.part(part, () => { for (let i = 0; i < n; i++) {
    if (loop) { m.ball({ at: on(((i + ((t * loop) % 1)) / n) * all), r, mat, loop, ...more }); continue; }
    const a = during[0] + ((during[1] - during[0] - takes) * i) / Math.max(1, n - 1);
    m.ball({ at: on(Math.max(0, Math.min(1, (t - a) / takes)) * all), r, mat, when: [+a.toFixed(4), +(a + takes).toFixed(4)], ...more });
  } });
};
/** How far round, in degrees, a wheel with `n` equal marks has turned when it steps on by one mark `loop` times. */
export const stepOf = (t, loop, n) => (loop ? ((t * loop) % 1) * (360 / n) : 0);

/** `loop`: its cylinders go up and down that many times in a movement whose time is `t`. A piston engine lying along x: block, head, `n` cylinder caps, oil pan, filters, and a fan at its front unless `fan: false`. */
export function engine(m, { x: [a, b], y: [lo, hi], z = 0, w, n = 6, fan = true, part = 'engine', t = 0, loop }) {
  const h = hi - lo, l = b - a, hw = w / 2, u = Math.min(l, h, w);
  m.part(part, () => {
    m.box({ x: [a + l * 0.06, b - l * 0.06], y: [lo, lo + h * 0.13], z: [z - hw * 0.62, z + hw * 0.62], bevel: u * 0.03, mat: M.dark });
    m.box({ x: [a, b], y: [lo + h * 0.13, lo + h * 0.62], z: [z - hw, z + hw], bevel: u * 0.05, r: u * 0.07, mat: M.steel });
    m.box({ x: [a + l * 0.04, b - l * 0.04], y: [lo + h * 0.62, lo + h * 0.88], z: [z - hw * 0.8, z + hw * 0.8], bevel: u * 0.05, r: u * 0.05, mat: M.dark });
    const p = l * 0.92 / n;
    for (let i = 0; i < n; i++) { const x = a + l * 0.04 + p * (i + 0.5); m.move(at(x, lo + h * 0.88, z), () => m.ext({ pts: circle(Math.min(p * 0.38, hw * 0.55), 22), axis: 'y', from: 0, to: h * (0.12 + (loop ? 0.06 * (1 + Math.sin(2 * Math.PI * (((t * loop) % 1) + (i % 4) / 4))) : 0)), bevel: u * 0.03, mat: M.worn, loop })); m.rod([x, lo + h * 0.72, z + hw * 0.8], [x, lo + h * 0.72, z + hw * 1.08], p * 0.17, M.worn, { n: 10 }); }
    m.rod([a + l * 0.08, lo + h * 0.72, z + hw * 1.14], [b - l * 0.08, lo + h * 0.72, z + hw * 1.14], h * 0.075, M.steel, { n: 14, bevel: u * 0.02 });
    for (const k of [0.3, 0.52]) m.rod([a + l * k, lo + h * 0.2, z + hw * 1.13], [a + l * k, lo + h * 0.48, z + hw * 1.13], hw * 0.13, M.worn, { n: 16, bevel: u * 0.02 });
    if (fan) { const x = a - u * 0.14, c = lo + h * 0.5, r = Math.min(h, w) * 0.52; m.rod([x, c, z], [a, c, z], u * 0.07, M.worn, { n: 14 }); for (let i = 0; i < 6; i++) { const q = (i / 6) * 2 * Math.PI, e = [Math.cos(q), Math.sin(q)], f = [-e[1], e[0]], s = u * 0.07; m.ext({ pts: [[0.12, -0.6], [1, -1.3], [1, 1.3], [0.12, 0.6]].map(([k, v]) => [-z + e[0] * r * k + f[0] * s * v, c + e[1] * r * k + f[1] * s * v]), axis: 'x', from: x - u * 0.03, to: x, mat: M.worn }); } }
  });
}
/** A case of gears on the end of an engine, wide at the engine (`from`) and narrow at the far end. */
export function gearbox(m, { x: [a, b], y, z = 0, r, part = 'gears' }) {
  const l = b - a, cut = (k0, k1, q, mat) => m.rod([a + l * k0, y, z], [a + l * k1, y, z], r * q, mat, { n: 32, bevel: r * 0.08 });
  m.part(part, () => { cut(0, 0.2, 1, M.dark); cut(0.2, 0.62, 0.78, M.steel); cut(0.62, 0.7, 0.86, M.worn); cut(0.7, 1, 0.55, M.steel); });
}
/** A turning shaft along any line, with a joint at each end. */
export const shaft = (m, a, b, r, part = 'shaft') => m.part(part, () => { m.rod(a, b, r, M.steel, { n: 18 }); for (const p of [a, b]) m.ball({ at: p, r: r * 1.6, mat: M.worn }); });
/** An axle from wheel to wheel, with the round gear case in its middle unless `gear: false`. */
export const axle = (m, { x, y, w, r, gear = true, part = 'axle' }) => m.part(part, () => {
  if (!gear) m.rod([x, y, -w], [x, y, w], r, M.steel, { n: 18 });
  else { m.rod([x, y, -w], [x, y, -r * 2], r, M.steel, { n: 18 }); m.rod([x, y, r * 2], [x, y, w], r, M.steel, { n: 18 }); m.ball({ at: [x, y, 0], r: r * 3, mat: M.worn }); }
  for (const s of [-1, 1]) m.rod([x, y, s * w], [x, y, s * (w + r * 0.8)], r * 2, M.worn, { n: 24, bevel: r * 0.2 });
});
/** An oil pump along x. */
export const pump = (m, { x: [a, b], y, z = 0, r, part = 'pump' }) => m.part(part, () => { const l = b - a; m.rod([a, y, z], [a + l * 0.25, y, z], r * 0.62, M.dark, { n: 24, bevel: r * 0.08 }); m.rod([a + l * 0.25, y, z], [a + l * 0.8, y, z], r, M.steel, { n: 32, bevel: r * 0.15 }); m.rod([a + l * 0.8, y, z], [b, y, z], r * 0.6, M.dark, { n: 24, bevel: r * 0.1 }); });
/** An electric motor along x (or z): a ribbed barrel with its shaft sticking out. */
export const motor = (m, { from, to, r, part = 'motor', ribs = 5 }) => m.part(part, () => {
  const p = (k) => from.map((v, i) => v + (to[i] - v) * k);
  m.rod(p(-0.16), p(0), r * 0.22, M.chrome, { n: 14 }); m.rod(p(0), p(0.12), r * 0.86, M.dark, { n: 32, bevel: r * 0.08 });
  for (let i = 0; i < ribs; i++) { const k = 0.12 + (i / ribs) * 0.76, s = 0.76 / ribs; m.rod(p(k), p(k + s * 0.62), r, M.steel, { n: 32, bevel: r * 0.05 }); m.rod(p(k + s * 0.62), p(k + s), r * 0.88, M.dark, { n: 32 }); }
  m.rod(p(0.88), p(1), r * 0.8, M.dark, { n: 32, bevel: r * 0.12 });
});
/** A tank or box with straps round it. */
export const tank = (m, { x, y, z, part = 'tank', straps = 2, mat = M.steel }) => m.part(part, () => {
  const u = Math.min(x[1] - x[0], y[1] - y[0], z[1] - z[0]);
  m.box({ x, y, z, bevel: u * 0.07, r: u * 0.14, mat });
  for (let i = 0; i < straps; i++) { const c = x[0] + ((x[1] - x[0]) * (i + 0.5)) / straps; m.box({ x: [c - u * 0.05, c + u * 0.05], y: [y[0] + u * 0.05, y[1] - u * 0.05], z: [z[1], z[1] + u * 0.04], bevel: u * 0.01, mat: M.dark }); }
});
/** A battery: a case with cells marked on it and two posts. */
export const battery = (m, { x, y, z, part = 'battery', cells = 6, posts = true }) => m.part(part, () => {
  const u = Math.min(x[1] - x[0], y[1] - y[0], z[1] - z[0]), w = (x[1] - x[0]) / cells;
  m.box({ x, y, z, bevel: u * 0.06, r: u * 0.06, mat: M.steel });
  for (let i = 0; i < cells; i++) m.box({ x: [x[0] + w * (i + 0.12), x[0] + w * (i + 0.88)], y: [y[0] + (y[1] - y[0]) * 0.18, y[0] + (y[1] - y[0]) * 0.82], z: [z[1], z[1] + u * 0.05], bevel: u * 0.012, mat: M.dark });
  if (posts) for (const k of [0.2, 0.8]) m.rod([x[0] + (x[1] - x[0]) * k, y[1], (z[0] + z[1]) / 2], [x[0] + (x[1] - x[0]) * k, y[1] + u * 0.22, (z[0] + z[1]) / 2], u * 0.12, M.chrome, { n: 16 });
});
/** The outline of a toothed wheel. */
export const cog = (r, teeth, deep = 0.14, turn = 0) => Array.from({ length: teeth * 4 }, (_, i) => { const a = ((i + turn) / (teeth * 4)) * 2 * Math.PI, q = i % 4 < 2 ? r : r * (1 - deep); return [q * Math.cos(a), q * Math.sin(a)]; });
/** A toothed wheel that faces the child, with holes in it. `deg`: how far round it has turned. */
export const gear = (m, { x, y, r, teeth, z: [a, b], part = 'gears', mat = M.steel, turn = 0, deg = 0, arms = 4, more = {} }) => m.part(part, () => m.move(at(x, y, 0, deg), () => {
  const hole = Array.from({ length: arms }, (_, i) => circle(r * 0.2, 16, r * 0.47 * Math.cos((i + 0.5) / arms * 2 * Math.PI), r * 0.47 * Math.sin((i + 0.5) / arms * 2 * Math.PI)));
  m.ext({ pts: cog(r, teeth, Math.min(0.2, 3.2 / teeth), turn), holes: hole, from: a, to: b, bevel: r * 0.02, mat, crease: 10, ...more }); m.ext({ pts: circle(r * 0.16, 20), from: b, to: b + (b - a) * 0.6, bevel: r * 0.02, mat: M.worn, ...more });
}));
/** A chair in a cab or a row of them. */
export const seat = (m, { x, y, z: [z0, z1], s = 1, part = 'seats' }) => m.part(part, () => { m.box({ x: [x - 0.24 * s, x + 0.2 * s], y: [y, y + 0.13 * s], z: [z0, z1], bevel: 0.03 * s, r: 0.05 * s, mat: M.steel }); m.move(at(x + 0.2 * s, y + 0.04 * s, 0, -8), () => m.box({ x: [0, 0.12 * s], y: [0, 0.72 * s], z: [z0, z1], bevel: 0.03 * s, r: 0.05 * s, mat: M.steel })); });
/** A steering wheel in front of a driver, and its column going down to the front wheels. */
export const steering = (m, { at: [x, y, z], foot, r = 0.19, part = 'steering' }) => m.part(part, () => {
  const ring = (q, w) => m.move(at(x, y, z, 62), () => m.ext({ pts: circle(q, 32), holes: [circle(q - w, 32)], axis: 'y', from: -0.02, to: 0.02, bevel: 0.008, mat: M.worn, convex: false }));
  ring(r, r * 0.2); m.move(at(x, y, z, 62), () => m.box({ x: [-r * 0.85, r * 0.85], y: [-0.015, 0.015], z: [-r * 0.12, r * 0.12], mat: M.worn })); m.rod([x, y, z], foot, 0.025, M.steel, { n: 10 });
});

