/** A blue winter coat. Decimetres times two. */
import { Model, add, at, circle, cross, turnX, unit } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, smooth, tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-0.8, 1.2, 10], to: [0, -0.02, 0], fov: 22, size: 760 }, ground = false;
const wool = { color: '#1a4f9c', gloss: 0.07 }, fur = paint('#b98a58', 0.03), dark = paint('#0b2550', 0.03), brass = { color: '#d8a834', metal: 1, gloss: 0.8 };

export function build() {
  const m = new Model(), wide = (y) => 0.72 + 0.2 * Math.max(0, (0.6 - y) / 2.2), puff = (x, y) => { const w = wide(y); return 0.28 * Math.sqrt(Math.max(0, 1 - (x / (w * 1.03)) ** 4)) + 0.02 * Math.sin(x * 9 + y * 3) * Math.max(0, 0.6 - y) * 0.6; };
  m.part('hood', () => m.ext({ pts: circle(0.42, 32, 0, 1.4).map(([x, y]) => [x, y < 1.4 ? 1.4 + (y - 1.4) * 0.9 : 1.4 + (y - 1.4) * 0.6]), from: -0.16, to: -0.1, mat: dark, tag: 'inside' }));
  m.part('sleeves', () => { for (const s of [-1, 1]) { tube(m, smooth([[s * 0.6, 1.08, 0], [s * 0.95, 0.5, 0.04], [s * 1.105, -0.03, 0.09]], 16), (u) => 0.27 - 0.05 * u, wool, { n: 28, flat: 0.8, ends: true, over: 'inside', tag: 'sleeve' }); const d = unit([s * 0.21, -0.7, 0.06]), u = unit(cross(d, [0, 0, 1])), v = cross(d, u); tube(m, circle(1, 36).map(([x, z]) => add(add([s * 1.135, -0.18, 0.09], u, 0.2 * x), v, 0.17 * z)), 0.09, fur, { n: 14, loop: true, up: d, over: 'sleeve', tag: 'cuff' }); } });
  const front = (s, over, tag) => mesh(m, Array.from({ length: 36 }, (_, i) => { const y = 1.3 - (i / 35) * 2.75; return Array.from({ length: 17 }, (_, j) => { const u = j / 16, x = s * (-0.07 * s * 0 - 0.06 + (wide(y) + 0.06) * u), cap = 1.3 - 0.24 * Math.max(0, Math.abs(x) - 0.3) * 1.4, yy = Math.min(y, cap); return [x, yy, puff(x, yy) + (s > 0 ? 0.035 * Math.exp(-u * 9) : 0)]; }); }), { mat: wool, ring: false, over, tag });
  m.part('body', () => { front(-1, ['sleeve', 'cuff', 'inside'], 'left'); front(1, ['sleeve', 'cuff', 'inside', 'left'], 'right'); });
  const o = ['left', 'right', 'sleeve', 'cuff'];
  m.part('seam', () => tube(m, Array.from({ length: 24 }, (_, i) => { const y = 1.1 - (i / 23) * 2.52; return [-0.06, y, puff(0, y) + 0.036]; }), 0.014, dark, { n: 6, over: o, noShadow: true }));
  m.part('buttons', () => { for (let i = 0; i < 4; i++) { const y = 0.72 - i * 0.5; m.move(at(0.1, y, puff(0.1, y) + 0.02).multiply(turnX(90)), () => turned(m, [[0.085, 0], [0.09, 0.03], [0.065, 0.05], [0.05, 0.04], [0.001, 0.04]], { n: 26, mat: brass, over: o })); } });
  m.part('pockets', () => { for (const s of [-1, 1]) { const g = (u, v) => { const x = s * (0.26 + 0.42 * u), y = -0.34 - 0.2 * v - 0.05 * u; return [x, y, puff(x, y) + 0.03]; }; mesh(m, Array.from({ length: 9 }, (_, i) => Array.from({ length: 5 }, (_, j) => g(i / 8, j / 4))), { mat: { color: '#2560b4', gloss: 0.07 }, ring: false, over: o, tag: 'flap' }); tube(m, Array.from({ length: 9 }, (_, i) => g(i / 8, 1)), 0.012, dark, { n: 6, over: [...o, 'flap'], noShadow: true }); } });
  m.part('collar', () => { const fluff = (k) => 1 + 0.12 * Math.sin(k * 97) * Math.sin(k * 61); tube(m, smooth([[-0.05, 0.84, 0.36], [-0.32, 1.12, 0.32], [-0.46, 1.42, 0.08], [-0.3, 1.66, -0.1], [0, 1.72, -0.14], [0.3, 1.66, -0.1], [0.46, 1.42, 0.08], [0.32, 1.12, 0.32], [0.1, 0.84, 0.37]], 70), (u) => 0.15 * fluff(u), fur, { n: 20, over: [...o, 'inside'], tag: 'collar' }); });
  m.part('hem', () => tube(m, Array.from({ length: 50 }, (_, i) => { const x = ((i / 49) * 2 - 1) * wide(-1.45); return [x, -1.46, puff(x, -1.45) - 0.03]; }), (u) => 0.11 * (1 + 0.1 * Math.sin(u * 83) * Math.sin(u * 51)), fur, { n: 16, over: o }));
  return m;
}

export const views = {
  topics: ['winter coat', 'winter coats', 'a coat', 'coats'],
  whole: { says: 'A coat keeps you warm outside.' },
  parts: {
    says: 'Buttons close the coat. The fluffy collar keeps the wind off your neck.',
    shows: [
      { name: 'Collar', hue: 'orange', of: ['collar'], tells: 'It keeps your neck warm.', at: [0.31, 1.07, 0.19] },
      { name: 'Sleeves', hue: 'cyan', of: [(s) => s.part === 'sleeves' && s.tag !== 'cuff'], tells: 'They keep your arms warm.', at: [-1.01, 0.32, -0.01] },
      { name: 'Cuffs', hue: 'purple', of: [(s) => s.tag === 'cuff'], tells: 'They stop cold air getting in.', at: [1.1, -0.17, 0.18] },
      { name: 'Buttons', hue: 'pink', of: ['buttons'], tells: 'They hold the coat closed.', at: [0.09, -0.76, 0.42] },
      { name: 'Pockets', hue: 'amber', of: ['pockets'], tells: 'They hold your hands and small things.', at: [-0.57, -0.49, 0.24] },
      { name: 'Front', hue: 'blue', of: ['body'], tells: 'It opens down the middle.', at: [-0.44, -0.95, 0.32] },
    ],
  },
};
