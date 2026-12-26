/**
 * What the painted places are furnished with (`Art` in service/gen-display/artSource.ts): trees, a barn, a fence, clouds.
 * They are modelled and lit like the picture library, so a drawing standing in a place looks as if it belongs there. All are
 * seen from the front and a little above, stand on y = 0, and are one unit = one metre. Make them with scripts/scenery-make.mjs.
 */
import { Model, add, at, circle, cross, rect, unit } from '../kit/solids.mjs';
import { paint } from '../kit/materials.mjs';
import { cushion, linear, mesh, mix, oval, smooth, tube, turned } from '../kit/shapes.mjs';
import { dice } from '../kit/parts.mjs';

/** The camera every piece shares: `w` metres wide at the piece, looking at height `y`. */
const front = (w, y, x = 0) => ({ from: [x, y + w * 1.4, w * 4.6], to: [x, y, 0], fov: 12.5, size: 900 });
const names = (n, i) => Array.from({ length: i }, (_, k) => `${n}${k}`);

const GREENS = ['#4c8f2a', '#5da233', '#3f7d22', '#6db23f'];
/** A round clump of leaves: a soft ball with single leaves standing out of it. */
function clump(m, i, [x, y, z, r], rnd, { leaf = 0.17, colors = GREENS, core = '#38701f', before = [] } = {}) {
  const tag = `clump${i}`, over = [...before, ...names('clump', i), ...names('leaf', i)];
  oval(m, [x, y, z], [r, r * 0.88, r * 0.9], paint(core, 0.05), { n: 36, rows: 16, tag, over });
  const mats = colors.map((c) => paint(c, 0.12)), sets = colors.map(() => []), count = Math.round((2.6 * r * r) / (leaf * leaf));
  for (let q = 0; q < count; q++) {
    const v = 1 - (2 * (q + 0.5)) / count, s = Math.sqrt(1 - v * v), a = q * 2.39996, d = [s * Math.cos(a), v, s * Math.sin(a)];
    if (d[2] < -0.3) continue;
    const n = unit([d[0] + rnd() * 0.9 - 0.45, d[1] + rnd() * 0.9 - 0.2, d[2] + rnd() * 0.9 - 0.45]), c = [x + d[0] * r * 1.03, y + d[1] * r * 0.91, z + d[2] * r * 0.94];
    const u = unit(cross(n, [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5])), w = cross(n, u), L = leaf * (0.85 + 0.4 * rnd());
    sets[Math.floor(rnd() * colors.length)].push({ kind: 'cap', holes: [], n, p: [[-1, 0], [-0.45, 0.42], [0.2, 0.42], [1, 0], [0.2, -0.42], [-0.45, -0.42]].map(([e, f]) => add(add(c, u, e * L), w, f * L)) });
  }
  sets.forEach((faces, k) => faces.length && m.keep({ faces, mat: mats[k], tag: `leaf${i}`, over: [tag, ...over], noShadow: true }));
}
const bark = linear('#6b4a2b'), pale = linear('#8d683f');
const wood = { color: '#6b4a2b', gloss: 0.06, skin: ([x, y]) => mix(bark, pale, 0.5 + 0.5 * Math.sin(x * 34 + Math.sin(y * 5) * 1.5)) };

