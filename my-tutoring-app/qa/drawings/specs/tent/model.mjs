/** An orange ridge tent with its door tied open. Metres. */
import { Model, at } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, tube, turned } from '../../kit/shapes.mjs';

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

/** The poles that hold the cloth up, and what is in the tent. */
function inside(m) {
  const H = 1.75, D = 1.35;
  m.part('pole', () => { m.rod([0, 0.03, -D + 0.05], [0, H, -D + 0.05], 0.03, pole); m.rod([0, H + 0.02, -D], [0, H + 0.02, D + 0.09], 0.03, pole); });
  m.part('lantern', () => { m.hose({ pts: [[0, H, 0.1], [0, H - 0.3, 0.1]], r: 0.012, mat: pole }); m.move(at(0, H - 0.62, 0.1), () => { turned(m, [[0.1, 0], [0.11, 0.05], [0.11, 0.24], [0.08, 0.32], [0.001, 0.33]], { n: 28, mat: { color: '#ffe9a0', glow: 1, gloss: 0 } }); }); });
}

export const views = {
  topics: ['a tent', 'tents', 'pitch a tent', 'camping'],
  whole: { says: 'A tent is a cloth house you can carry.' },
  parts: {
    says: 'Poles hold the cloth up. Ropes and pegs pull it tight.',
    shows: [
      { name: 'Pole', hue: 'blue', of: ['pole'], tells: 'It holds the tent up.', at: [-0.1, 0.73, 1.63] },
      { name: 'Ropes', hue: 'cyan', of: ['ropes'], tells: 'They pull the cloth tight.', at: [-1.87, -0.35, 0.61] },
      { name: 'Door flaps', hue: 'pink', of: ['door'], tells: 'They open and close.', at: [-0.62, 0.31, 1.28] },
      { name: 'Cloth', hue: 'orange', of: ['walls', 'back'], tells: 'It keeps the wind and rain out.', at: [-0.3, 0.73, -0.59] },
      { name: 'Floor', hue: 'purple', of: ['floor'], tells: 'It keeps you dry.', at: [0.36, -0.26, 0.27] },
    ],
  },
  inside: {
    says: 'Two poles stand up and one lies along the top. The cloth hangs over them, and you sleep below.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Poles', hue: 'blue', of: ['pole'], tells: 'They hold the cloth up.', at: [0.51, 1.6, 0.62] },
      { name: 'Lantern', hue: 'amber', of: ['lantern'], tells: 'It gives light at night.', at: [-0.02, 1.27, 0.15] },
      { name: 'Sleeping bag', hue: 'purple', of: ['bed'], tells: 'It keeps you warm all night.', at: [0.5, 0.11, 0.19] },
    ],
  },
};
