/**
 * The living farm. One place, one clock: the sun and moon, the weather and the animals' day all follow it.
 *   const farm = await startFarm(canvas, await loadMeshes('farm.meshes')); farm.start();   farm.setHour(18); farm.setWeather('rain'); farm.visit('cow'); farm.travel(3);
 * Metres; x is east, z is south, y is up. An animal's drawing faces -x.
 */
import { Stage, clamp, dice, mix, mix3, readMeshes, smooth, turn, unit } from './engine.js';

const TAU = Math.PI * 2, POND = [-25, 9], POND_Y = -0.42, BARN = [4.6, 7.5, 3.5, 1];
const shore = (a) => 8.6 + 1.3 * Math.sin(a * 2 + 0.6) + 0.8 * Math.sin(a * 3 + 2) + 0.35 * Math.sin(a * 7);
const pondAt = (x, z) => { const dx = x - POND[0], dz = z - POND[1], d = Math.hypot(dx, dz); return d - shore(Math.atan2(dz, dx)); }; // metres from the water's edge
export function height(x, z) {
  const r = Math.hypot(x, z), flat = smooth(14, 46, r) * smooth(3, 22, pondAt(x, z));
  let h = flat * (1.5 * Math.sin(x * 0.031 + 1) * Math.cos(z * 0.034) + 0.55 * Math.sin(x * 0.07 + z * 0.052));
  const a = Math.atan2(z, x); h += smooth(66, 190, r) * (15 + 9 * Math.sin(a * 3 + 1) + 5 * Math.sin(a * 7 + 2));
  const p = pondAt(x, z); if (p < 2.5) h = mix(h, POND_Y - 0.9 * smooth(-0.3, -5, p) - 0.02, smooth(2.5, -0.35, p));
  return h;
}

// The way through the farm: the eye's place (height above the ground) and what it looks at.
const WAY = [
  [[9, 3.4, 33], [0, 2.6, 0]], [[3, 2.1, 20], [0, 2.3, 0]], [[0, 1.75, 11.5], [0, 1.7, -2]], [[0, 1.65, 1.5], [0, 1.5, -12]], [[-0.5, 1.75, -11.5], [-13, 0.7, -21]],
  [[-8, 1.9, -20], [-22, 0.4, -19]], [[-20, 2.2, -10.5], [-27, 0.3, -2]], [[-36.5, 1.9, 1], [-25, -0.2, 9]], [[-36, 1.7, 18], [-20, 0.6, 8]], [[-20, 1.8, 24.5], [-9, 0.8, 15]], [[-8, 1.9, 24], [-7, 0.5, 13]],
  [[4, 2.4, 37], [22, 1, 24]], [[20, 2.1, 38], [28, 0.7, 24]], [[38, 2.2, 38], [30, 0.8, 23]], [[50, 2.5, 25], [28, 1.4, 14]], [[50, 2.8, 2], [33, 0.6, -20]], [[34, 2.4, -7], [30, 0.6, -24]], [[17, 2.4, 6], [14, 1.4, -10]],
];
const N = WAY.length, spline = (k, t) => { const i = Math.floor(t), s = t - i, P = (j) => WAY[(((i + j) % N) + N) % N][k], [a, b, c, d] = [P(-1), P(0), P(1), P(2)]; return b.map((_, q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * s + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * s * s + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * s ** 3)); };

const LANES = [[[9, 33], [3, 20], [0, 11], [0, -11], [-3, -16], [-8, -20], [-20, -10.5], [-33, -4]], [[3, 20], [-8, 23.5], [-20, 25], [-37, 19]], [[9, 33], [20, 38.5], [40, 38.5], [51, 25], [51, 2], [34, -7], [17, 5], [3, 17]], [[9, 33], [12, 60], [30, 120]], [[17, 5], [15, -3]]];
const FIELD = [13, -47, 56, -13], PEN = [16, 11, 46, 34]; // x0, z0, x1, z1
const toLine = (x, z, L) => { let m = 1e9; for (let i = 0; i < L.length - 1; i++) { const [a, b] = [L[i], L[i + 1]], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)); m = Math.min(m, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)); } return m; };
const inBox = (x, z, [a, b, c, d], soft) => smooth(0, soft, Math.min(x - a, c - x, z - b, d - z));

