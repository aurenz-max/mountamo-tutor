/** A school microscope, facing left. Decimetres. */
import { rad, at, turnX, round, circle, Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, turned } from '../../kit/shapes.mjs';

export const view = { from: [-4.6, 2.6, 9], to: [0, 1.62, 0], fov: 24, size: 850 };
const white = paint('#dfe4ec', 0.55), black = paint('#262c38', 0.45), steel = { color: '#b0b9c5', metal: 1, gloss: 0.7 }, glass = { color: '#a9d8f2', gloss: 1 }, LEAN = 24, X = -0.35;

export function build() {
  const m = new Model(), o = ['base'];
  m.part('base', () => { m.ext({ pts: round([[-1.05, 0.62], [0.95, 0.62], [0.95, -0.62], [-1.05, -0.62]], 0.24), axis: 'y', from: 0, to: 0.22, bevel: 0.05, mat: black, tag: 'base' }); });
  m.part('light', () => m.move(at(X, 0.22, 0), () => { turned(m, [[0.3, 0], [0.3, 0.12], [0.26, 0.16]], { n: 48, mat: black, over: o, tag: 'pot' }); turned(m, [[0.27, 0.155], [0.18, 0.19], [0.001, 0.2]], { n: 40, mat: { color: '#ffe48a', glow: 1.1, gloss: 0 }, over: ['base', 'pot'], tag: 'lamp' }); }));
  m.part('arm', () => { m.ext({ pts: smooth([[0.4, 0.2], [0.92, 0.2], [0.98, 1.0], [0.92, 1.9], [0.55, 2.5], [0.05, 2.72], [-0.1, 2.5], [0.25, 2.25], [0.55, 1.8], [0.62, 1.0]], 60, true), from: -0.17, to: 0.17, bevel: 0.05, mat: white, over: o, tag: 'arm' }); });
  m.part('stage', () => { m.box({ x: [-1.0, 0.62], y: [1.06, 1.15], z: [-0.56, 0.56], bevel: 0.02, mat: black, over: ['base', 'arm', 'pot', 'lamp'], tag: 'stage' }); });
  m.part('slide', () => { m.box({ x: [X - 0.2, X + 0.2], y: [1.15, 1.17], z: [-0.44, 0.44], mat: glass, over: 'stage', tag: 'slide' }); m.ext({ pts: circle(0.08, 24, X, 0), axis: 'y', from: 1.17, to: 1.18, mat: paint('#3f8f3a', 0.2), over: ['slide', 'stage'], tag: 'spot' }); });
  const s = ['base', 'arm', 'stage', 'slide', 'spot'];
  m.part('object lens', () => m.move(at(X, 0, 0), () => { turned(m, [[0.001, 1.28], [0.07, 1.28], [0.09, 1.38], [0.14, 1.44], [0.14, 1.84]], { n: 40, mat: steel, over: s, tag: 'obj' }); }));
  m.part('turning ring', () => m.move(at(X, 0, 0), () => { m.move(at(0.12, 1.98, 0, 0).multiply(at(0, 0, 0, 38)), () => turned(m, [[0.001, -0.5], [0.06, -0.5], [0.1, -0.38], [0.12, -0.05]], { n: 32, mat: steel, over: s, tag: 'obj2' })); turned(m, smooth([[0.16, 1.82], [0.33, 1.9], [0.36, 2.0], [0.26, 2.12]], 16), { n: 48, mat: black, over: [...s, 'obj', 'obj2'], tag: 'nose' }); }));
  m.part('tube', () => { m.move(at(X, 2.1, 0), () => turned(m, [[0.26, 0], [0.28, 0.05], [0.28, 0.42], [0.24, 0.5], [0.001, 0.52]], { n: 48, mat: white, over: [...s, 'nose'], tag: 'headpiece' })); m.move(at(X, 2.42, 0, LEAN), () => turned(m, [[0.17, 0], [0.17, 0.95]], { n: 44, mat: white, over: [...s, 'nose', 'headpiece'], tag: 'tube' })); });
  m.part('eyepiece', () => m.move(at(X, 2.42, 0, LEAN), () => turned(m, [[0.17, 0.92], [0.2, 0.95], [0.2, 1.24], [0.17, 1.28], [0.001, 1.28]], { n: 44, mat: black, over: [...s, 'tube', 'headpiece'] })));
  m.part('focus', () => m.move(at(0.76, 0.72, 0.17).multiply(turnX(90)), () => { turned(m, [[0.24, 0], [0.24, 0.16], [0.2, 0.18], [0.001, 0.18]], { n: 48, k: (a, y) => 1 + (y > 0 && y < 0.17 ? 0.02 * Math.sign(Math.sin(a * 20)) : 0), mat: black, over: ['arm', 'base'], tag: 'knob' }); turned(m, [[0.12, 0.18], [0.12, 0.28], [0.001, 0.29]], { n: 36, mat: steel, over: ['knob', 'arm', 'base'] }); }));
  return m;
}
/** Light shines up through the thin thing on the slide. The lens near it makes a big picture, and the top lens makes it bigger. */
function inside(m) {
  const pale = paint('#c3ccd8', 0.6), light = { color: '#ffe48a', glow: 1, gloss: 0 }, lens = (y, r, t) => turned(m, smooth([[0.001, y - t], [r * 0.7, y - t * 0.6], [r, y], [r * 0.7, y + t * 0.6], [0.001, y + t]], 16), { n: 40, mat: pale, noShadow: true, tag: 'lens' });
  m.part('path', () => { const a = rad(LEAN); m.hose({ pts: [[X, 0.42, 0], [X, 2.42, 0], [X - 1.55 * Math.sin(a), 2.42 + 1.55 * Math.cos(a), 0]], r: 0.03, mat: light, noShadow: true }); });
  m.part('low lens', () => m.move(at(X, 0, 0), () => { lens(1.36, 0.085, 0.035); lens(1.62, 0.12, 0.045); }));
  m.part('mirror', () => m.move(at(X, 2.42, 0, -LEAN / 2 - 45), () => m.box({ x: [-0.2, 0.2], y: [-0.02, 0.02], z: [-0.15, 0.15], bevel: 0.004, mat: pale })));
  m.part('top lens', () => m.move(at(X, 2.42, 0, LEAN), () => { lens(0.98, 0.14, 0.045); lens(1.18, 0.14, 0.045); }));
}