const CROWN = [[0, 3.5, -0.6, 1.2], [-1.0, 3.0, -0.2, 0.95], [1.05, 3.05, -0.2, 0.95], [-0.45, 3.95, 0.05, 0.85], [0.6, 3.85, 0.05, 0.85], [0, 3.0, 0.55, 1.05], [-0.75, 2.55, 0.65, 0.66], [0.8, 2.55, 0.65, 0.66]];
function tree(apples) {
  const m = new Model(), rnd = dice(11);
  m.part('trunk', () => { turned(m, smooth([[0.55, 0], [0.38, 0.16], [0.29, 0.6], [0.26, 1.4], [0.28, 2.6]], 24), { k: (a, y) => 1 + (0.16 * Math.max(0, 0.6 - y) + 0.02) * Math.sin(5 * a), mat: wood, tag: 'trunk' }); });
  m.part('leaves', () => CROWN.forEach((b, i) => clump(m, i, b, rnd, { before: ['trunk'], leaf: 0.2 })));
  if (apples) m.part('apples', () => [[-1.25, 2.75, 0.75], [-0.55, 3.85, 0.85], [0.1, 2.75, 1.62], [0.75, 3.5, 0.95], [1.3, 2.7, 0.95]].forEach(([x, y, z]) => m.ball({ at: [x, y, z], r: 0.19, mat: { color: '#c81e1e', gloss: 0.7 }, over: [...names('clump', 8), ...names('leaf', 8)] })));
  return m;
}
function pine() {
  const m = new Model(), rnd = dice(5), mats = ['#2f6b34', '#3b7d3c', '#285c30'].map((c) => paint(c, 0.12));
  m.part('trunk', () => turned(m, [[0.26, 0], [0.2, 0.3], [0.17, 1]], { mat: wood, tag: 'trunk' }));
  // Five skirts of boughs, the lowest first, each hanging a little over the one below.
  m.part('boughs', () => Array.from({ length: 6 }, (_, i) => {
    const y = 0.62 + i * 0.6, r = 1.32 - i * 0.2, before = ['trunk', ...names('skirt', i)];
    turned(m, [[r * 0.5, y + 0.06], [r * 0.86, y - 0.02], [r, y], [r * 0.9, y + 0.12], [r * 0.55, y + 0.5], [r * 0.2, y + 0.95], [0.001, y + 1.12]], { n: 96, k: (a, h) => 1 + 0.09 * Math.sin(a * 13 + i * 1.7) * Math.max(0, 1 - (h - y) * 1.4) + 0.03 * Math.sin(a * 29 + i), mat: mats[i % 3], tag: `skirt${i}`, over: before });
  }));
  return m;
}
function bush(berries) {
  const m = new Model(), rnd = dice(3);
  m.part('leaves', () => [[-0.62, 0.42, -0.1, 0.5], [0.62, 0.42, -0.1, 0.5], [0, 0.72, -0.15, 0.62], [-0.3, 0.42, 0.25, 0.48], [0.36, 0.42, 0.25, 0.48]].forEach((b, i) => clump(m, i, b, rnd, { leaf: 0.12 })));
  if (berries) m.part('berries', () => [[-0.62, 0.5, 0.45], [-0.2, 0.75, 0.55], [0.12, 0.4, 0.75], [0.45, 0.7, 0.55], [0.85, 0.42, 0.4]].forEach(([x, y, z]) => m.ball({ at: [x, y, z], r: 0.085, mat: { color: '#d11f2f', gloss: 0.75 }, over: [...names('clump', 5), ...names('leaf', 5)] })));
  return m;
}
function cloud() {
  const m = new Model(), white = { color: '#eef3fa', gloss: 0.03, glow: 0.12 };
  const PUFFS = [[-1.3, 0.42, -0.1, 0.46], [1.3, 0.42, -0.1, 0.48], [-0.6, 0.85, -0.15, 0.62], [0.42, 0.98, -0.15, 0.76], [-0.72, 0.42, 0.2, 0.56], [0.74, 0.44, 0.2, 0.6], [0, 0.5, 0.35, 0.66]];
  m.part('cloud', () => PUFFS.forEach(([x, y, z, r], i) => oval(m, [x, y, z], [r * 1.12, r * 0.92, r], white, { n: 40, rows: 20, tag: `puff${i}`, over: names('puff', i), noShadow: true, shape: (p) => [p[0], Math.max(p[1], 0.06 + 0.25 * (p[1] - 0.06)), p[2]] })));
  return m;
}
/** A fence with room for `n` pales, one every 0.3 m, so it can be laid end to end. */
function fence(color, n = 10) {
  const m = new Model(), mat = paint(color, 0.16);
  m.part('rails', () => [0.2, 0.56].forEach((y) => m.box({ x: [0, n * 0.3], y: [y, y + 0.09], z: [-0.05, 0], bevel: 0.012, mat, tag: 'rail' })));
  m.part('pales', () => Array.from({ length: n }, (_, i) => { const x = 0.05 + i * 0.3; m.ext({ pts: [[x, 0], [x + 0.2, 0], [x + 0.2, 0.76], [x + 0.1, 0.9], [x, 0.76]], from: 0, to: 0.05, bevel: 0.015, mat, over: 'rail' }); for (const y of [0.245, 0.605]) m.paint({ p: circle(0.013, 10, x + 0.1, y).map((q) => [...q, 0.05]), n: [0, 0, 1], mat: paint('#6b7280') }); }));
  return m;
}
function barn() {
  const m = new Model(), red = paint('#b3261e', 0.14), dark = paint('#7d1712', 0.1), white = paint('#efe9dc', 0.2), roof = paint('#5a6270', 0.25), D = 1.9;
  const wall = [[-1.7, 0], [1.7, 0], [1.7, 1.75], [1.15, 2.65], [0, 3.2], [-1.15, 2.65], [-1.7, 1.75]];
  m.part('silo', () => {
    m.move(at(2.75, 0, -0.7), () => {
      const steel = { color: '#aab3c0', gloss: 0.5, metal: 0.35 };
      turned(m, [[0.62, 0], [0.62, 3.3]], { n: 48, mat: steel, tag: 'silo' });
      turned(m, smooth([[0.68, 3.28], [0.6, 3.62], [0.36, 3.88], [0.001, 3.98]], 16), { n: 48, mat: { color: '#c9483c', gloss: 0.35 }, over: 'silo', tag: 'dome' });
      for (let y = 0.45; y < 3.2; y += 0.45) turned(m, [[0.62, y], [0.645, y + 0.02], [0.645, y + 0.06], [0.62, y + 0.08]], { n: 48, mat: steel, over: 'silo', noShadow: true });
    });
  });
  m.part('walls', () => {
    m.ext({ pts: wall, from: -D, to: 0, mat: red, tag: 'walls', over: ['silo', 'dome'] });
    for (let x = -1.5; x < 1.6; x += 0.25) { const t = Math.abs(x) > 1.15 ? 1.75 + ((1.7 - Math.abs(x)) / 0.55) * 0.9 : 2.65 + ((1.15 - Math.abs(x)) / 1.15) * 0.55; m.paint({ p: [[x, 0, 0], [x, t, 0]], n: [0, 0, 1], mat: dark, width: 0.02, opacity: 0.6 }); }
  });
  m.part('doors', () => {
    m.box({ x: [-0.78, 0.78], y: [0, 1.42], z: [0, 0.07], bevel: 0.015, mat: red, over: 'walls', tag: 'door' });
    const bar = (a, b) => m.paint({ p: [a, b].map((q) => [...q, 0.07]), n: [0, 0, 1], mat: white, width: 0.1 });
    for (const s of [-1, 1]) { const [a, b] = s < 0 ? [-0.72, -0.05] : [0.05, 0.72]; bar([a, 0.06], [b, 0.06]); bar([a, 1.36], [b, 1.36]); bar([a, 0.06], [a, 1.36]); bar([b, 0.06], [b, 1.36]); bar([a, 0.06], [b, 1.36]); bar([b, 0.06], [a, 1.36]); }
    m.box({ x: [-0.36, 0.36], y: [1.9, 2.5], z: [0, 0.06], bevel: 0.015, mat: white, over: 'walls', tag: 'loft' });
    m.paint({ p: rect(-0.27, 1.99, 0.27, 2.41).map((q) => [...q, 0.06]), n: [0, 0, 1], mat: paint('#3a1512') });
  });
  m.part('roof', () => { // four boards, the low ones first
    const slab = (a, b, tag, over) => { const d = unit([b[0] - a[0], b[1] - a[1], 0]), n = [-d[1] * Math.sign(d[0]), Math.abs(d[0])], k = 0.12; m.ext({ pts: [a, b, [b[0] + n[0] * k, b[1] + n[1] * k], [a[0] + n[0] * k, a[1] + n[1] * k]], from: -D - 0.15, to: 0.2, bevel: 0.02, mat: roof, tag, over }); };
    for (const s of [-1, 1]) slab([s * 1.86, 1.5], [s * 1.15, 2.67], 'low', ['walls', 'silo', 'dome']);
    for (const s of [-1, 1]) slab([s * 1.2, 2.62], [0, 3.22], 'high', ['walls', 'low', 'silo', 'dome', 'loft']);
  });
  return m;
}
function rock() {
  const m = new Model(), stone = linear('#5f656f'), light = linear('#6a6f78');
  m.part('rock', () => oval(m, [0, 0.42, 0], [0.85, 0.5, 0.6], { color: '#5f656f', gloss: 0.06, skin: (p) => mix(stone, light, 0.5 + 0.5 * Math.sin(p[0] * 9 + Math.sin(p[1] * 11) * 2)) }, { n: 54, rows: 30, shape: (p) => { const k = 1 + 0.07 * Math.sin(p[0] * 5 + 1) + 0.06 * Math.sin(p[1] * 9 + p[2] * 6); return [p[0] * k, Math.max(0, p[1] * k), p[2] * k]; } }));
  return m;
}
/** A flower with an open face. `tulip` closes it to a cup. */
function flower(color, tulip) {
  const m = new Model(), stem = paint('#4d8f2f', 0.2), c = { color, gloss: 0.25 };
  m.part('stem', () => {
    tube(m, smooth([[0.03, 0, 0], [-0.03, 0.5, 0], [0, 1.05, 0]], 14), 0.035, stem, { tag: 'stem' });
    for (const s of [-1, 1]) mesh(m, Array.from({ length: 11 }, (_, i) => { const u = i / 10, w = 0.1 * Math.sin(Math.PI * Math.min(1, u * 0.96 + 0.04)); return Array.from({ length: 7 }, (_, j) => { const v = (j / 6) * 2 - 1; return [s * (0.02 + 0.36 * u), 0.12 + 0.52 * u - 0.24 * u * u + w * v * 0.75, 0.05 + 0.12 * Math.abs(v) * w + 0.08 * u]; }); }), { mat: stem, ring: false, over: 'stem' });
  });
  m.part('petals', () => {
    if (tulip) for (const [a, k] of [[150, 0], [30, 1], [90, 2], [215, 3], [-35, 4], [270, 5]].sort((p, q) => Math.sin((p[0] * Math.PI) / 180) * -1 - Math.sin((q[0] * Math.PI) / 180) * -1)) m.move(at(0, 1.0, 0), () => m.move(new m.stack[0].constructor().makeRotationY((a * Math.PI) / 180), () => mesh(m, Array.from({ length: 13 }, (_, i) => { const u = i / 12, w = 0.2 * Math.sin(Math.PI * (0.12 + 0.86 * u)) ** 0.8, out = 0.22 * Math.sin(Math.PI * Math.min(0.62, u * 0.72 + 0.02)); return Array.from({ length: 9 }, (_, j) => { const v = (j / 8) * 2 - 1; return [out - 0.05 * v * v, 0.02 + 0.52 * u, w * v]; }); }), { mat: c, ring: false, tag: `petal${k}`, over: ['stem', ...names('petal', 6)].filter((t) => t !== `petal${k}`) })));
    else m.move(at(0, 1.1, 0.06), () => {
      for (let i = 0; i < 9; i++) m.move(at(0, 0, 0, i * 40), () => oval(m, [0, 0.21, 0], [0.095, 0.17, 0.035], c, { n: 24, rows: 12, tag: 'petal', over: 'stem' }));
      oval(m, [0, 0, 0.03], [0.12, 0.12, 0.07], { color: '#eeb21a', gloss: 0.2 }, { n: 28, rows: 14, over: 'petal' });
    });
  });
  return m;
}
/** A tuft of grass, for the front of a lawn. */
function tuft() {
  const m = new Model(), rnd = dice(9), mats = ['#4f9a2d', '#62ad38', '#3f8425'].map((c) => paint(c, 0.15));
  m.part('grass', () => Array.from({ length: 15 }, (_, i) => { const a = (i / 14) * 2 - 1, h = 0.42 + 0.34 * (1 - a * a) + 0.12 * rnd(), x = a * 0.34; mesh(m, Array.from({ length: 9 }, (_, q) => { const u = q / 8, w = 0.035 * (1 - u) + 0.002, bend = a * 0.34 * u * u; return [[x - w + bend, h * u, 0.1 * rnd() * 0], [x + bend, h * u, 0.025 * (1 - u)], [x + w + bend, h * u, 0]]; }), { mat: mats[i % 3], ring: false, noShadow: true }); }));
  return m;
}