export async function startFarm(canvas, file, { onTick, lesson } = {}) {
  const stage = new Stage(canvas), r = dice(41), list = readMeshes(file); stage.meshes(list);
  const at = (x, z, s = 1, t = 0, lean = 0, dy = 0) => [x, height(x, z) + dy, z, s, t, lean, r()];

  // ── Things that stand still ──
  const oaks = [[-13, 26], [12, -9], [-14, -8], [38, 7], [53, 15], [-41, 20], [-6, -29], [15, 44], [44, 45], [-30, -30], [58, -4], [-42, -8]].map(([x, z]) => at(x, z, 1.05 + 0.4 * r(), r() * TAU));
  const poplars = Array.from({ length: 9 }, (_, i) => at(12.5 + i * 5.4, -51 - r() * 1.5, 1.05 + 0.25 * r(), r() * TAU));
  const fruit = [[20, -8.5], [24, -9.5], [22.5, -4.6], [27, -5.5], [26.5, -0.5], [22.3, 0.3], [31, -1.2]].map(([x, z]) => at(x, z, 1.05 + 0.2 * r(), r() * TAU));
  const woods = [];
  for (let i = 0; i < 420; i++) { const a = r() * TAU, d = 66 + 120 * r() ** 0.8, x = d * Math.cos(a), z = d * Math.sin(a); if (noiseish(x, z) < 0.1 || toLine(x, z, LANES[3]) < 6) continue; woods.push(at(x, z, 0.9 + 0.7 * r(), r() * TAU)); }
  function noiseish(x, z) { return Math.sin(x * 0.045 + 2) * Math.cos(z * 0.05) + 0.45 * Math.sin(x * 0.11 + z * 0.09); }
  const fences = [], run = (x0, z0, x1, z1, skip = () => false) => { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.round(l / 2.5), yaw = Math.atan2(-(z1 - z0), x1 - x0); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = mix(x0, x1, t), z = mix(z0, z1, t); if (skip(i, n)) continue; const h0 = height(mix(x0, x1, i / n), mix(z0, z1, i / n)), h1 = height(mix(x0, x1, (i + 1) / n), mix(z0, z1, (i + 1) / n)); fences.push([x, (h0 + h1) / 2, z, l / n / 2.5, yaw, Math.atan2(h1 - h0, l / n), r()]); } };
  run(PEN[0], PEN[1], PEN[2], PEN[1]); run(PEN[2], PEN[1], PEN[2], PEN[3]); run(PEN[2], PEN[3], PEN[0], PEN[3]); run(PEN[0], PEN[3], PEN[0], PEN[1], (i) => i === 4);
  run(-38, -33, -8, -33); run(-38, -33, -42, -14); run(5.5, -9.5, 11, -9.5); run(-5.2, 7.2, -5.2, 1, () => true);
  const sunflowers = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 22; i++) sunflowers.push(at(16 + i * 1.02 + r() * 0.3, -14.6 - j * 1.05 + r() * 0.3, 0.42 + 0.1 * r(), 0.25 + (r() - 0.5) * 0.7));
  const pumpkins = []; for (let i = 0; i < 26; i++) pumpkins.push(at(41 + 12 * r(), -14.5 - 7 * r(), 0.13 + 0.11 * r(), r() * TAU, 0, -0.02));
  const bales = [[-9, -14], [39, -36], [47, -28], [30, -41], [50, -40], [-31, -24]].map(([x, z]) => at(x, z, 1, r() * TAU)).concat([[9.2, 15, 0], [10.53, 15.1, 0], [9.86, 15.05, 1.13], ...(lesson ? [[2.4, 15.4, 0]] : [])].map(([x, z, y]) => at(x, z, 1, 0.12, 0, y)));
  const stones = Array.from({ length: 34 }, (_, i) => { const a = (i / 34) * TAU + r() * 0.15, d = shore(a) + 0.15 + r() * 0.7; return at(POND[0] + d * Math.cos(a), POND[1] + d * Math.sin(a), 0.35 + 0.8 * r() ** 2, r() * TAU, 0, -0.05); });
  const reeds = Array.from({ length: 26 }, (_, i) => { const a = 2.4 + (i / 26) * 3.1 + r() * 0.1, d = shore(a) - 0.4 + r() * 0.9; return at(POND[0] + d * Math.cos(a), POND[1] + d * Math.sin(a), 0.7 + 0.4 * r(), r() * TAU, 0, -0.1); });
  const tulips = Array.from({ length: 46 }, (_, i) => at(9.6 + (i % 23) * 0.42 + r() * 0.12, -6.6 + (i > 22 ? 0.4 : 0) + r() * 0.15, 0.13 + 0.03 * r(), r() * 0.8));
  const big = (mesh, places, o = {}) => Object.assign(stage.scatter(mesh, places, o), { big: true });
  const barnSet = big('barn', [[0, 0, 0, 1, 0, 0, 0.5]], { near: 60, window: 1, nodes: [turn(1, 0), turn(1, 0), turn(1, 0)] });
  big('house', [at(14.5, -11, 2.0, -0.35)], { near: 40, window: 1 }); big('oak', oaks, { near: 15 }); big('poplar', poplars, { near: 12 }); big('fruit', fruit, { near: 12 }); big('farTree', woods, { near: 40, cast: false });
  const pump = big('windpump', [at(-11.5, 1, 1, 0.5)], { near: 40, nodes: [turn(1, 0), turn(1, 0), turn(1, 0)] });
  big('fence', fences, { near: 26 }); big('bale', bales, { near: 14 }); big('coop', [at(-9, 12.5, 1.05, 0.5)], { near: 30, window: 0.8 });
  const S = (m, p, near) => stage.scatter(m, p, { near, far: 70 });
  S('stack', [[-3.4, 0, -5, 1, 0.3, 0, 0.2], [3.5, 0, 4.6, 1, 2, 0, 0.7], [3.5, 0, -5.2, 0.95, 4, 0, 0.4], [-2.75, 4.02, 2, 0.85, 1, 0, 0.4], [2.75, 4.02, -1, 0.85, 5, 0, 0.6], [2.8, 4.02, 4, 0.85, 3, 0, 0.1]], 16); S('trough', [at(18.2, 20, 1, 1.57), at(-7.5, -13, 0.8, 0.4)], 20); S('sunflower', sunflowers, 11); S('pumpkin', pumpkins, 12); S('stone', stones, 14); S('reeds', reeds, 16); S('tulip', tulips, 9); S('wagon', [lesson ? at(13.6, 6.5, 1.5, 2.6) : at(-4.8, 15.8, 1.5, 2.6)], 18); S('bucket', [at(2.6, 8.6, 0.17, 1), [-1.95, 0, 3.4, 0.17, 0, 0, 0.5]], 9); S('log', [at(-15.5, 19, 0.8, 0.7), at(-6, -24, 0.8, 2)], 14);

  // ── The ground: which part is path, crop, mud and long grass, and where trees and walls keep the sky off ──
  const shades = [...oaks.map(p => [p[0], p[2], 3.4 * p[3], 0.5]), ...fruit.map(p => [p[0], p[2], 2.2, 0.45]), ...poplars.map(p => [p[0], p[2], 2, 0.5]), ...bales.map(p => [p[0], p[2], 1.3, 0.6]), [14.5, -11, 6, 0.55], [-9, 12.5, 2, 0.6]];
  stage.land(height, (x, z) => {
    const lane = Math.min(...LANES.map(l => toLine(x, z, l))), wet = pondAt(x, z), field = inBox(x, z, FIELD, 2) * (z < -13.4 ? 1 : 0), yard = Math.hypot(x * 0.8, z - 12) < 7 ? smooth(7, 3, Math.hypot(x * 0.8, z - 12)) : 0;
    let open = 1; for (const [a, b, d, k] of shades) { const q = Math.hypot(x - a, z - b); if (q < d) open *= 1 - k * smooth(d, d * 0.2, q); } const bx = Math.max(Math.abs(x) - 4.6, Math.abs(z) - 7.5); if (bx < 1.6) open *= 0.55 + 0.45 * smooth(-0.2, 1.6, bx); if (bx < -0.2) open = 1;
    const mown = Math.max(inBox(x, z, PEN, 1), smooth(20, 8, Math.hypot(x, z)), smooth(4, 1, lane)), long = clamp(0.55 + 0.3 * Math.sin(x * 0.13 + 1) * Math.cos(z * 0.11) - 0.55 * mown + 0.4 * smooth(5, 1, Math.abs(wet - 1.5)));
    const coop = smooth(4.2, 1.5, Math.hypot(x + 9, z - 14)), gate = smooth(3.5, 1, Math.hypot(x - 17, z - 21));
    return [Math.max(smooth(1.75, 0.7, lane), yard), field, Math.max(smooth(0.9, 0.1, wet), coop * 0.62, gate * 0.75, smooth(4, 2, Math.hypot(x - 10.6, z - 5.4)) * 0.9), long, open, 0, wet < 0.3 || (bx < 0.15) || inBox(x, z, [FIELD[0], FIELD[1], FIELD[2], -13.5], 0.5) > 0.4 ? 1 : 0, 0];
  });
  stage.water([POND[0], POND_Y, POND[1]], (a) => shore(a) + 0.45);
  stage.flies(Array.from({ length: 150 }, (_, i) => { const a = r() * TAU, d = i < 90 ? shore(a) + r() * 6 - 1 : 8 + 26 * r(), c = i < 90 ? POND : [0, 6], x = c[0] + d * Math.cos(a), z = c[1] + d * Math.sin(a); return [x, height(x, z) + 0.5 + 1.5 * r(), z, r()]; }));

  // Where an animal can walk: a grid of half metres, shut where walls, fences, trunks, bales and water are.
  const G = 0.5, G0 = [-50, -58], GW = 220, GH = 220, shut = new Uint8Array(GW * GH), cellOf = (x, z) => { const i = Math.round((x - G0[0]) / G), j = Math.round((z - G0[1]) / G); return i < 0 || j < 0 || i >= GW || j >= GH ? -1 : j * GW + i; }, spot = (c) => [G0[0] + (c % GW) * G, G0[1] + Math.floor(c / GW) * G];
  {
    const disc = (x, z, d) => { for (let i = -d; i <= d; i += G / 2) for (let j = -d; j <= d; j += G / 2) if (i * i + j * j <= d * d) { const c = cellOf(x + i, z + j); if (c >= 0) shut[c] = 1; } }, wall = (x0, z0, x1, z1, d) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.25); for (let i = 0; i <= n; i++) disc(mix(x0, x1, i / n), mix(z0, z1, i / n), d); };
    for (let c = 0; c < shut.length; c++) if (pondAt(...spot(c)) < 0.6) shut[c] = 1;
    for (const p of oaks) disc(p[0], p[2], 1.1); for (const p of fruit) disc(p[0], p[2], 0.8); for (const p of bales) if (p[1] < height(p[0], p[2]) + 0.5) disc(p[0], p[2], 1.5);
    for (const q of [[-9, 12.5, 1.5], [14.5, -11, 5], [-11.5, 1, 1.5], [-4.8, 15.8, 1.5], [18.2, 20, 1.3], [-7.5, -13, 1.2], [-15.5, 19, 1.6], [-6, -24, 1.6]]) disc(...q);
    for (const f of fences) wall(f[0] - 1.25 * Math.cos(f[4]), f[2] + 1.25 * Math.sin(f[4]), f[0] + 1.25 * Math.cos(f[4]), f[2] - 1.25 * Math.sin(f[4]), 0.45);
    for (const a of [-1, 1]) { wall(a * 4.6, -7.5, a * 4.6, 7.5, 0.6); for (const b of [-1, 1]) wall(a * 2.1, b * 7.5, a * 4.6, b * 7.5, 0.5); for (const [z0, z1] of [[-4.6, -0.95], [0.95, 4.6]]) wall(a * 2.3, z0, a * 2.3, z1, 0.3); for (const z of [-2, 2]) wall(a * 2.3, z, a * 4.6, z, 0.3); /* the stalls */ }
  }
  const free = (x, z) => { const c = cellOf(x, z); if (c >= 0 && !shut[c]) return c; for (let d = 1; d < 9; d++) { let best = -1, far = 1e9; for (let i = -d; i <= d; i++) for (let j = -d; j <= d; j++) { const e = cellOf(x + i * G, z + j * G); if (e >= 0 && !shut[e] && i * i + j * j < far) { far = i * i + j * j; best = e; } } if (best >= 0) return best; } return -1; };
  const clear = (x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.2); for (let i = 1; i <= n; i++) { const c = cellOf(mix(x0, x1, i / n), mix(z0, z1, i / n)); if (c < 0 || shut[c]) return false; } return true; };
  /** The corners to walk by from one place to another (A*), ending as near the place as it can stand. */
  function route(x0, z0, x1, z1) {
    const from = free(x0, z0), to = free(x1, z1); if (from < 0 || to < 0) return []; const end = cellOf(x1, z1) === to ? [x1, z1] : spot(to); if (clear(x0, z0, ...end)) return [end];
    const cost = new Map([[from, 0]]), back = new Map(), open = [[0, from]], [ex, ez] = [to % GW, Math.floor(to / GW)];
    const push = (q) => { let i = open.push(q) - 1; while (i) { const p = (i - 1) >> 1; if (open[p][0] <= q[0]) break; open[i] = open[p]; i = p; } open[i] = q; }, pop = () => { const top = open[0], q = open.pop(); if (open.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= open.length) break; if (c + 1 < open.length && open[c + 1][0] < open[c][0]) c++; if (open[c][0] >= q[0]) break; open[i] = open[c]; i = c; } open[i] = q; } return top; };
    while (open.length) { const c = pop()[1]; if (c === to) break; const i = c % GW, j = Math.floor(c / GW), g = cost.get(c); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const I = i + a, J = j + b, e = J * GW + I; if ((!a && !b) || I < 0 || J < 0 || I >= GW || J >= GH || shut[e] || (a && b && (shut[c + a] || shut[c + b * GW]))) continue; const n = g + (a && b ? 1.414 : 1); if (n < (cost.get(e) ?? 1e9)) { cost.set(e, n); back.set(e, c); push([n + Math.hypot(I - ex, J - ez), e]); } } }
    if (!back.has(to)) return []; const all = [end]; for (let c = to; c !== from; c = back.get(c)) all.unshift(spot(c)); const out = []; let at = [x0, z0]; for (let i = 0; i < all.length; ) { let k = i; while (k + 1 < all.length && clear(...at, ...all[k + 1])) k++; at = all[k]; out.push(at); i = k + 1; } return out;
  }

  // ── The animals ──
  const KIND = { // scale, metres in one round of steps, seconds of one round, how far off it can be picked
    cow: [1, 1.1, 1.5, 1.1], horse: [1, 1.48, 1.2, 1.3], sheep: [0.56, 0.47, 0.95, 0.6], pig: [0.72, 0.53, 0.95, 0.6], goat: [0.68, 0.62, 1.05, 0.7], dog: [0.56, 0.72, 0.62, 0.6], cat: [0.29, 0.28, 0.85, 0.4], hen: [0.4, 0.24, 0.7, 0.4], rooster: [0.46, 0.28, 0.75, 0.5], chick: [0.17, 0.07, 0.35, 0.25], duck: [0.42, 0.17, 0.7, 0.45], rabbit: [0.32, 0.5, 1.1, 0.35], owl: [0.5, 1, 5, 0.6], butterfly: [0.13, 1, 0.45, 0.3], bat: [0.42, 1, 0.42, 0.4],
  };
  const beasts = [];
  /** `home`: x, z and how far it strays. `bed`: where it sleeps. `dry`: where it waits out the rain. */
  const add = (kind, home, o = {}) => { const [scale, stride, beat, size] = KIND[kind], a = r() * TAU, d = home[2] * Math.sqrt(r()) * 0.8, x = o.x ?? home[0] + d * Math.cos(a), z = o.z ?? home[1] + d * Math.sin(a), b = { mesh: kind, kind, scale: scale * (o.size ?? 1), stride: stride * (o.size ?? 1), beat, pick: size * (o.size ?? 1), home, x, z, y: height(x, z), yaw: r() * TAU, seed: r(), phase: r(), own: r(), wait: 1 + r() * 6, mode: 'stand', want: 'stand', lean: 0, k: 0, pose: { a: ['stand', 0], b: ['stand', 0], k: 0 }, far: 90, near: kind === 'horse' || kind === 'cow' ? 13 : 8, ...o }; beasts.push(b); stage.agents.push(b); return b; };
  const pen = [30, 22, 10];
  add('cow', pen, { x: 24, z: 27, yaw: 0.4, bed: [36, 16] }); add('cow', pen, { x: 31, z: 22, yaw: 2.6, bed: [39, 18] }); add('cow', pen, { x: 38, z: 27, yaw: -0.6, bed: [37, 20], size: 0.95 }); add('cow', pen, { x: 27, z: 24.5, size: 0.56, yaw: 0.2, bed: [34.6, 17.4] });
  add('horse', [26, 16, 6], { x: 22, z: 17, yaw: 0.6, bed: [3.35, 0.3, 1.57], dry: [3.35, 0.3, 1.57] });
  for (let i = 0; i < 5; i++) add('sheep', [-21, -20.5, 7], { x: -15 - i * 3, z: -20 + 3 * Math.sin(i * 2.1), size: i === 4 ? 0.62 : 0.95 + 0.1 * r(), bed: [-23.5 + (i % 3) * 1.7, -24.5 + Math.floor(i / 3) * 1.8] });
  add('pig', [10.6, 5.6, 2.2], { x: 10, z: 6, yaw: 1.2, bed: [-3.5, -0.4], dry: [-3.5, -0.4] }); add('pig', [10.6, 5.6, 2.2], { x: 11.5, z: 4.6, yaw: 2.4, size: 0.62, bed: [-3.6, 3.7], dry: [-3.6, 3.7] });
  add('goat', [-9.5, -16, 4], { x: -9, z: -17, yaw: 2.4, bed: [-7, -11], dry: [-3.4, -3.3, 1.6] });
  const hens = [0, 1, 2].map(i => add('hen', [-7.5, 16.5, 4.2], { bed: [-8.2 + i * 0.2, 14.4], indoors: true, size: 0.95 + 0.1 * i })); for (let i = 0; i < 4; i++) add('chick', [0, 0, 0.7], { lead: hens[0], indoors: true, x: hens[0].x + i * 0.2, z: hens[0].z, bed: [-8.2, 14.4] });
  const cock = add('rooster', [9.9, 14.9, 0], { x: 9.86, z: 15.2, y: 2.49, perch: true, yaw: 0.9 });
  add('dog', [2, 14, 7], { x: 4, z: 16, yaw: 1.2, bed: [1.55, 8.6], dry: [1.3, 5.5] }); add('cat', [5, 11, 5], { x: 6, z: 12.5, yaw: 0.3, bed: [2.9, 6.6], dry: [2.6, 6.4] });
  for (let i = 0; i < 4; i++) add('duck', [POND[0], POND[1], 5.5], { swim: true, size: i ? 0.95 : 1.05, x: POND[0] + 3 * Math.cos(i * 1.7), z: POND[1] + 3 * Math.sin(i * 1.7) });
  add('rabbit', [-13, -13, 5], { hop: true }); add('rabbit', [11, 24, 5], { hop: true, size: 0.9 });
  add('owl', [-14, -8, 0], { x: -13.45, z: -7.7, y: height(-14, -8) + 2.35, perch: true, yaw: 2.4, still: true }); // its branch grows from the oak
  for (let i = 0; i < 7; i++) add('butterfly', i < 4 ? [15, -6.2, 5] : [-14, 21, 6], { fly: 'day' }); for (let i = 0; i < 5; i++) add('bat', [0, 6, 13], { fly: 'night' });
  if (lesson) for (const b of beasts.splice(0)) { stage.agents.splice(stage.agents.indexOf(b), 1); if (['cow', 'duck', 'owl', 'bat'].includes(b.kind)) { beasts.push(b); stage.agents.push(b); } } // a lesson brings its own animals
  const tractor = { mesh: 'tractor', kind: 'tractor', scale: 1, x: 30, z: -30, y: 0, yaw: 0, near: 24, far: 160, pick: 1.8, window: 0.5, pose: { a: ['still', 0], k: 0 }, nodes: [turn(1, 0), turn(1, 0), turn(1, 0)], seed: 0.5, go: 0, roll: 0 }; stage.agents.push(tractor);
  const FURROW = []; for (let i = 0; i < 6; i++) { const z = -20.5 - i * 4.2, e = i % 2 ? [51, 18] : [18, 51]; FURROW.push([e[0], z], [e[1], z]); } FURROW.push([15.5, -41.5], [14.6, -30]);

  // ── The state of the day ──
  const s = { hour: 9.2, want: null, flow: 1 / 24, weather: 'sun', cloud: 0.3, rain: 0, flakes: 0, wet: 0, snow: 0, wind: 0.35, bow: 0, windTime: 0, t: 0, way: 0, speed: 0, idle: 0, up: 0, visit: null, orbit: 0, orbitUp: 0.25, zoom: 1, blend: 0, eye: [9, 3.4, 33], to: [0, 2.6, 0], sinceRain: 99 };
  const SKY = { sun: [0.42, 0, 0, 0.35], cloud: [0.78, 0, 0, 0.45], rain: [0.98, 1, 0, 0.6], snow: [0.9, 0, 1, 0.25], wind: [0.5, 0, 0, 1.35] };
  const w = { barn: BARN, lamps: new Float32Array(16), lampC: new Float32Array(12), rings: new Float32Array(24) };

  function light(dt) {
    const go = (k, v, sec) => { s[k] += (v - s[k]) * (1 - Math.exp(-dt / sec)); }, [cloud, rain, flakes, wind] = SKY[s.weather];
    go('cloud', cloud, 1.6); go('rain', rain && s.cloud > 0.75 ? rain : 0, 1.1); go('flakes', flakes && s.cloud > 0.6 ? 1 : 0, 1.2); go('wind', wind, 1.5); go('wet', s.rain > 0.3 ? 1 : 0, s.rain > 0.3 ? 5 : 16); go('snow', s.flakes > 0.4 ? 1 : 0, s.flakes > 0.4 ? 9 : 5);
    s.sinceRain = s.rain > 0.5 ? 0 : s.sinceRain + dt; s.windTime += dt * (0.5 + 1.1 * s.wind); s.t += dt;
    if (s.want !== null) { let d = ((s.want - s.hour + 36) % 24) - 12; s.hour += d * (1 - Math.exp(-dt / 0.35)); if (Math.abs(d) < 0.02) s.want = null; } else s.hour += dt * s.flow; s.hour = ((s.hour % 24) + 24) % 24;
    const a = ((s.hour - 6) / 14) * Math.PI, sun = unit([Math.cos(a) * 0.95, Math.sin(a) * 0.95 - 0.02, mix(-0.42, 0.55, smooth(0, 0.8, Math.sin(a)))]), b = ((((s.hour - 19) % 24) + 24) % 24) / 12 * Math.PI, moon = unit([Math.cos(b) * 0.85, Math.sin(b) * 0.62 + 0.04, b < Math.PI ? -0.62 : 0.2]);
    const h = sun[1], day = smooth(-0.13, 0.16, h), high = smooth(0.02, 0.5, h), night = 1 - smooth(-0.2, 0.02, h), up = smooth(0.0, 0.1, h), mo = (1 - smooth(-0.1, 0.0, h)) * smooth(0, 0.18, moon[1]), clear = 1 - s.cloud * 0.0 - s.rain * 0.82 - s.flakes * 0.68, grey = clamp((s.cloud - 0.6) / 0.38);
    w.sun = sun; w.moon = moon; w.key = up > 0.001 ? sun : moon[1] > 0.02 ? moon : [0.2, 0.95, 0.2]; w.night = night; s.night = night;
    w.keyC = up > 0.001 ? mix3([1.85, 0.72, 0.26], [1.95, 1.72, 1.4], high).map(v => v * up * clear * (1 - grey * 0.35)) : [0.27, 0.37, 0.62].map(v => v * mo * (1 - grey * 0.7));
    w.skyC = mix3(mix3([0.115, 0.15, 0.265], [0.52, 0.44, 0.52], day), [0.47, 0.55, 0.69], day * high); w.skyC = mix3(w.skyC, mix3([0.075, 0.09, 0.135], [0.52, 0.56, 0.61], day), grey); w.groundC = mix3([0.03, 0.035, 0.05], [0.2, 0.19, 0.14], day * (0.4 + 0.6 * high)); if (s.snow > 0.02) w.groundC = mix3(w.groundC, w.skyC.map(v => v * 0.7), s.snow);
    if (s.look) w.skyC = w.skyC.map(v => v * (1 + 0.5 * night)); // a lesson's night is one a child can see in
    w.zen = mix3(mix3([0.006, 0.012, 0.045], [0.1, 0.15, 0.36], day), [0.06, 0.2, 0.62], day * high); w.hor = mix3(mix3([0.03, 0.05, 0.115], [0.78, 0.43, 0.29], day), [0.42, 0.62, 0.86], day * high);
    const dull = mix3([0.02, 0.027, 0.045], [0.4, 0.45, 0.51], day), k = grey * (0.55 + 0.45 * Math.max(s.rain, s.flakes)); w.zen = mix3(w.zen, dull.map(v => v * 0.8), k); w.hor = mix3(w.hor, dull.map(v => v * 1.25), k);
    s.bow += ((s.sinceRain > 0.5 && s.sinceRain < 45 && h > 0.05 && h < 0.8 && s.rain < 0.6 && s.weather !== 'snow' ? 1 : 0) - s.bow) * (1 - Math.exp(-dt / 2)); w.bow = s.bow * (1 - grey * 0.6);
    w.windTime = s.windTime; w.wind = s.wind; w.wet = s.wet; w.snow = s.snow; w.cloud = s.cloud; w.rain = s.rain; w.flakes = s.flakes; w.t = s.t; w.fog = 0.0033 + 0.006 * Math.max(s.rain, s.flakes) + 0.0035 * smooth(0.25, 0, Math.abs(h)) * day; w.lamp = clamp(1 - smooth(-0.02, 0.2, h) + s.rain * 0.45); w.flies = night * (1 - s.rain) * (1 - s.snow) * (1 - grey * 0.5);
    const f = 0.94 + 0.06 * Math.sin(s.t * 9) * Math.sin(s.t * 5.3), L = (i, x, y, z, reach, c, on) => { w.lamps.set([x, y, z, reach], i * 4); w.lampC.set(c.map(v => v * on), i * 3); };
    const hx = -Math.cos(tractor.yaw), hz = Math.sin(tractor.yaw);
    L(0, 0, 2.7, 0, 13, [4.2, 2.5, 1.1], (0.5 + 0.5 * w.lamp) * f); L(1, 0, 3.2, 8.7, 13, [2.5, 1.35, 0.5], w.lamp * f); L(2, 11.6, 2.2, -7.6, 10, [1.9, 1.05, 0.42], w.lamp); L(3, tractor.x + hx * 5.5, tractor.y + 1.3, tractor.z + hz * 5.5, 9, [2.2, 2, 1.5], w.lamp * (tractor.go > 0.1 ? 1 : 0));
    if (Math.hypot(tractor.x - s.eye[0], tractor.z - s.eye[2]) > 45) L(3, 0, 3.2, -8.7, 12, [2.3, 1.25, 0.48], w.lamp * f);
    if (s.look) L(3, s.eye[0], s.eye[1] + 0.8, s.eye[2], 13, [3.4, 2.7, 1.9], night); else if (s.visit) L(3, s.eye[0], s.eye[1] + 0.5, s.eye[2], 9, [1.5, 1.25, 0.9], night * 0.9 * s.blend); // you carry a lantern when you visit at night
  }

  const face = (b, x, z, dt, rate = 2.2) => { const want = Math.atan2(z - b.z, -(x - b.x)); let d = ((want - b.yaw + Math.PI * 3) % TAU) - Math.PI; b.yaw += clamp(d, -rate * dt, rate * dt); return Math.abs(d); };
  const busy = (b, clip) => { if (b.next || b.k > 0 || b.pose.a[0] === clip) return; b.next = clip; };
  function life(b, dt) {
    const near = s.visit?.who === b, sleepy = s.night > 0.6, damp = s.rain > 0.35;
    if (b.fly) { const on = b.fly === 'night' ? s.night > 0.5 && !damp : s.night < 0.3 && !damp && s.flakes < 0.3 && s.wind < 0.9; b.lift = clamp((b.lift ?? 0) + (on ? dt : -dt) * 0.6); b.hidden = b.lift <= 0; if (b.hidden) return; const t = s.t * (b.fly === 'night' ? 0.55 : 0.32) + b.own * 90, x = b.home[0] + b.home[2] * (Math.sin(t) * 0.6 + Math.sin(t * 2.3 + b.own * 9) * 0.4), z = b.home[1] + b.home[2] * (Math.cos(t * 0.83 + b.own * 5) * 0.6 + Math.sin(t * 1.9) * 0.4), y = height(x, z) + (b.fly === 'night' ? 6.5 + 1.8 * Math.sin(t * 1.7) : 0.75 + 0.35 * Math.sin(t * 5) + 0.25 * Math.sin(t * 11)) + (1 - b.lift) * (b.fly === 'night' ? 12 : -0.6); b.yaw = Math.atan2(z - b.z, -(x - b.x)); b.x = x; b.y = y; b.z = z; b.pose = { a: ['move', s.t / b.beat + b.own], k: 0 }; return; }
    if (b.still) { b.pose = { a: ['move', s.t / b.beat], k: 0 }; return; }
    b.crow = Math.max(0, (b.crow ?? 0) - dt);
    // What it wants to do now.
    let goal = null, rest = 'stand';
    if (b.actor) rest = b.tucked ? 'lie' : 'stand';
    else if (b.lead) { const q = b.own * TAU + s.t * 0.15, d = b.lead; goal = [d.x + Math.cos(q) * 0.42, d.z + Math.sin(q) * 0.42]; if (Math.hypot(goal[0] - b.x, goal[1] - b.z) < 0.22) goal = null; rest = Math.sin(s.t * 0.7 + b.own * 20) > 0.2 ? 'graze' : 'stand'; b.hidden = d.hidden; }
    else if (near && !b.swim) { b.wait = 2; if (!b.perch) { const ex = s.eye[0] - b.x, ez = s.eye[2] - b.z, t = (b.own > 0.5 ? 1 : -1) * 0.62, c = Math.cos(t), q = Math.sin(t); face(b, b.x + ex * c - ez * q, b.z + ex * q + ez * c, dt, 1.1); } /* three quarters on, so its shape shows */ rest = 'stand'; if (Math.abs(b.yaw) < 1e9 && b.lead) rest = 'stand'; }
    else if (sleepy && b.bed) { goal = Math.hypot(b.bed[0] - b.x, b.bed[1] - b.z) > (b.indoors ? 0.5 : 0.35) ? b.bed : null; rest = 'lie'; if (!goal && b.bed[2] !== undefined) { let d = ((b.bed[2] - b.yaw + Math.PI * 3) % TAU) - Math.PI; b.yaw += clamp(d, -dt, dt); } }
    else if (damp && b.dry) { goal = Math.hypot(b.dry[0] - b.x, b.dry[1] - b.z) > 0.35 ? b.dry : null; if (!goal && b.dry[2] !== undefined) { let d = ((b.dry[2] - b.yaw + Math.PI * 3) % TAU) - Math.PI; b.yaw += clamp(d, -dt, dt); } }
    else if (!b.perch) {
      if (b.go) { if (Math.hypot(b.go[0] - b.x, b.go[1] - b.z) < 0.3) { b.go = null; b.wait = 5 + 12 * r(); b.eat = r() < 0.72; } else goal = b.go; }
      else if ((b.wait -= dt) < 0) { const a = r() * TAU, d = b.home[2] * Math.sqrt(r()); b.go = [b.home[0] + d * Math.cos(a), b.home[1] + d * Math.sin(a)]; if (!b.swim && pondAt(...b.go) < 1 || b.stall && Math.abs(b.go[0] + 3.45) > 0.7) b.go = null; }
      rest = b.eat && !b.swim && !b.stall && b.kind !== 'dog' && b.kind !== 'cat' ? 'graze' : 'stand';
    }
    // Round whatever is in the way.
    if (goal && !b.swim && !b.lead) {
      if (!b.path || b.for !== goal[0] + goal[1] * 1e3 || b.stuck > 2) { b.path = route(b.x, b.z, ...goal); b.for = goal[0] + goal[1] * 1e3; b.stuck = 0; }
      while (b.path.length && Math.hypot(b.path[0][0] - b.x, b.path[0][1] - b.z) < (b.path.length > 1 ? 0.4 : 0.3)) b.path.shift();
      if (b.path.length) goal = b.path[0]; else { goal = null; if (b.go) { b.go = null; b.wait = 5 + 12 * r(); b.eat = r() < 0.72; } }
    } else b.path = null;
    if (b.indoors && !b.lead) b.hidden = sleepy && !goal;
    let speed = 0;
    if (goal) { const off = face(b, goal[0], goal[1], dt, b.swim ? 0.8 : 2.4); speed = off < 0.7 ? (b.stride / b.beat) * (b.swim ? 1.1 : sleepy || damp ? 1.35 : 1) * (1 - off * 0.8) : b.swim ? 0.1 : 0; }
    if (b.hop) { // a hop, then a rest
      b.pose.k = 0; if (goal || b.hopping) { const was = b.phase; b.phase += dt / b.beat; const q = b.phase % 1; b.hopping = Math.floor(was) === Math.floor(b.phase); if (q > 0.35 && q < 0.85) speed = b.stride / b.beat * 2; else speed = 0; } else b.phase = Math.floor(b.phase) + ((s.t * 0.05) % 0.3); b.pose = { a: ['move', b.phase], k: 0 };
    }
    const vx = -Math.cos(b.yaw), vz = Math.sin(b.yaw); b.x += vx * speed * dt; b.z += vz * speed * dt;
    if (speed > 0 && !b.swim && !b.lead) { const R = 0.45 * b.scale * stage.M[b.mesh].scale, X = b.x, Z = b.z; b.stuck = (b.stuck ?? 0) + dt;
      for (const o of beasts) if (o !== b && !o.fly && !o.perch && !o.hidden && !o.swim) { const dx = b.x - o.x, dz = b.z - o.z, d = Math.hypot(dx, dz) || 1, m = (R + 0.45 * o.scale * stage.M[o.mesh].scale) * 0.85; if (d < m) { b.x += (dx / d) * (m - d) * Math.min(1, dt * 3); b.z += (dz / d) * (m - d) * Math.min(1, dt * 3); } }
      const c = cellOf(b.x, b.z); if (c < 0 || shut[c]) { b.x = X; b.z = Z; } // nobody is pushed into a wall
    }
    if (b.swim) { const p = pondAt(b.x, b.z); if (p > -1.2) { b.go = [POND[0], POND[1]]; } b.y = POND_Y - 0.4 * b.scale + 0.012 * Math.sin(s.t * 1.8 + b.own * 9); b.pose = { a: ['stand', 0], b: ['graze', 0], k: smooth(0.86, 1, Math.sin(s.t * 0.4 + b.own * 30)) * (near ? 0 : 0.55) }; return; }
    if (!b.perch) { b.y = height(b.x, b.z); if (Math.abs(b.x) < 4.6 && Math.abs(b.z) < 7.5) b.y = 0; const e = 0.5 * b.scale; b.lean += (Math.atan2(height(b.x - vx * e, b.z - vz * e) - height(b.x + vx * e, b.z + vz * e), 2 * e) - b.lean) * Math.min(1, dt * 4); }
    if (b.hop) return;
    const has = stage.M[b.mesh].clips; if (rest === 'lie' && !has.lie) rest = has.graze && b.kind === 'horse' ? 'stand' : 'stand';
    busy(b, speed > 0.01 ? 'move' : goal ? b.pose.a[0] : rest);
    if (b.next) { b.k += dt / (b.next === 'lie' || b.pose.a[0] === 'lie' ? 1.6 : b.next === 'graze' || b.pose.a[0] === 'graze' ? 0.8 : 0.3); if (b.k >= 1) { b.pose.a = [b.next, 0]; b.next = null; b.k = 0; } }
    b.phase += speed * dt / b.stride; const ph = (c) => (c === 'move' ? b.phase : s.t / has[c].seconds + b.own);
    b.pose.a[1] = ph(b.pose.a[0]); if (b.next) b.pose.b = [b.next, ph(b.next)]; b.pose.k = b.next ? smooth(0, 1, b.k) : 0;
  }
  function drive(dt) {
    const t = tractor, park = s.night > 0.75 || s.rain > 0.5; t.go += ((park ? 0 : 1) - t.go) * Math.min(1, dt); t.i ??= 1; const g = FURROW[t.i]; if (Math.hypot(g[0] - t.x, g[1] - t.z) < 1.3) t.i = (t.i + 1) % FURROW.length;
    const off = face(t, g[0], g[1], dt * t.go, 0.75), v = 1.9 * t.go * (off > 0.5 ? 0.62 : 1), vx = -Math.cos(t.yaw), vz = Math.sin(t.yaw); t.x += vx * v * dt; t.z += vz * v * dt; t.y = height(t.x, t.z) - 0.03; t.roll += v * dt; t.lean = Math.atan2(height(t.x - vx * 1.4, t.z - vz * 1.4) - height(t.x + vx * 1.4, t.z + vz * 1.4), 2.8);
    t.nodes[1] = turn(2, t.roll / 0.9, [1.05, 0.9, 0]); t.nodes[2] = turn(2, t.roll / 0.56, [-1.55, 0.56, 0]);
    pump.nodes[1] = turn(2, s.windTime * 2.6 * 0.8, [0, 8, 0.45]); barnSet.nodes[1] = turn(1, 0.5 + 0.35 * Math.sin(s.windTime * 0.6) + 0.12 * Math.sin(s.windTime * 1.7) * s.wind);
  }

  const cam = { eye: s.eye, to: s.to, fov: 0.85 };
  function travel(dt) {
    if (s.look) { const k = s.jump ? 1 : 1 - Math.exp(-dt / 0.16); s.jump = false; s.eye = mix3(s.eye, s.look.eye, k); s.to = mix3(s.to, s.look.to, k); cam.eye = s.eye; cam.to = s.to; cam.fov = s.look.fov; return; } // a lesson holds the camera
    const wide = canvas.width / canvas.height; cam.fov = clamp(0.92 / Math.sqrt(Math.max(0.5, wide)), 0.72, 1.18);
    s.idle += dt; if (!s.hold) { s.way += s.speed * dt; s.speed *= Math.exp(-dt / 0.55); if (s.drift && s.idle > 9 && !s.visit) s.way += dt * 0.05 * smooth(9, 13, s.idle); } s.up += (0 - s.up) * (s.idle > 4 ? Math.min(1, dt) : 0);
    s.way = ((s.way % N) + N) % N; let eye = spline(0, s.way), to = spline(1, s.way); eye[1] += height(eye[0], eye[2]) * (Math.abs(eye[0]) < 5 && Math.abs(eye[2]) < 9 ? 0 : 1); to[1] += height(to[0], to[2]); eye[1] = Math.max(0.5, eye[1] + s.up * 3); 
    if (Math.abs(eye[0]) > 5 || Math.abs(eye[2]) > 9) eye[1] += 0; const v = s.visit; s.blend = clamp(s.blend + (v && !v.leave ? dt / 1.5 : -dt / 1.3));
    if (v) { if (v.yaw !== undefined && (v.who.swim || v.who === tractor)) s.orbit -= v.who.yaw - v.yaw; v.yaw = v.who.yaw; if (v.leave && s.blend <= 0) s.visit = null; const b = v.who, big = stage.M[b.mesh].r * b.scale, d = Math.max(0.55, big * 2.25) * s.zoom * Math.max(1, 0.92 / Math.sqrt(wide)), a = s.orbit, e = [b.x + Math.cos(a) * d * Math.cos(s.orbitUp), b.y + big * 0.42 + Math.sin(s.orbitUp) * d, b.z + Math.sin(a) * d * Math.cos(s.orbitUp)], barn = Math.abs(b.x) < 4.6 && Math.abs(b.z) < 7.5; if (barn) { e[0] = clamp(e[0], -1.9, 1.9); e[2] = clamp(e[2], -6.8, 6.8); } e[1] = Math.max(e[1], (barn ? 0 : Math.max(height(e[0], e[2]), POND_Y)) + 0.22); const k = smooth(0, 1, s.blend), arc = Math.sin(k * Math.PI) * Math.min(5, Math.hypot(eye[0] - e[0], eye[2] - e[2]) * 0.16), t = [b.x, b.y + big * 0.4, b.z]; eye = mix3(eye, e, k); eye[1] += arc; to = mix3(to, t, smooth(0, 0.75, s.blend)); }
    const soft = 1 - Math.exp(-dt / 0.12); s.eye = s.jump ? eye : mix3(s.eye, eye, soft); s.to = s.jump ? to : mix3(s.to, to, soft); s.jump = false; cam.eye = s.eye; cam.to = s.to;
  }
  function rings() { beasts.filter(b => b.swim).slice(0, 6).forEach((b, i) => w.rings.set([b.x, b.z, 0.9, b.yaw], i * 4)); }

  // ── What a page can do ──
  const visitable = () => beasts.filter(b => !b.hidden && b.kind !== 'butterfly' && b.kind !== 'bat').concat(tractor);
  const go = (b) => { if (!b) return; const a = Math.atan2(s.eye[2] - b.z, s.eye[0] - b.x), front = Math.atan2(Math.sin(b.yaw), -Math.cos(b.yaw)); let d = ((a - front + Math.PI * 3) % TAU) - Math.PI; s.orbit = front + clamp(d, -1.0, 1.0) * (Math.abs(d) > 1 ? 1 : 1) + (Math.abs(d) < 0.35 ? 0.45 : 0); s.orbitUp = 0.2; s.zoom = 1; s.visit = { who: b }; s.idle = 0; s.speed = 0; };
  let last = 0, slow = [], running = true, warm = 0;
  const step = (dt) => { light(dt); for (const b of beasts) life(b, dt); drive(dt); travel(dt); rings(); }, draw = () => stage.frame(w, cam);
  const fit = () => { const p = Math.min(2, globalThis.devicePixelRatio || 1) * api.sharp, W = Math.max(2, Math.round(canvas.clientWidth * p)), H = Math.max(2, Math.round(canvas.clientHeight * p)); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } };
  const api = {
    s, stage, beasts, tractor, height, fit, add, sharp: 1, names: Object.keys(KIND),
    setHour(h, quick) { if (quick) { s.hour = h; s.want = null; } else s.want = ((h % 24) + 24) % 24; }, setWeather(k) { if (SKY[k]) s.weather = k; },
    drag(dx, dy) { s.idle = 0; if (s.visit && !s.visit.leave) { s.orbit += dx * 3.2; s.orbitUp = clamp(s.orbitUp + dy * 1.4, 0.02, 1.1); } else { s.way -= dx * 1.7; s.up = clamp(s.up + dy * 1.1, -0.35, 1.6); } }, fling(v) { if (!s.visit) s.speed = clamp(-v * 1.7, -1.6, 1.6); }, zoom(k) { s.zoom = clamp(s.zoom * k, 0.55, 2.2); s.idle = 0; },
    go(n) { s.idle = 0; if (s.visit) api.leave(); s.speed = clamp(s.speed + n, -1.5, 1.5); }, leave() { if (s.visit) s.visit.leave = true; },
    visit(kind) { const l = visitable().filter(b => b.kind === kind); go(l.sort((a, b) => Math.hypot(a.x - s.eye[0], a.z - s.eye[2]) - Math.hypot(b.x - s.eye[0], b.z - s.eye[2]))[0]); }, 
    /** The animal under a finger, if any. x and y are shares of the picture. */
    at(x, y) { let best = null, m = 1e9; const asp = canvas.clientWidth / canvas.clientHeight; for (const b of visitable()) { const p = stage.onScreen([b.x, b.y + b.pick * 0.7, b.z]); if (!p || p[2] > 75) continue; const d = Math.hypot((p[0] - x) * asp, p[1] - y), size = Math.max(0.055, (b.pick * 0.95) / p[2] / Math.tan(cam.fov / 2)); if (d < size && p[2] + d * 20 < m) { m = p[2] + d * 20; best = b; } } return best; },
    near() { return visitable().map(b => [b, stage.onScreen([b.x, b.y + 0.4, b.z])]).filter(([, p]) => p && p[0] > 0.1 && p[0] < 0.9).sort((a, b) => a[1][2] - b[1][2])[0]?.[0]; },
    visitThing: go, step, draw() { fit(); draw(); }, stop() { running = false; }, set(way) { s.way = way; s.jump = true; s.visit = null; s.blend = 0; },
    start() { const tick = (now) => { if (!running) return; requestAnimationFrame(tick); const raw = (now - last) / 1000, dt = Math.min(0.05, raw || 0.016); last = now; if (document.hidden) return;
      // A slow device gets a softer picture and less grass, in small steps, until it keeps up.
      if (raw < 0.4 && ++warm > 40) { slow.push(raw); if (slow.length >= 45) { const mid = slow.sort((a, b) => a - b)[22]; slow = []; api.ms = mid * 1000; if (mid > 0.024 && stage.quality > 0.26) { stage.quality = Math.max(0.25, stage.quality - 0.2); api.sharp = Math.max(0.5, api.sharp * 0.86); } else if (mid < 0.0175 && api.sharp < 1 && (api.good = (api.good ?? 0) + 1) > 12) { api.good = 0; api.sharp = Math.min(1, api.sharp * 1.08); } } }
      fit(); step(dt); draw(); onTick?.(s, api); }; requestAnimationFrame(tick); },
  };
  s.drift = true; s.jump = true; step(0.016); for (let i = 0; i < 40; i++) for (const b of beasts) life(b, 0.1); s.jump = true; return api;
}

