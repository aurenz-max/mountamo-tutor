/** A wooden chair. Decimetres. */
import { Model, at, turnX } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth } from '../../kit/shapes.mjs';

export const view = { from: [-5.2, 5.6, 11], to: [0, 1.6, 0], fov: 23, size: 1000 };
const wood = paint('#a4662c', 0.4), pale = paint('#b5773a', 0.42);

export function build() {
  const m = new Model(), W = 1.05, D = 1.0, S = 1.42, leg = 0.1, lean = -0.13;
  const back = (y) => -D + (y > S ? (y - S) * lean : 0);
  m.part('legs', () => {
    for (const x of [-W + leg, W - leg]) m.box({ x: [x - leg, x + leg], y: [0, S], z: [-D, -D + 2 * leg], bevel: 0.025, mat: wood });
    for (const x of [-W + leg, W - leg]) m.box({ x: [x - leg, x + leg], y: [0, S], z: [D - 2 * leg, D], bevel: 0.025, mat: wood });
  });
  m.part('bars', () => {
    m.box({ x: [-W + 2 * leg, W - 2 * leg], y: [0.52, 0.66], z: [D - 0.15, D - 0.05], bevel: 0.02, mat: wood });
    m.box({ x: [-W + 2 * leg, W - 2 * leg], y: [0.52, 0.66], z: [-D + 0.05, -D + 0.15], bevel: 0.02, mat: wood });
    for (const x of [-W + 0.1, W - 0.1]) m.box({ x: [x - 0.05, x + 0.05], y: [0.34, 0.48], z: [-D + 2 * leg, D - 2 * leg], bevel: 0.02, mat: wood });
  });
  m.part('seat', () => { m.box({ x: [-W - 0.07, W + 0.07], y: [S, S + 0.16], z: [-D + 0.02, D + 0.1], r: 0.03, bevel: 0.05, mat: pale, tag: 'seat' });
    for (let i = 0; i < 7; i++) { const x = -W + 0.12 + i * 0.32; m.paint({ p: smooth([[x, S + 0.16, -D + 0.12], [x + 0.05 * Math.sin(i * 2), S + 0.16, 0], [x - 0.02, S + 0.16, D + 0.02]], 10), n: [0, 1, 0], mat: paint('#6d3d14'), width: 0.016, opacity: 0.45 }); } });
  m.part('back', () => m.move(at(0, S + 0.16, -D + 0.12).multiply(turnX(-7)), () => {
    for (const x of [-W + leg, W - leg]) m.box({ x: [x - leg, x + leg], y: [0, 1.95], z: [-0.09, 0.09], bevel: 0.025, mat: wood, over: 'seat', tag: 'post' });
    m.box({ x: [-W + 2 * leg, W - 2 * leg], y: [0.28, 0.44], z: [-0.05, 0.05], bevel: 0.02, mat: wood, over: 'seat', tag: 'rail' });
    for (const x of [-0.46, 0, 0.46]) m.box({ x: [x - 0.09, x + 0.09], y: [0.44, 1.5], z: [-0.035, 0.035], bevel: 0.015, mat: pale, over: 'rail', tag: 'slat' });
    m.ext({ pts: [[-W - 0.02, 1.5], [W + 0.02, 1.5], ...Array.from({ length: 17 }, (_, i) => { const x = (W + 0.02) * (1 - i / 8); return [x, 1.9 + 0.17 * (1 - (x / W) ** 2)]; })], from: -0.02, to: 0.13, bevel: 0.03, mat: pale, over: ['post', 'slat'] });
  }));
  return m;
}

export const views = {
  topics: ['a chair', 'chairs', 'parts of a chair'],
  whole: { says: 'A chair is for sitting on.' },
  parts: {
    says: 'Four legs hold up the seat. The back holds you up.',
    shows: [
      { name: 'Back', hue: 'cyan', of: ['back'], tells: 'It is what you lean on.', at: [0.06, 3.3, -1.22] },
      { name: 'Seat', hue: 'amber', of: ['seat'], tells: 'It is what you sit on.', at: [-0.48, 1.39, -0.13] },
      { name: 'Legs', hue: 'pink', of: ['legs'], tells: 'They stand on the floor.', at: [-0.49, 0.62, -0.2] },
      { name: 'Bars', hue: 'purple', of: ['bars'], tells: 'They stop the legs from wobbling.', at: [0.88, 0.42, 0.45] },
    ],
  },
};
