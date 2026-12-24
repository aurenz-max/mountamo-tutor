/** A shopping cart. Metres times two. */
import { Model, add, at, sub, turnX } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, turned } from '../../kit/shapes.mjs';

export const view = { from: [-3.0, 3.6, 8.2], to: [0.05, 1.02, 0], fov: 24, size: 850 };
const wire = paint('#a3adb9', 0.6), frame = paint('#7f8a98', 0.6), red = paint('#c8161f', 0.5), tyre = paint('#23272e', 0.3);

export function build() {
  const m = new Model(), B = (u, v, s) => { const l = -0.86 + 0.12 * (1 - v), r = 0.72 + 0.16 * v; return [l + (r - l) * u, 0.92 + 0.82 * v + 0.14 * v * u, s * (0.4 + 0.08 * v)]; };
  const rod = (a, b, r, mat, tag, over = []) => m.rod(a, b, r, mat, { tag, over, n: 8 });
  // The child sees the inside of the far side through the near one.
  const side = (s, tag, over) => { for (let i = 0; i <= 11; i++) rod(B(i / 11, 0, s), B(i / 11, 1, s), i % 11 ? 0.011 : 0.02, wire, tag, over); for (const v of [0, 0.33, 0.66, 1]) rod(B(0, v, s), B(1, v, s), v % 1 ? 0.012 : 0.026, wire, tag, over); };
  m.part('basket', () => {
    side(-1, 'far', ['under']);
    for (const u of [1, 0]) { const tag = u ? 'back' : 'front', over = u ? ['far', 'under'] : ['far', 'back', 'floor', 'under', 'near']; const e = (k, v) => add(B(u, v, -1), sub(B(u, v, 1), B(u, v, -1)), k); for (let i = 1; i < 6; i++) rod(e(i / 6, 0), e(i / 6, 1), 0.011, wire, tag, over); for (const v of [0, 0.33, 0.66, 1]) rod(e(0, v), e(1, v), v % 1 ? 0.012 : 0.026, wire, tag, over); if (u) { m.part('floor', () => { for (let i = 1; i < 6; i++) rod(add(B(0, 0, -1), [0, 0, 0.8], i / 6), add(B(1, 0, -1), [0, 0, 0.8], i / 6), 0.011, wire, 'floor', ['far', 'back', 'under']); for (let i = 1; i < 9; i++) rod(B(i / 9, 0, -1), B(i / 9, 0, 1), 0.011, wire, 'floor', ['far', 'back', 'under']); }); side(1, 'near', ['far', 'back', 'floor', 'under']); } }
  });
  m.part('frame', () => { for (const s of [-1, 1]) { const o = { tag: 'under', over: s > 0 ? ['wheel'] : [] }; m.hose({ pts: smooth([[1.08, 1.98, s * 0.46], [0.98, 1.6, s * 0.44], [0.78, 0.9, s * 0.42], [0.72, 0.5, s * 0.42], [0.55, 0.34, s * 0.42], [0, 0.32, s * 0.4], [-0.78, 0.32, s * 0.36]], 26), r: 0.032, mat: frame, ...o }); m.hose({ pts: [[-0.62, 0.32, s * 0.37], [-0.45, 0.6, s * 0.38], [-0.3, 0.92, s * 0.4]], r: 0.028, mat: frame, ...o }); } });
  m.part('handle', () => m.rod([1.08, 1.98, -0.54], [1.08, 1.98, 0.54], 0.055, red, { over: ['under', 'near', 'back', 'far'], n: 24 }));
  m.part('wheels', () => { for (const s of [-1, 1]) for (const x of [-0.72, 0.62]) { const z = s * 0.39; m.box({ x: [x - 0.04, x + 0.04], y: [0.13, 0.33], z: [z - 0.06, z + 0.06], bevel: 0.01, mat: frame, tag: 'fork' }); m.move(at(x, 0.13, z).multiply(turnX(90)), () => { turned(m, [[0.05, -0.035], [0.12, -0.035], [0.13, -0.02], [0.13, 0.02], [0.12, 0.035], [0.05, 0.035]], { n: 32, mat: tyre, over: 'fork', tag: 'wheel' }); turned(m, [[0.06, 0.034], [0.05, 0.045], [0.001, 0.045]], { n: 24, mat: wire, over: ['wheel', 'fork'] }); }); } });
  return m;
}

export const views = {
  topics: ['shopping cart', 'shopping carts', 'grocery cart', 'grocery carts'],
  whole: { says: 'A shopping cart carries your food round the store.' },
  parts: {
    says: 'Push the handle and the wheels roll.',
    shows: [
      { name: 'Handle', hue: 'pink', of: ['handle'], tells: 'It is for pushing.', at: [1.29, 1.9, 0.11] },
      { name: 'Basket', hue: 'cyan', of: ['basket', 'floor'], tells: 'It holds the food.', at: [-0.73, 1.5, -0.34] },
      { name: 'Frame', hue: 'purple', of: ['frame'], tells: 'It is strong and holds the basket.', at: [0.8, 0.98, 0.42] },
      { name: 'Wheels', hue: 'amber', of: ['wheels'], tells: 'They roll and turn.', at: [-0.58, -0.09, -0.1] },
    ],
  },
};
