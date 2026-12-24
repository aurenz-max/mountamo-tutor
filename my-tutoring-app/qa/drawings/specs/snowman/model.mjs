/** A snowman with a hat, scarf and carrot nose. Metres. */
import { at, circle, Model, rect, vertsOf } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { oval, smooth, tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.4, 2.8, 10], to: [0, 1.62, 0], fov: 23, size: 760 };
const snow = { color: '#ccd6e6', gloss: 0.08 }, coal = paint('#14161c', 0.4), felt = paint('#1a1d26', 0.15), red = paint('#b01022', 0.15), wood = { color: '#5d3f24', gloss: 0.05 };

export function build() {
  const m = new Model(), soft = { n: 36, rows: 18 };
  m.part('arms', () => { for (const s of [-1, 1]) { tube(m, smooth([[s * 0.5, 1.62, 0.05], [s * 1.0, 1.95, 0.12], [s * 1.38, 2.2, 0.1]], 8), (u) => 0.045 - 0.015 * u, wood, { n: 10, tag: 'arm' }); for (const [x, y] of [[1.42, 1.98], [1.22, 2.36]]) tube(m, [[s * 1.1, 2.02, 0.12], [s * (1.1 + x) / 2, (2.03 + y) / 2, 0.12], [s * x, y, 0.13]], 0.022, wood, { n: 8, over: 'arm' }); } });
  m.part('body', () => { oval(m, [0, 0.72, 0], [0.92, 0.8, 0.88], snow, { ...soft, tag: 'low' }); oval(m, [0, 1.68, 0], [0.66, 0.6, 0.64], snow, { ...soft, over: ['low', 'arm'], tag: 'mid' }); });
  m.part('head', () => oval(m, [0, 2.45, 0], [0.49, 0.46, 0.48], snow, { ...soft, over: ['mid', 'low'], tag: 'head' }));
  m.part('scarf', () => { const o = { over: ['mid', 'head', 'low'] }; tube(m, circle(1, 40).map(([x, z]) => [0.44 * x, 2.1 + 0.03 * z, 0.44 * z]), 0.115, red, { n: 16, loop: true, up: [0, 1, 0], ...o, tag: 'scarf' }); m.move(at(0.2, 2.06, 0.5, 9), () => m.ext({ pts: rect(-0.12, -0.68, 0.12, 0.02), from: 0.02, to: 0.1, bevel: 0.02, mat: red, over: ['scarf', 'mid'], tag: 'end' })); m.move(at(0.2, 2.06, 0.5, 9), () => { for (let i = 0; i < 5; i++) m.box({ x: [-0.11 + i * 0.046, -0.077 + i * 0.046], y: [-0.8, -0.68], z: [0.04, 0.08], mat: red, over: ['mid', 'end'] }); }); });
  m.part('face', () => {
    const o = { over: 'head' }, on = (x, y, k = 1) => [x, 2.45 + y, 0.48 * k * Math.sqrt(Math.max(0, 1 - (x / 0.49) ** 2 - (y / 0.46) ** 2))];
    for (const s of [-1, 1]) m.ball({ at: on(s * 0.17, 0.12), r: 0.055, mat: coal, ...o });
    for (let i = -2; i <= 2; i++) m.ball({ at: on(i * 0.1, -0.2 + 0.018 * i * i), r: 0.032, mat: coal, ...o });
    tube(m, [[0, 2.44, 0.42], [-0.16, 2.42, 0.6], [-0.44, 2.38, 0.86]], (u) => 0.085 * (1 - u) + 0.01, { color: '#d8620a', gloss: 0.3 }, { up: [0, 1, 0], ...o });
  });
  m.part('buttons', () => { for (const y of [1.9, 1.66, 1.42]) m.ball({ at: [0, y, 0.64 * Math.sqrt(1 - ((y - 1.68) / 0.6) ** 2)], r: 0.055, mat: coal, over: ['mid', 'end'] }); });
  m.part('hat', () => m.move(at(0, 2.76, -0.02, -7), () => { const o = { over: 'head' }; turned(m, smooth([[0.001, 0], [0.55, 0], [0.6, 0.03], [0.55, 0.06], [0.001, 0.06]], 16), { n: 44, mat: felt, ...o, tag: 'brim' }); turned(m, [[0.36, 0.05], [0.35, 0.2], [0.36, 0.55], [0.34, 0.58], [0.001, 0.585]], { n: 40, mat: felt, over: ['head', 'brim'], tag: 'crown' }); turned(m, [[0.366, 0.06], [0.362, 0.17]], { n: 40, mat: red, over: ['crown', 'brim'] }); }));
  return m;
}

export const views = {
  topics: ['snowman', 'snowmen'],
  whole: { says: 'Roll the snow into three big balls!' },
  parts: {
    says: 'The biggest ball goes at the bottom. The smallest goes on top.',
    shows: [
      { name: 'Hat', hue: 'purple', of: ['hat'], tells: 'It sits on top.', at: [0.06, 3.06, -0.03] },
      { name: 'Carrot nose', hue: 'orange', of: [(s) => s.part === 'face' && Math.max(...vertsOf(s).map(p => p[2])) > 0.7], tells: 'It points at you.', at: [-0.03, 2.45, 0.64] },
      { name: 'Coal', hue: 'cyan', of: ['face', 'buttons'], tells: 'They make the eyes, mouth and buttons.', at: [0, 1.42, 0.57] },
      { name: 'Scarf', hue: 'pink', of: ['scarf'], tells: 'It goes round the neck.', at: [0.23, 2.08, 0.41] },
      { name: 'Stick arms', hue: 'amber', of: ['arms'], tells: 'They are twigs from a tree.', at: [-1.15, 2.04, -0.05] },
      { name: 'Snowballs', hue: 'blue', of: ['body', 'head'], tells: 'They are big at the bottom.', at: [-0.18, 0.67, 0.09] },
    ],
  },
};