/** An animal sitting behind the table with its mouth open, seen from the front: a hippo, a bear or a bunny. */
function eater(kind) {
  const m = new Model(), hippo = kind === 'hippo', K = { hippo: ['#7f8ba0', '#98a3b6', '#d99aa5'], bear: ['#8a5a33', '#c99a68', '#c99a68'], bunny: ['#d9d5d0', '#efece8', '#e79aac'] }[kind];
  const skin = paint(K[0], hippo ? 0.4 : 0.1), muzzle = paint(K[1], hippo ? 0.42 : 0.1), pink = paint(K[2], 0.15), dark = paint('#1b1516', 0.5);
  const all = ['body', 'ear', 'inner', 'head', 'muzzle', 'lip'];
  m.part('body', () => { oval(m, [0, -0.55, -0.35], [1.12, 1.35, 0.8], skin, { n: 60, rows: 30, tag: 'body' }); for (const s of [-1, 1]) oval(m, [s * 0.98, -0.62, 0.05], [0.3, 0.72, 0.34], skin, { n: 36, rows: 20, over: 'body', tag: 'body' }); });
  m.part('ears', () => { for (const s of [-1, 1]) {
    if (kind === 'bunny') m.move(at(s * 0.3, 1.72, -0.1, -s * 10), () => { oval(m, [0, 0.5, 0], [0.2, 0.68, 0.13], skin, { n: 40, rows: 26, tag: 'ear', over: 'body' }); oval(m, [0, 0.48, 0.09], [0.11, 0.52, 0.07], pink, { n: 30, rows: 20, over: 'ear', tag: 'inner' }); });
    else { const [x, y, r] = hippo ? [0.56, 1.68, 0.19] : [0.62, 1.55, 0.29]; oval(m, [s * x, y, -0.1], [r, r * 1.08, r * 0.6], skin, { n: 36, rows: 20, tag: 'ear', over: 'body' }); oval(m, [s * x, y - 0.01, 0.0], [r * 0.6, r * 0.66, r * 0.45], pink, { n: 30, rows: 16, over: 'ear', tag: 'inner' }); }
  } });
  m.part('head', () => oval(m, [0, 0.95, 0], hippo ? [0.78, 0.78, 0.66] : [0.84, 0.76, 0.7], skin, { n: 70, rows: 38, tag: 'head', over: ['body', 'ear', 'inner'] }));
  // The mouth is open: a dark hollow below the muzzle, a tongue in it, and the jaw round it.
  const Y = hippo ? 0.36 : 0.5, W = hippo ? 1 : 0.56;
  m.part('mouth', () => {
    if (hippo) oval(m, [0, 0.16, 0.4], [0.86, 0.42, 0.5], muzzle, { n: 60, rows: 30, tag: 'jaw', over: all });
    oval(m, [0, Y - 0.14 * (hippo ? 1 : 0.9), hippo ? 0.78 : 0.62], [0.66 * W, hippo ? 0.31 : 0.24, 0.17], paint('#5a1220', 0.2), { n: 50, rows: 24, tag: 'mouth', over: [...all, 'jaw'] });
    oval(m, [0, Y - (hippo ? 0.3 : 0.24), hippo ? 0.9 : 0.74], [0.4 * W, 0.12, 0.08], paint('#d9566f', 0.4), { n: 36, rows: 18, tag: 'tongue', over: [...all, 'jaw', 'mouth'] });
  });
  m.part('muzzle', () => {
    const over = ['body', 'ear', 'inner', 'head', 'jaw', 'mouth', 'tongue'];
    if (hippo) { for (const s of [-1, 1]) m.box({ x: [s * 0.3 - 0.085, s * 0.3 + 0.085], y: [0.08, 0.4], z: [0.9, 1.0], r: 0.05, bevel: 0.02, mat: paint('#f3efe2', 0.5), tag: 'tooth', over }); }
    oval(m, [0, hippo ? 0.62 : 0.66, 0.5], hippo ? [0.98, 0.42, 0.6] : [0.42, 0.27, 0.34], muzzle, { n: 64, rows: 34, tag: 'muzzle', over: [...over, 'tooth'] });
    if (hippo) for (const s of [-1, 1]) oval(m, [s * 0.36, 0.82, 0.99], [0.1, 0.07, 0.06], dark, { n: 28, rows: 14, over: 'muzzle' });
    else { oval(m, [0, 0.82, 0.8], kind === 'bunny' ? [0.1, 0.07, 0.06] : [0.15, 0.1, 0.08], kind === 'bunny' ? pink : dark, { n: 28, rows: 14, over: 'muzzle' }); if (kind === 'bunny') for (const s of [-1, 1]) m.box({ x: [s * 0.065 - 0.06, s * 0.065 + 0.06], y: [0.32, 0.5], z: [0.76, 0.82], r: 0.03, bevel: 0.01, mat: paint('#f8f6f0', 0.5), over: [...over, 'muzzle'] }); }
  });
  m.part('eyes', () => { for (const s of [-1, 1]) { const x = s * (hippo ? 0.33 : 0.34), y = hippo ? 1.3 : 1.16, z = hippo ? 0.52 : 0.58; oval(m, [x, y, z], [0.125, 0.15, 0.09], dark, { n: 36, rows: 20, tag: 'eye', over: ['head', 'muzzle'] }); m.ball({ at: [x - 0.035, y + 0.055, z + 0.085], r: 0.036, mat: { color: '#ffffff', gloss: 0.3, glow: 0.7 }, over: ['eye', 'head'] }); } });
  return m;
}
/** A big white plate, seen from the side of the table. */
function plate() {
  const m = new Model(), white = { color: '#eceff3', gloss: 0.75 };
  m.part('plate', () => turned(m, smooth([[0.95, 0], [1.05, 0.03], [1.62, 0.17], [1.9, 0.24], [1.93, 0.265], [1.88, 0.275], [1.55, 0.2], [1.3, 0.12], [1.15, 0.085], [0.001, 0.08]], 44), { n: 110, mat: { ...white, skin: (p) => { const r = Math.hypot(p[0], p[2]); return r > 1.72 && r < 1.8 && p[1] > 0.2 ? linear('#3b8fd0') : linear('#eceff3'); } } }));
  return m;
}
/** A checked picnic cloth lying on the grass, its edges a little rumpled. */
function cloth() {
  const m = new Model(), blue = linear('#3f7fc4'), light = linear('#a9c8e8'), cream = linear('#f7f0e2');
  const X = 100, Z = 40, lift = (x, z) => 0.03 + 0.022 * Math.sin(x * 5.2 + z * 1.4) * Math.sin(z * 3 + 1) + 0.03 * Math.max(0, Math.abs(x) - 2.5) * Math.sin(z * 7);
  m.part('cloth', () => mesh(m, Array.from({ length: Z + 1 }, (_, i) => Array.from({ length: X + 1 }, (_, j) => { const x = (j / X) * 6 - 3, z = (i / Z) * 2.4 - 1.2; return [x + 0.02 * Math.sin(z * 9), lift(x, z), z + 0.02 * Math.sin(x * 8)]; })), { mat: { color: '#f7f0e2', gloss: 0.05, skin: (p) => { const a = Math.floor((p[0] + 3) / 0.3) % 2, b = Math.floor((p[2] + 1.2) / 0.3) % 2; return a && b ? blue : a || b ? light : cream; } }, ring: false }));
  return m;
}
/** An empty nest of twigs. Nothing lies in it, so it never adds to a count. */
function nest() {
  const m = new Model(), rnd = dice(17), TWIG = ['#6f4a26', '#8a6034', '#a37a45', '#5b3b1d', '#b88f58'].map((c) => paint(c, 0.12));
  m.part('hollow', () => mesh(m, [[0.02, 0.1], [0.5, 0.1], [0.95, 0.25], [1.22, 0.55]].map(([r, y]) => Array.from({ length: 60 }, (_, j) => { const a = (j / 60) * 2 * Math.PI; return [r * Math.cos(a), y, r * Math.sin(a)]; })), { mat: paint('#5b3b1d', 0.04), flip: true, tag: 'hollow' }));
  m.part('wall', () => turned(m, smooth([[0.7, 0], [1.1, 0.12], [1.34, 0.34], [1.38, 0.52], [1.24, 0.6]], 16), { n: 72, mat: paint('#6f4a26', 0.05), tag: 'wall', over: 'hollow' }));
  m.part('twigs', () => { for (let i = 0; i < 150; i++) {
    const a = rnd() * 2 * Math.PI, h = 0.05 + 0.58 * rnd(), r = 0.86 + 0.54 * Math.sin(Math.min(1, h * 1.75) * 1.45) + 0.03 * rnd(), span = 0.35 + 0.45 * rnd(), tip = (rnd() - 0.5) * 0.16;
    const pts = Array.from({ length: 9 }, (_, k) => { const u = k / 8 - 0.5, q = a + u * span; return [r * Math.cos(q), h + tip * u, r * Math.sin(q)]; });
    tube(m, pts, 0.026 + 0.012 * rnd(), TWIG[i % 5], { n: 7, up: [0, 1, 0], over: ['hollow', 'wall'], noShadow: true });
  } });
  return m;
}

