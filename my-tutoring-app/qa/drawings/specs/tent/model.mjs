/** An orange ridge tent with its door tied open. Metres. */
import { Model, at } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, tube } from '../../kit/shapes.mjs';

export const view = { from: [-4.6, 3.4, 9], to: [0.05, 0.75, 0], fov: 25, size: 1000 };
const cloth = { color: '#d9660a', gloss: 0.14 }, inner = { color: '#7a3405', gloss: 0.05 }, floor = paint('#2c5f86', 0.15), pole = { color: '#b7bfca', metal: 1, gloss: 0.8 }, rope = paint('#dfe3ea', 0.1), peg = paint('#8d97a6', 0.5);

export function build() {
  const m = new Model(), W = 1.35, H = 1.75, D = 1.35;
  const wall = (s, mat, k, o) => mesh(m, Array.from({ length: 15 }, (_, i) => Array.from({ length: 19 }, (_, j) => { const u = i / 14, v = j / 18, sag = 0.1 * Math.sin(Math.PI * u) * (0.5 + 0.5 * Math.sin(Math.PI * v)) - k; return [s * (W * u - sag), H * (1 - u) - sag * 0.6 - 0.05 * Math.sin(Math.PI * v) * (1 - u), -D + 2 * D * v]; })), { mat, ring: false, ...o });
  m.part('floor', () => m.box({ x: [-W, W], y: [0, 0.03], z: [-D, D], mat: floor, tag: 'floor' }));
  m.part('back', () => m.ext({ pts: [[-W, 0.03], [W, 0.03], [0, H]], from: -D, to: -D + 0.02, mat: inner, over: 'floor', tag: 'back' }));
  m.part('walls', () => { wall(1, inner, 0, { over: ['floor', 'back'], tag: 'right' }); });
  m.part('bed', () => { tube(m, [[0.35, 0.2, 0.95], [0.35, 0.2, 0.2], [0.35, 0.2, -0.8]], 0.2, paint('#1f7a4a', 0.2), { up: [0, 1, 0], flat: 0.8, over: ['floor', 'back', 'right'], tag: 'bed' }); });
  m.part('walls', () => wall(-1, cloth, 0, { over: ['floor', 'back', 'right', 'bed'], tag: 'left' }));
  // The door is two flaps. Each is drawn back to the side.
  m.part('door', () => { for (const s of [-1, 1]) {
    mesh(m, Array.from({ length: 13 }, (_, i) => { const u = i / 12; return Array.from({ length: 11 }, (_, j) => { const v = j / 10, out = W * u, open = (0.9 * u ** 0.7 - 0.12 * Math.sin(Math.PI * u)) * 0.72; return [s * (out + (open - out) * v), H * (1 - u) + 0.02, D + 0.02 + 0.05 * Math.sin(v * 9) * u * v + 0.06 * v]; }); }), { mat: cloth, ring: false, over: ['left', 'right', 'floor', 'bed', 'back'], tag: 'flap' });
    m.hose({ pts: Array.from({ length: 13 }, (_, i) => { const u = i / 12; return [s * (0.9 * u ** 0.7 - 0.12 * Math.sin(Math.PI * u)) * 0.72, H * (1 - u) + 0.02, D + 0.1]; }), r: 0.02, mat: paint('#e9b06a', 0.2), over: 'flap' });
  } });
  m.part('pole', () => { m.rod([0, 0.0, D + 0.12], [0, H + 0.16, D + 0.12], 0.03, pole, { over: ['flap', 'floor', 'left'], tag: 'pole' }); m.ball({ at: [0, H + 0.17, D + 0.12], r: 0.05, mat: pole, over: 'pole' }); });
  m.part('ropes', () => { [[[0, H + 0.12, D + 0.12], [0.55, 0.02, D + 1.35]], [[-W * 0.62, H * 0.36, D - 0.1], [-W - 0.75, 0.02, D + 0.1]], [[-W * 0.62, H * 0.36, -D + 0.1], [-W - 0.75, 0.02, -D]]].forEach(([a, b], i) => { m.hose({ pts: [a, b], r: 0.014, mat: rope, over: ['left', 'flap', 'pole'], tag: `rope${i}` }); m.rod([b[0] - (i ? 0.04 : 0), 0, b[2]], [b[0] - (i ? 0.1 : -0.04), 0.17, b[2] + (i ? 0 : 0.05)], 0.025, peg, { over: `rope${i}` }); }); });
  return m;
}
