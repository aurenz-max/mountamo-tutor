/**
 * The animal friends of the canvases (`Buddy` in service/gen-display/sdkSource.ts): a bear, dog, cat, bunny, lion and frog, each in
 * three pieces, so its head can nod and its arm can wave. The face is left off the head: Buddy draws the eyes and the mouth, which
 * change with the mood. One unit is 40 of Buddy's own units, with the friend standing on y = 0 and looking straight at the child.
 * Hats, clothes and things to hold are placed on these measures by the canvases, so keep the sizes when you restyle one.
 */
import { Model, at, turnY } from '../kit/solids.mjs';
import { paint } from '../kit/materials.mjs';
import { mesh, oval } from '../kit/shapes.mjs';

const KINDS = {
  bear: { fur: '#a4682f', pale: '#e6c48c', ear: 'round', snout: true },
  dog: { fur: '#c48e52', pale: '#f0dcb8', ear: 'flop', snout: true },
  cat: { fur: '#d2701c', pale: '#f6d9a6', ear: 'point' },
  bunny: { fur: '#d9dde3', pale: '#f4f5f7', ear: 'long' },
  lion: { fur: '#e09c34', pale: '#f3d79a', ear: 'round', mane: '#8a4a22', snout: true },
  frog: { fur: '#4fae45', pale: '#c9e58c', frog: true },
};
const soft = (c) => paint(c, 0.12), ink = paint('#1d1410', 0.7), pink = paint('#e58ea0', 0.2);