/** One leaf from `c` toward `d`, `L` long, creased along its middle. */
const blade = (m, c, d, L, w, mat, more) => { const s = unit(cross(d, [0.1, 0.2, 1])); mesh(m, Array.from({ length: 6 }, (_, i) => { const u = i / 5, k = w * Math.sin(Math.PI * (0.12 + 0.88 * u)) + 0.001, q = add(add(c, d, L * u), [0, -1, 0], 0.18 * L * u * u); return [add(q, s, -k), add(q, [0, 0, 1], k * 0.5), add(q, s, k)]; }), { mat, ring: false, noShadow: true, ...more }); };
/** Pond weed under water: soft stems with rings of small leaves. `bitten`: eaten down to short stalks. */
function weed(bitten) {
  const m = new Model(), rnd = dice(21), mats = ['#3f9a3a', '#57b445', '#2f7d38'].map((c) => paint(c, 0.25)), stalk = paint('#5f8f3a', 0.2);
  const STEMS = [[-0.34, 1.5, -0.2, 0], [0.36, 1.35, 0.2, 1.7], [0.02, 1.95, 0.06, 3], [-0.16, 1.05, -0.3, 4.4], [0.2, 0.9, 0.3, 5.2]];
  m.part('weed', () => STEMS.forEach(([x, tall, lean, turn], k) => {
    const H = bitten ? 0.26 + 0.07 * k : tall, z = k * 0.05, spot = (y) => [x + lean * (y / tall) + 0.07 * Math.sin(y * 3.4 + turn) * Math.min(1, y * 2), y, z];
    tube(m, Array.from({ length: 22 }, (_, i) => spot((H * i) / 21)), 0.022, stalk, { n: 8, tag: 'stem' });
    const rings = Math.round(H / 0.085);
    for (let r = 1; r <= rings; r++) {
      const u = r / rings, L = bitten ? 0.1 + 0.05 * rnd() : 0.25 * (0.55 + 0.6 * Math.sin(Math.PI * Math.min(1, 0.2 + u * 0.72)));
      for (let q = 0; q < (bitten ? 3 : 6); q++) { const a = q * 1.047 + r * 0.6 + rnd() * 0.3, d = unit([Math.cos(a), 0.45 + 0.75 * u, Math.abs(Math.sin(a)) * 0.7]); blade(m, spot((H * r) / rings), d, L * (0.85 + 0.3 * rnd()), 0.034, mats[(r + q) % 3], { over: 'stem' }); }
    }
  }));
  return m;
}
/** Bulrushes at the edge of a pond. */
function reeds() {
  const m = new Model(), rnd = dice(4), mats = ['#4c8c34', '#639f3c', '#39742d'].map((c) => paint(c, 0.2)), head = paint('#7a4a24', 0.08), stalk = paint('#7f9a48', 0.2);
  m.part('blades', () => Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * 2 - 1, h = 1.5 + 0.75 * rnd() - 0.4 * a * a, x = a * 0.3; mesh(m, Array.from({ length: 16 }, (_, q) => { const u = q / 15, w = 0.045 * (1 - u ** 2.2) + 0.002, bend = a * 0.62 * u * u + 0.05 * Math.sin(i * 2) * u; return [[x - w + bend, h * u, -0.05], [x + bend, h * u, 0], [x + w + bend, h * u, -0.03]]; }), { mat: mats[i % 3], ring: false, noShadow: true, tag: 'blade' }); }));
  m.part('heads', () => [[-0.2, 2.15, -0.16], [0.08, 2.5, 0.05], [0.3, 1.95, 0.22]].forEach(([x, h, lean]) => { const spot = (u) => [x + lean * u * u, h * u, 0.08]; tube(m, Array.from({ length: 12 }, (_, i) => spot(i / 11)), 0.016, stalk, { n: 8, over: 'blade', tag: 'stalk' }); tube(m, [0.74, 0.755, 0.77, 0.8, 0.85, 0.89, 0.905, 0.915].map(spot), 0.062, head, { n: 20, over: ['blade', 'stalk'] }); }));
  return m;
}

