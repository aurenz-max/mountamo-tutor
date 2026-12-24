/** A wooden stepladder. Decimetres times four. */
import { Model, cross, sub, unit } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';

export const view = { from: [-4.2, 3.6, 9.5], to: [0, 1.4, 0], fov: 22, size: 900 };
const wood = paint('#b5793a', 0.3), pale = paint('#c68c4c', 0.3), steel = paint('#8d97a6', 0.5);

export function build() {
  const m = new Model(), H = 2.7, F = 0.85, B = -0.85, wide = (y) => 0.72 - 0.26 * (y / H), z = (y, e) => e * (1 - y / H);
  const rail = (s, e, over) => { const y0 = 0, y1 = H, t = 0.065, d = 0.09, c = (y, dx, dz) => [s * wide(y) + dx, y, z(y, e) + dz], v = [y0, y1].flatMap(y => [[-t, -d], [t, -d], [t, d], [-t, d]].map(([a, b]) => c(y, a, b))), f = [[3, 2, 6, 7], [1, 0, 4, 5], [2, 1, 5, 6], [0, 3, 7, 4]]; m.keep({ faces: f.map(i => { const p = i.map(k => v[k]); return { kind: 'cap', holes: [], p, n: unit(cross(sub(p[1], p[0]), sub(p[3], p[0]))) }; }), mat: wood, tag: e > 0 ? 'front' : 'back', over }); };
  m.part('back', () => { rail(-1, B); rail(1, B); for (const y of [0.7, 1.7]) m.box({ x: [-wide(y) + 0.05, wide(y) - 0.05], y: [y - 0.06, y + 0.06], z: [z(y, B) - 0.03, z(y, B) + 0.03], bevel: 0.012, mat: wood, tag: 'back' }); });
  m.part('stays', () => { for (const s of [-1, 1]) m.rod([s * (wide(1.15) - 0.02), 1.15, z(1.15, B)], [s * (wide(1.15) - 0.02), 1.15, z(1.15, F)], 0.022, steel, { over: 'back', tag: 'stay' }); });
  m.part('steps', () => { for (let i = 0; i < 5; i++) { const y = 0.42 + i * 0.46; m.box({ x: [-wide(y) + 0.06, wide(y) - 0.06], y: [y, y + 0.075], z: [z(y, F) - 0.2, z(y, F) + 0.13], bevel: 0.015, mat: pale, over: ['back', 'stay'], tag: 'step' }); } });
  m.part('front', () => { rail(-1, F, ['back', 'stay', 'step']); rail(1, F, ['back', 'stay', 'step']); });
  m.part('top', () => m.box({ x: [-0.6, 0.6], y: [H - 0.04, H + 0.08], z: [-0.26, 0.26], r: 0.03, bevel: 0.025, mat: pale, over: ['front', 'back', 'stay'] }));
  return m;
}

export const views = {
  topics: ['a ladder', 'ladders', 'stepladder'],
  whole: { says: 'A ladder helps you reach high places.' },
  parts: {
    says: 'Climb the steps one at a time. The back legs stop it falling.',
    shows: [
      { name: 'Top', hue: 'pink', of: ['top'], tells: 'It is a place to put tools.', at: [-0.32, 2.7, -0.14] },
      { name: 'Steps', hue: 'amber', of: ['steps'], tells: 'They are where your feet go.', at: [-0.34, 0.38, 0.47] },
      { name: 'Front rails', hue: 'blue', of: ['front'], tells: 'They hold the ends of the steps.', at: [-0.58, -0.02, 0.49] },
      { name: 'Back legs', hue: 'purple', of: ['back'], tells: 'They stop the ladder falling.', at: [-0.63, 0.73, -0.6] },
      { name: 'Stays', hue: 'cyan', of: ['stays'], tells: 'They stop the legs sliding apart.', at: [-0.49, 1.08, -0.2] },
    ],
  },
};
