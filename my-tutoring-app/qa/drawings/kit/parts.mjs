/** Parts that many machines share. A vehicle faces -x and its left side (+z) faces the child. */
import * as THREE from 'three';
import { at, circle, rect, round } from './solids.mjs';
import { M, paint } from './materials.mjs';

const D = Math.PI / 180;
export const glassDark = { color: '#12365a', gloss: 1, clear: true };
export const ease = (t) => (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, t)))) / 2;
/** A value that goes through [time, value] stops smoothly. */
export const through = (t, stops) => {
  const i = stops.findIndex(([at0]) => at0 > t);
  if (i < 0) return stops.at(-1)[1];
  if (i === 0) return stops[0][1];
  const [a, u] = stops[i - 1], [b, v] = stops[i];
  return u + (v - u) * ease((t - a) / (b - a));
};
export const line = (m, p, z, w = 0.02, mat = M.gap) => m.paint({ p: p.map(q => [...q, z]), n: [0, 0, 1], mat, width: w });
export const patch = (m, x0, y0, x1, y1, z, mat) => m.paint({ p: rect(x0, y0, x1, y1).map(q => [...q, z]), n: [0, 0, 1], mat });
export const vents = (m, x0, y0, x1, y1, z, n) => { for (let i = 0; i < n; i++) { const y = y0 + ((y1 - y0) * (i + 0.5)) / n, h = ((y1 - y0) / n) * 0.3; patch(m, x0, y - h, x1, y + h, z, M.gap); } };

/** A hydraulic cylinder: a painted barrel and a bright rod between two pins, at depth z. Its pieces have `ram`, for a look inside. */
export function ram(m, a, b, z, r, barrel, mat = M.digger) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], p = (t) => [a[0] + u[0] * t, a[1] + u[1] * t, z];
  const tag = `ram${m.solids.length}`;
  m.rod(p(l - barrel * 0.96), p(l - 0.02), r * 0.52, M.chrome, { n: 20, tag, ram: 'rod' });
  m.rod(p(0.05), p(barrel), r, mat, { n: 28, bevel: 0.015, over: tag, ram: true });
  m.rod(p(barrel - 0.09), p(barrel + 0.03), r * 1.16, M.black, { n: 28, bevel: 0.015, over: tag, ram: true });
  for (const t of [0, l]) m.move(at(p(t)[0], p(t)[1]), () => m.ext({ pts: circle(r * 1.1, 24), from: z - r * 0.75, to: z + r * 0.75, bevel: 0.012, mat, noShadow: true, ram: true }));
}
/** A pin's two heads, sitting on plates whose outer faces are at -z and z. */
export const pin = (m, x, y, r, z, mat = M.steel) => m.move(at(x, y), () => { for (const [a, b] of [[-z - 0.035, -z], [z, z + 0.035]]) m.ext({ pts: circle(r, 24), from: a, to: b, bevel: 0.012, mat }); });

/** The shoes of a crawler track. `loop`: they run, that many shoes in one round of the movement. `travel`: how far, in shoes. */
export function trackShoes(m, { half, r, yc, zc, w, count, travel = 0, loop }) {
  const arc = Math.PI * r, length = 4 * half + 2 * arc, pitch = length / count;
  const on = (s) => { // place and heading along the loop, starting at the top rear and going forward
    s = ((s % length) + length) % length;
    if (s < 2 * half) return [half - s, yc + r - 0.035 * Math.sin((s / (2 * half)) * Math.PI), 180];
    if ((s -= 2 * half) < arc) return [-half - r * Math.sin(s / r), yc + r * Math.cos(s / r), 180 + s / r / D];
    if ((s -= arc) < 2 * half) return [-half + s, yc - r, 0];
    s -= 2 * half;
    return [half + r * Math.sin(s / r), yc - r * Math.cos(s / r), s / r / D];
  };
  m.part('tracks', () => {
    for (let i = 0; i < count; i++) {
      const [x, y, deg] = on((i + travel) * pitch);
      // A shoe is a plate with one raised bar; outward is -y here.
      m.move(at(x, y, 0, deg), () => m.ext({ pts: [[-pitch * 0.47, 0.02], [-pitch * 0.47, -0.022], [-0.03, -0.028], [-0.018, -0.07], [0.018, -0.07], [0.03, -0.028], [pitch * 0.47, -0.022], [pitch * 0.47, 0.02]], from: zc - w, to: zc + w, bevel: 0.008, mat: M.track, noShadow: i % 2 === 1, loop }));
    }
  });
}