function head(kind) {
  const k = KINDS[kind], m = new Model(), fur = k.frog ? paint(k.fur, 0.4) : soft(k.fur), pale = soft(k.pale), back = [];
  const add = (tag, at, r, mat, more = {}) => { oval(m, at, r, mat, { n: 48, rows: 26, tag, over: [...new Set(back)].filter((t) => t !== tag), ...more }); back.push(tag); };
  if (k.mane) m.part('mane', () => { for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 14; i++) { const a = ((i + ring * 0.5) / 14) * 2 * Math.PI, r = ring ? 0.98 : 1.18, tag = `tuft${ring}-${i}`; oval(m, [r * Math.cos(a), 2.85 + r * Math.sin(a), -0.35 + ring * 0.2], [0.34, 0.34, 0.26], soft(k.mane), { n: 26, rows: 14, tag, over: back.slice() }); back.push(tag); } });
  m.part('ears', () => { for (const s of [-1, 1]) {
    if (k.ear === 'round') { add('ear', [s * 0.75, 3.65, -0.1], [0.375, 0.375, 0.2], fur); add('inner', [s * 0.75, 3.64, 0.06], [0.21, 0.21, 0.09], pale); }
    if (k.ear === 'long') m.move(at(s * 0.4, 3.7, -0.1, -s * 10), () => { add('ear', [0, 0.72, 0], [0.275, 0.86, 0.17], fur); add('inner', [0, 0.72, 0.12], [0.14, 0.62, 0.08], pink); });
    if (k.ear === 'point') for (const [tag, q, z, mat] of [['ear', 1, 0, fur], ['inner', 0.62, 0.13, pink]]) { // a soft cone, leaning out
      const base = [s * 0.6, 3.22], tip = [s * 0.88, 4.22];
      mesh(m, Array.from({ length: 13 }, (_, i) => { const u = i / 12, w = 0.36 * q * Math.sqrt(1 - u) * (0.55 + 0.45 * (1 - u)) + 0.004; return Array.from({ length: 30 }, (_, j) => { const a = (j / 30) * 2 * Math.PI; return [base[0] + (tip[0] - base[0]) * u * q + w * Math.cos(a), base[1] + (tip[1] - base[1]) * u * q + (1 - q) * 0.12, z - 0.05 + w * 0.42 * Math.sin(a)]; }); }), { mat, tag, over: back.slice() }); back.push(tag);
    }
  } });
  if (k.frog) m.part('eyes', () => { for (const s of [-1, 1]) { add('bulb', [s * 0.5, 3.45, 0], [0.4, 0.4, 0.36], fur); } });
  m.part('head', () => add('head', [0, 2.8, 0], k.frog ? [1.15, 0.85, 0.85] : [1, 0.95, 0.85], fur, { n: 72, rows: 40 }));
  if (k.frog) m.part('whites', () => { for (const s of [-1, 1]) add('white', [s * 0.5, 3.45, 0.25], [0.24, 0.24, 0.17], paint('#f2f4f0', 0.6), { over: ['bulb', 'head'] }); for (const s of [-1, 1]) oval(m, [s * 0.1, 2.78, 0.84], [0.035, 0.025, 0.03], ink, { n: 14, rows: 8, over: 'head' }); });
  if (k.ear === 'flop') m.part('ears', () => { for (const s of [-1, 1]) m.move(at(s * 0.95, 2.86, 0.18, s * 13), () => add('flop', [0, 0, 0], [0.29, 0.66, 0.2], soft('#7c4c24'))); });
  if (!k.frog) m.part('snout', () => {
    if (k.snout) add('snout', [0, 2.475, 0.68], [0.45, 0.34, 0.3], pale);
    else for (const s of [-1, 1]) add('cheek', [s * 0.17, 2.46, 0.74], [0.24, 0.19, 0.14], pale, { over: ['head', ...(s > 0 ? ['cheek'] : [])] });
    const small = kind === 'cat' || kind === 'bunny';
    add('nose', [0, 2.66, k.snout ? 0.95 : 0.86], small ? [0.125, 0.085, 0.07] : [0.175, 0.125, 0.1], small ? paint('#e0698a', 0.5) : ink);
  });
  return m;
}
function body(kind) {
  const k = KINDS[kind], m = new Model(), fur = k.frog ? paint(k.fur, 0.4) : soft(k.fur), pale = soft(k.pale);
  m.part('body', () => { oval(m, [0, 1.25, 0], [1, 1.1, 0.8], fur, { n: 72, rows: 40, tag: 'body' }); oval(m, [0, 1.1, 0.56], [0.64, 0.74, 0.34], pale, { n: 56, rows: 30, tag: 'belly', over: 'body' }); });
  m.part('feet', () => { for (const s of [-1, 1]) { oval(m, [s * 0.52, 0.22, 0.62], [0.42, 0.26, 0.42], fur, { n: 44, rows: 24, tag: 'foot', over: ['body', 'belly'] }); if (!k.frog) for (const t of [-1, 0, 1]) oval(m, [s * 0.52 + t * 0.2, 0.24 + (t ? 0 : 0.03), 1.0 - 0.06 * Math.abs(t)], [0.075, 0.06, 0.04], pale, { n: 18, rows: 10, over: 'foot' }); } });
  return m;
}
/** Sitting on the floor with its legs out, the soles to the child. */
function sitting(kind) {
  const k = KINDS[kind], m = new Model(), fur = soft(k.fur), pale = soft(k.pale);
  m.part('body', () => { oval(m, [0, 1.2, 0], [1.04, 1.12, 0.8], fur, { n: 72, rows: 40, tag: 'body' }); oval(m, [0, 1.12, 0.56], [0.66, 0.74, 0.34], pale, { n: 56, rows: 30, tag: 'belly', over: 'body' }); });
  m.part('feet', () => { for (const s of [-1, 1]) {
    oval(m, [s * 0.92, 0.46, 0.7], [0.5, 0.48, 0.5], fur, { n: 48, rows: 28, tag: 'foot', over: ['body', 'belly'] });
    oval(m, [s * 0.93, 0.36, 1.12], [0.25, 0.2, 0.12], pale, { n: 30, rows: 16, over: 'foot' });
    for (const t of [-1, 0, 1]) oval(m, [s * 0.93 + t * 0.2, t ? 0.63 : 0.7, 1.1], [0.075, 0.07, 0.05], pale, { n: 18, rows: 10, over: 'foot' });
  } });
  return m;
}
/** The whole bear from behind, walking off. */
function away(kind) {
  const k = KINDS[kind], m = new Model(), fur = soft(k.fur);
  m.part('feet', () => { for (const s of [-1, 1]) oval(m, [s * 0.52, 0.22, 0.1], [0.42, 0.24, 0.42], fur, { n: 40, rows: 22 }); });
  m.part('arms', () => { for (const s of [-1, 1]) m.move(at(s * 0.97, 1.35, 0, s * 18), () => oval(m, [0, 0, 0], [0.27, 0.58, 0.27], fur, { n: 40, rows: 24 })); });
  m.part('body', () => oval(m, [0, 1.25, 0.1], [1, 1.1, 0.8], fur, { n: 72, rows: 40, tag: 'body', over: ['feet', 'arms'] }));
  m.part('tail', () => oval(m, [0, 0.7, 0.86], [0.24, 0.22, 0.2], soft(k.pale), { n: 30, rows: 18, over: 'body' }));
  m.part('ears', () => { for (const s of [-1, 1]) oval(m, [s * 0.75, 3.65, 0.3], [0.375, 0.375, 0.2], fur, { n: 40, rows: 22, tag: 'ear' }); });
  m.part('head', () => oval(m, [0, 2.8, 0.5], [1, 0.95, 0.85], fur, { n: 72, rows: 40, tag: 'head', over: ['ear', 'body'] }));
  return m;
}
/** One arm, hanging down with its middle at the origin. */
function arm(kind) {
  const k = KINDS[kind], m = new Model();
  m.part('arm', () => oval(m, [0, 0, 0], [0.27, 0.58, 0.27], k.frog ? paint(k.fur, 0.4) : soft(k.fur), { n: 40, rows: 26 }));
  return m;
}
const view = (y, w) => ({ from: [0, y + 6, 60], to: [0, y, 0], fov: (Math.atan(w / 2 / 60) * 360) / Math.PI, size: 900 });
export const cast = Object.fromEntries(Object.keys(KINDS).flatMap((kind) => [
  [`${kind}-head`, { view: view(3, 3.4), build: () => head(kind), side: 270 }],
  [`${kind}-body`, { view: view(1.2, 2.6), build: () => body(kind), side: 240 }],
  ...(['bear', 'bunny', 'cat'].includes(kind) ? [[`${kind}-sit`, { view: view(1.2, 3.2), build: () => sitting(kind), side: 260 }]] : []),
  ...(kind === 'bear' ? [['bear-away', { view: view(2, 4), build: () => away(kind), side: 340 }]] : []),
  [`${kind}-arm`, { view: view(0, 1.4), build: () => arm(kind), side: 110 }],
]));