/** What the farm sounds like: wind, rain, birds by day, crickets by night. All made on the spot. Call from a tap. */
export function farmSound(farm) {
  const C = new (globalThis.AudioContext ?? globalThis.webkitAudioContext)(), out = C.createGain(); out.gain.value = 0.5; out.connect(C.destination);
  const hiss = C.createBuffer(1, C.sampleRate * 3, C.sampleRate), d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const bed = (type, f, q) => { const n = C.createBufferSource(), b = C.createBiquadFilter(), g = C.createGain(); n.buffer = hiss; n.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; n.connect(b).connect(g).connect(out); n.start(Math.random()); return { g: g.gain, f: b.frequency }; };
  const rain = bed('highpass', 1800, 0.3), low = bed('lowpass', 500, 0.3), wind = bed('bandpass', 320, 0.8);
  const note = (at, f0, f1, len, loud, type = 'sine') => { const o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + len); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + len * 0.25); g.gain.linearRampToValueAtTime(0, at + len); o.connect(g).connect(out); o.start(at); o.stop(at + len + 0.02); };
  const timer = setInterval(() => {
    const s = farm.s, t = C.currentTime, inside = Math.abs(s.eye[0]) < 4.6 && Math.abs(s.eye[2]) < 7.5 ? 0.45 : 1, set = (p, v) => p.setTargetAtTime(v, t, 0.5);
    set(rain.g, 0.12 * s.rain * inside); set(low.g, 0.22 * s.rain * (inside < 1 ? 1.6 : 1)); set(wind.g, (0.03 + 0.2 * Math.max(0, s.wind - 0.3)) * (0.7 + 0.5 * Math.sin(s.t * 0.7)) * inside); set(wind.f, 260 + 160 * Math.sin(s.t * 0.4) + 160 * s.wind);
    if (document.hidden) return; const calm = 1 - Math.max(s.rain, s.flakes);
    if (s.night > 0.5 && calm > 0.5) for (let i = 0; i < 3; i++) note(t + i * 0.055, 4300, 4250, 0.035, 0.018 * s.night, 'triangle');
    if (s.night < 0.3 && calm > 0.5 && Math.random() < 0.16) { const f = 2300 + 1900 * Math.random(), n = 2 + Math.floor(Math.random() * 4), up = Math.random() < 0.5 ? 1.35 : 0.75; for (let i = 0; i < n; i++) note(t + i * 0.13, f, f * up, 0.09, 0.03 * (0.4 + 0.6 * Math.random())); }
  }, 420);
  return { on(yes) { yes ? C.resume() : C.suspend(); }, stop() { clearInterval(timer); C.close(); } };
}