/**
 * A road wheel whose outer face is at `z` (the far one at -z shows only its tyre). With `loop` its bolts and hand holes turn,
 * one bolt further each time; `t` is the movement's time.
 */
export function wheel(m, { x, r = 0.5, z, width = 0.3, side = 1, rim = M.chrome, dish = M.steel, bolts = 10, dual = false, t = 0, loop }) {
  const step = 360 / bolts, deg = loop ? ((t * loop) % 1) * step : 0, turned = loop ? ((t * loop / 2) % 1) * 2 * step : 0, k = r / 0.5; // the hand holes are two bolts apart, so they go two steps a round
  m.part('wheels', () => m.move(at(x, r), () => {
    if (side < 0) { m.ext({ pts: circle(r, 40), from: -z, to: -z + width, bevel: 0.05, mat: M.rubber, crease: 60 }); return; }
    const tread = Array.from({ length: 120 }, (_, i) => { const a = (i / 120) * 2 * Math.PI, q = i % 4 < 2 ? r : r - 0.018 * k; return [q * Math.cos(a), q * Math.sin(a)]; });
    m.ext({ pts: tread, from: z - width, to: z, bevel: 0.05 * k, mat: M.rubber, crease: 60 });
    m.ext({ pts: circle(0.36 * k, 48), holes: [circle(0.29 * k, 40)], from: z, to: z + 0.014, bevel: 0.006, mat: M.rubber });
    m.ext({ pts: circle(0.285 * k, 44), from: z, to: z + 0.02, bevel: 0.012, mat: rim });
    if (dual) m.ext({ pts: circle(0.23 * k, 40), from: z + 0.02, to: z + 0.024, mat: M.dark });
    m.ext({ pts: circle(0.2 * k, 36), from: z + 0.024, to: z + 0.037, bevel: 0.012, mat: dish });
    m.ext({ pts: circle(0.085 * k, 28), from: z + 0.037, to: z + 0.1, bevel: 0.02, mat: rim });
    for (let i = 0; i < bolts; i++) { const a = (i * step - deg) * -D; m.ext({ pts: circle(0.019 * k, 6, 0.125 * k * Math.cos(a), 0.125 * k * Math.sin(a)), from: z + 0.037, to: z + 0.057, mat: M.chrome, loop }); }
    for (let i = 0; i < bolts; i += 2) { const a = ((i + 0.5) * step - turned) * -D; m.ext({ pts: circle(0.02 * k, 12, 0.17 * k * Math.cos(a), 0.17 * k * Math.sin(a)), from: z + 0.037, to: z + 0.039, mat: M.gap, loop: loop && loop / 2 }); }
  }));
}

/**
 * A flat-fronted truck cab. F and B are its front and back, `lo` and `hi` its floor and roof, `w` half its width, `belt` the
 * bottom of the windows; `arch` cuts room for a wheel under it.
 */