export const scenery = {
  tree: { view: front(5, 2.4), build: () => tree(false), side: 300 },
  'apple-tree': { view: front(5, 2.4), build: () => tree(true), side: 300 },
  pine: { view: front(5, 2.2), build: pine, side: 280 },
  bush: { view: front(2.6, 0.6), build: () => bush(false), side: 200 },
  'berry-bush': { view: front(2.6, 0.6), build: () => bush(true), side: 200 },
  cloud: { view: front(4, 0.8), build: cloud, side: 240 },
  'white-fence': { view: front(3.4, 0.45, 1.5), build: () => fence('#eceef0'), side: 360 },
  'wood-fence': { view: front(3.4, 0.45, 1.5), build: () => fence('#c58a4e'), side: 360 },
  barn: { view: { ...front(6, 1.9, 0.7), from: [-6.5, 7.5, 26] }, build: barn, side: 300 },
  rock: { view: front(2, 0.4), build: rock, side: 160 },
  'pink-daisy': { view: front(1.6, 0.75), build: () => flower('#ec6aa8'), side: 130 },
  'white-daisy': { view: front(1.6, 0.75), build: () => flower('#f1f1f4'), side: 130 },
  'yellow-tulip': { view: front(1.6, 0.75), build: () => flower('#f2b71c', true), side: 130 },
  'red-tulip': { view: front(1.6, 0.75), build: () => flower('#e0344a', true), side: 130 },
  'purple-tulip': { view: front(1.6, 0.75), build: () => flower('#9b5de0', true), side: 130 },
  'hippo-eater': { view: front(3.4, 0.75), build: () => eater('hippo'), side: 300 },
  'bear-eater': { view: front(3.4, 0.75), build: () => eater('bear'), side: 300 },
  'bunny-eater': { view: front(3.4, 0.95), build: () => eater('bunny'), side: 320 },
  plate: { view: front(4.4, 0.1), build: plate, side: 420 },
  cloth: { view: { from: [0, 11, 18], to: [0, 0, 0], fov: 18, size: 900 }, build: cloth, side: 560 },
  nest: { view: front(3.2, 0.3), build: nest, side: 260 },
  tuft: { view: front(1.2, 0.35), build: tuft, side: 100 },
  'pond-weed': { view: front(2.4, 1), build: () => weed(false), side: 320 },
  'pond-weed-bitten': { view: front(1.6, 0.4), build: () => weed(true), side: 150 },
  reeds: { view: front(3, 1.2), build: reeds, side: 260 },
};