export const views = {
  topics: ['microscope', 'microscopes'],
  whole: { says: 'A microscope makes tiny things look big.' },
  parts: {
    says: 'Put a tiny thing on the glass slide. Look in at the top and turn the knob.',
    shows: [
      { name: 'Eyepiece', hue: 'purple', of: ['eyepiece'], tells: 'It is where you look in.', at: [-0.8, 3.42, 0.01] },
      { name: 'Tube', hue: 'blue', of: ['tube', 'arm'], tells: 'It holds the lenses in line.', at: [-0.3, 2.37, -0.1] },
      { name: 'Lens', hue: 'pink', of: ['object lens', 'turning ring'], tells: 'It makes the tiny thing look big.', at: [-0.29, 1.87, -0.05] },
      { name: 'Slide', hue: 'cyan', of: ['slide'], tells: 'It is a thin piece of glass.', at: [-0.35, 1.16, 0] },
      { name: 'Focus knob', hue: 'orange', of: ['focus'], tells: 'It makes the picture sharp.', at: [0.71, 0.74, 0.34] },
      { name: 'Lamp', hue: 'amber', of: ['light'], tells: 'It shines up through the slide.', at: [-0.32, 0.3, 0.02] },
    ],
  },
  inside: {
    says: 'Light shines up through the tiny thing. One lens makes it big, and the next lens makes it even bigger.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Top lens', hue: 'purple', of: ['top lens'], tells: 'It makes the picture bigger again.', at: [-0.76, 3.31, 0.03] },
      { name: 'Prism', hue: 'cyan', of: ['mirror'], tells: 'It bends the light toward your eye.', at: [-0.25, 2.29, 0.06] },
      { name: 'Low lens', hue: 'pink', of: ['low lens'], tells: 'It makes the first big picture.', at: [-0.38, 1.62, -0.03] },
      { name: 'Light', hue: 'amber', of: ['path', 'light'], tells: 'It goes up through the tiny thing.', at: [-0.39, 0.33, 0.09] },
    ],
  },
};