export function cabOver(m, { F, B, lo, hi, w, belt, mat, trim = mat, arch, lean = 0.28, doors = 1, roof = mat }) {
  const cut = arch ? Array.from({ length: 15 }, (_, i) => { const a = Math.PI - (i / 14) * Math.PI; return [arch.x + arch.r * Math.cos(a), Math.max(lo, arch.y + arch.r * Math.sin(a))]; }) : [];
  const top = round([[B, lo], [B, hi], [F + lean, hi], [F + 0.03, belt], [F, belt - 0.08], [F, lo]], [0, 0.08, 0.12, 0.04, 0.04, 0.04]);
  const frame = (x0, x1, y0, y1, slope = 0) => {
    const pane = round([[x0, y0], [x1, y0], [x1, y1], [x0 + slope, y1]], 0.07), rim = round([[x0 - 0.05, y0 - 0.05], [x1 + 0.05, y0 - 0.05], [x1 + 0.05, y1 + 0.05], [x0 + slope - 0.04, y1 + 0.05]], 0.1);
    m.ext({ pts: rim, from: w, to: w + 0.025, bevel: 0.008, mat: M.black, on: 'cab' });
    m.ext({ pts: pane, from: w + 0.025, to: w + 0.03, mat: glassDark, on: 'cab' });
  };
  m.part('cab', () => {
    m.ext({ pts: [...cut, ...top], from: -w, to: w, bevel: 0.05, mat, crease: 24, tag: 'cab' });
    const span = (B - F - 0.18) / doors;
    for (let i = 0; i < doors; i++) {
      const a = F + 0.12 + i * span, b = a + span - 0.06;
      line(m, [[a, belt - 0.05], [a, lo + 0.1]], w); line(m, [[b, hi - 0.12], [b, lo + 0.1]], w);
      m.paint({ p: rect(b - 0.24, belt - 0.2, b - 0.08, belt - 0.15).map(q => [...q, w]), n: [0, 0, 1], mat: M.chrome });
    }
    if (trim !== mat) m.paint({ p: rect(F + 0.02, belt - 0.42, B - 0.02, belt - 0.3).map(q => [...q, w]), n: [0, 0, 1], mat: trim });
    for (let i = 0; i < doors; i++) { const a = F + 0.12 + i * span; frame(a + 0.06, a + span - 0.12, belt + 0.04, hi - 0.16, i ? 0 : lean * 0.8); }
    // The windshield lies on the slant of the front.
    const rise = hi - belt, l = Math.hypot(rise, lean - 0.03);
    m.move(at(F + 0.03, belt, 0, Math.atan2(rise, lean - 0.03) / D - 90), () => {
      m.ext({ pts: round(rect(-w + 0.08, 0.05, w - 0.08, l - 0.12), 0.12), axis: 'x', from: -0.03, to: 0, bevel: 0.006, mat: M.black, on: 'cab' });
      m.ext({ pts: round(rect(-w + 0.13, 0.1, w - 0.13, l - 0.17), 0.09), axis: 'x', from: -0.036, to: -0.031, mat: glassDark, on: 'cab' });
      for (const z of [-0.5, 0.25]) m.rod([-0.05, 0.1, z], [-0.05, 0.42, z + 0.3], 0.012, M.black, { n: 8, noShadow: true, on: 'cab' });
    });
    if (roof !== mat) m.ext({ pts: rect(F + lean + 0.05, -w + 0.06, B - 0.04, w - 0.06), axis: 'y', from: hi, to: hi + 0.05, bevel: 0.02, mat: roof });
  });
  m.part('mirrors', () => { m.rod([F + 0.14, belt + 0.55, w], [F - 0.1, belt + 0.55, w + 0.2], 0.016, M.black, { n: 8 }); m.box({ x: [F - 0.15, F - 0.07], y: [belt + 0.08, belt + 0.62], z: [w + 0.1, w + 0.32], bevel: 0.02, mat: M.chrome }); });
}
/** Grille, bumper and lamps on a flat front at x = F. */
export function face(m, { F, w, y0, y1, bumper, half = w * 0.55, metal = M.chrome }) {
  m.part('grille', () => {
    m.ext({ pts: round(rect(-half, y0, half, y1), 0.06), axis: 'x', from: F - 0.04, to: F, bevel: 0.012, mat: metal });
    const n = Math.max(3, Math.round((y1 - y0) / 0.1));
    for (let i = 0; i < n; i++) { const y = y0 + 0.05 + (i * (y1 - y0 - 0.1)) / n; m.box({ x: [F - 0.05, F - 0.04], y: [y, y + ((y1 - y0 - 0.1) / n) * 0.55], z: [-half + 0.06, half - 0.06], mat: M.gap }); }
    m.box({ x: [F - 0.26, F - 0.02], y: bumper, z: [-w - 0.02, w + 0.02], bevel: 0.05, mat: metal });
  });
  m.part('lights', () => { for (const z of [-1, 1]) { const c = z * (w + half) / 2; m.rod([F, (y0 + y1) / 2, c], [F - 0.04, (y0 + y1) / 2, c], 0.15, M.chrome, { n: 28, bevel: 0.012 }); m.rod([F - 0.04, (y0 + y1) / 2, c], [F - 0.055, (y0 + y1) / 2, c], 0.115, M.lamp, { n: 28, bevel: 0.008 }); } });
}
/** Two steel beams from front to back. */
export const chassis = (m, x0, x1, y0 = 0.78, y1 = 1.04, mat = M.frame) => m.part('frame', () => { for (const z of [-0.5, 0.38]) m.box({ x: [x0, x1], y: [y0, y1], z: [z, z + 0.12], bevel: 0.015, mat }); });
/** A lamp that flashes: dark glass, and its light on top of it. `beat` 0 and 1 take turns. */
export const beacon = (m, x, y, z, color, beat, { l = 0.22, h = 0.14, d = 0.2 } = {}) => {
  m.box({ x: [x - l / 2, x + l / 2], y: [y, y + h], z: [z - d / 2, z + d / 2], bevel: 0.03, r: 0.03, mat: { color, gloss: 0.8 }, tag: `lamp${x}${z}` });
  m.box({ x: [x - l / 2 - 0.004, x + l / 2 + 0.004], y: [y, y + h + 0.004], z: [z - d / 2 - 0.004, z + d / 2 + 0.004], bevel: 0.03, r: 0.03, mat: { color, glow: 3, gloss: 0.6 }, over: `lamp${x}${z}`, blink: beat, noShadow: true });
};

