/** A blue gift box with a yellow ribbon and bow. Decimetres. */
import { Model, at, circle, rect, turnX, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, oval } from '../../kit/shapes.mjs';
import { through } from '../../kit/parts.mjs';

export const view = { from: [-3.4, 3.9, 7.6], to: [0, 0.95, 0], fov: 25, size: 1000 };
const wrap = paint('#1566c4', 0.45), ribbon = { color: '#e0a80a', gloss: 0.6 }, inside = paint('#0a2a57', 0.1);

export function build(t = 0) {
  const m = new Model(), W = 0.95, H = 1.2, up = through(t, [[0, 0], [0.15, 0], [0.4, 0.5], [0.6, 0.5], [0.85, 0], [1, 0]]), tip = up * 22;
  m.part('box', () => {
    m.box({ x: [-W, W], y: [0, H], z: [-W, W], bevel: 0.02, mat: wrap, tag: 'box' });
    m.paint({ p: [[-W + 0.06, H, W - 0.06], [W - 0.06, H, W - 0.06], [W - 0.06, H, -W + 0.06], [-W + 0.06, H, -W + 0.06]], n: [0, 1, 0], mat: inside });
    m.paint({ p: rect(-0.17, 0.02, 0.17, H).map(q => [...q, W]), n: [0, 0, 1], mat: ribbon });
    m.paint({ p: rect(-0.17, 0.02, 0.17, H).map(([z, y]) => [-W, y, z]), n: [-1, 0, 0], mat: ribbon });
    for (let i = 0; i < 40; i++) { const x = -0.84 + (i % 8) * 0.24, y = 0.16 + Math.floor(i / 8) * 0.22 + (i % 2) * 0.11; if (Math.abs(x) < 0.23 || y > 0.98) continue; m.paint({ p: circle(0.036, 14, x, y).map(q => [...q, W]), n: [0, 0, 1], mat: paint('#9fd0ff', 0.4) }); m.paint({ p: circle(0.036, 14, x, y).map(([z, h]) => [-W, h, z]), n: [-1, 0, 0], mat: paint('#9fd0ff', 0.4) }); }
  });
  const L = W + 0.07;
  m.move(at(0, H - 0.02 + up, 0, -tip * 0.5).multiply(turnX(-tip * 0.4)), () => {
    m.part('lid', () => {
      m.box({ x: [-L, L], y: [-0.2, 0.08], z: [-L, L], bevel: 0.03, mat: wrap, over: 'box', tag: 'lid' });
      m.paint({ p: rect(-0.17, -0.2, 0.17, 0.06).map(q => [...q, L]), n: [0, 0, 1], mat: ribbon }); m.paint({ p: rect(-0.17, -0.2, 0.17, 0.06).map(([z, y]) => [-L, y, z]), n: [-1, 0, 0], mat: ribbon });
      for (const s of [0, 1]) m.paint({ p: rect(-0.17, -L + 0.02, 0.17, L - 0.02).map(([a, b]) => (s ? [b, 0.08, a] : [a, 0.08, b])), n: [0, 1, 0], mat: ribbon });
    });
    // Each loop of the bow is one strip of ribbon bent back to the knot.
    m.part('bow', () => {
      const strip = (deg, l, h, o) => m.move(turnY(deg), () => mesh(m, Array.from({ length: 23 }, (_, i) => { const a = (i / 22) * 2 * Math.PI, x = l * 0.5 * (1 - Math.cos(a)), y = Math.max(0.1, 0.12 + h * (0.5 * (1 - Math.cos(a))) ** 0.7 * 0.55 + h * 0.5 * Math.sin(a) * (0.35 + 0.65 * x / l)); return [-1, -0.33, 0.33, 1].map(v => [x, y, v * (0.1 + 0.1 * x / l)]); }), { mat: ribbon, ring: false, over: 'lid', ...o }));
      strip(140, 0.6, 0.42, { tag: 'bow0' }); strip(40, 0.6, 0.42, { tag: 'bow1' });
      strip(196, 0.72, 0.5, { tag: 'bow2', over: ['lid', 'bow0', 'bow1'] }); strip(-16, 0.72, 0.5, { tag: 'bow3', over: ['lid', 'bow0', 'bow1'] });
      oval(m, [0, 0.2, 0.06], [0.14, 0.13, 0.15], ribbon, { n: 24, rows: 12, over: ['lid', 'bow0', 'bow1', 'bow2', 'bow3'] });
    });
  });
  return m;
}
export const motion = { seconds: 3.6, frames: 24, build, slip: 3 };

/** A ball and two building blocks. */
function toys(m) {
  m.part('ball', () => m.ball({ at: [-0.38, 0.46, 0.2], r: 0.44, mat: wrap }));
  m.part('blocks', () => { m.box({ x: [0.12, 0.72], y: [0.02, 0.5], z: [-0.1, 0.5], bevel: 0.03, mat: wrap, tag: 'low' }); m.move(at(0.4, 0, 0.18).multiply(turnY(24)), () => m.box({ x: [-0.24, 0.24], y: [0.5, 0.94], z: [-0.24, 0.24], bevel: 0.03, mat: wrap, over: 'low' })); });
}

export const views = {
  topics: ['gift box', 'birthday present', 'a gift', 'wrapped present'],
  whole: { says: 'A gift is a surprise in a box.' },
  parts: {
    says: 'Untie the bow. Lift the lid. Look in the box!',
    shows: [
      { name: 'Bow', hue: 'pink', of: ['bow'], tells: 'It ties the ribbon on top.', at: [0.18, 1.53, 0.02] },
      { name: 'Lid', hue: 'cyan', of: ['lid'], tells: 'It lifts off.', at: [-0.5, 0.89, -0.13] },
      { name: 'Box', hue: 'purple', of: ['box'], tells: 'It hides the surprise.', at: [-0.42, 0.02, 0.04] },
    ],
  },
  inside: {
    says: 'Surprise! There is a ball and some blocks.',
    build: () => { const m = build(); toys(m); return m; },
    shows: [
      { name: 'Ball', hue: 'orange', of: ['ball'], tells: 'It rolls and bounces.', at: [-0.38, 0.46, 0.2] },
      { name: 'Blocks', hue: 'cyan', of: ['blocks'], tells: 'They are for building.', at: [0.45, 0.29, 0.28] },
    ],
  },
};