export const EARTH = [paint('#6b4a2f', 0.02), paint('#7a5637', 0.02), paint('#5c3e27', 0.02)];
export const ROCK = [paint('#7d828b', 0.12), paint('#666b75', 0.12), paint('#8f8b84', 0.12)];
/** The same made-up numbers every time. */
export const dice = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647;
/** A lump of rock or earth. `spin` turns it. */
export const lump = (m, [x, y, z], r, i, mats, spin = 0, more = {}) => m.move(at(x, y, z, i * 77 + spin), () => {
  const n = 6 + (i % 3), pts = Array.from({ length: n }, (_, k) => { const a = (k / n) * 2 * Math.PI, q = r * (0.82 + 0.18 * Math.sin(i * 3.1 + k * 2.3)); return [q * Math.cos(a), q * Math.sin(a)]; });
  m.ext({ pts, from: -r * 0.8, to: r * 0.8, bevel: r * 0.4, mat: mats[i % mats.length], crease: 5, ...more });
});
/** A heap on the ground: lumps over a smooth mound, `rx` wide and `rz` deep from its middle. */
export function heap(m, { x, z = 0, rx, rz = rx, h, mats, count = 60, seed = 5, size = 0.1, ...more }) {
  const rnd = dice(seed), high = (q) => h * (0.5 + 0.5 * Math.cos(q * Math.PI)) ** 0.75;
  m.move(at(x, 0, z).multiply(new THREE.Matrix4().makeScale(rx, 1, rz)), () => m.lathe({ line: [1, 0.85, 0.7, 0.55, 0.4, 0.25, 0.1, 0].map(q => [q, high(q)]), n: 30, mat: mats[0], tag: 'mound', ...more }));
  for (let i = 0; i < count; i++) { const a = rnd() * 2 * Math.PI, q = Math.sqrt(rnd()) * 0.97, r = size * (0.35 + rnd() ** 2); lump(m, [x + Math.cos(a) * q * rx, Math.max(r * 0.5, high(q)), z + Math.sin(a) * q * rz], r, i, mats, 0, { noShadow: true, over: 'mound', ...more }); }
}
