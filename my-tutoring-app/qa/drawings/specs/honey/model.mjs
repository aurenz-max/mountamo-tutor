/** A jar of honey and a wooden dipper. Centimetres times four. */
import { Model, at, circle, rad, rect, round, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { decal, smooth, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.0, 3.2, 8], to: [0.3, 0.95, 0], fov: 25, size: 900 };
const gold = { color: '#d08a08', gloss: 0.95, glow: 0.12 }, lid = paint('#b8101f', 0.45), wood = paint('#a8713a', 0.2);

export function build() {
  const m = new Model(), R = 0.86;
  m.move(at(-0.35, 0, -0.1), () => {
    m.part('jar', () => turned(m, smooth([[0.001, 0], [0.7, 0], [0.83, 0.07], [R, 0.25], [R, 1.15], [0.82, 1.4], [0.68, 1.54], [0.66, 1.62]], 44), { n: 72, mat: gold, tag: 'jar' }));
    m.part('lid', () => { turned(m, [[0.7, 1.58], [0.74, 1.6], [0.74, 1.86], [0.7, 1.9], [0.001, 1.91]], { n: 72, k: (a, y) => 1 + (y > 1.59 && y < 1.88 ? 0.012 * Math.sign(Math.sin(a * 36)) : 0), mat: lid, over: 'jar', tag: 'lid' }); });
    const on = (a, y) => [R * 1.006 * Math.sin(a), y, R * 1.006 * Math.cos(a)], o = { over: ['jar'], noShadow: true }, put = (c, mat, tag, more = []) => decal(m, c, [c.reduce((q, p) => q + p[0], 0) / c.length, c.reduce((q, p) => q + p[1], 0) / c.length], on, mat, { ...o, over: ['jar', ...more], tag });
    m.part('label', () => { const C = -0.02, Y = 0.7, el = (x, y, a, b, turn = 0, n = 28) => circle(1, n).map(([u, v]) => { const p = u * a, q = v * b, c = Math.cos(rad(turn)), s = Math.sin(rad(turn)); return [C + x + p * c - q * s, Y + y + p * s + q * c]; });
      put(round(rect(C - 0.62, Y - 0.4, C + 0.62, Y + 0.4), 0.12), paint('#e6ddc6', 0.15), 'label');
      put(el(-0.08, 0.2, 0.13, 0.19, 22), paint('#9cc4e0', 0.3), 'wing', ['label']); put(el(0.12, 0.2, 0.12, 0.18, -22), paint('#9cc4e0', 0.3), 'wing', ['label']);
      put(el(0, -0.04, 0.31, 0.19), paint('#e0a106', 0.3), 'bee', ['label', 'wing']);
      for (const [x, h] of [[-0.12, 0.165], [0.03, 0.18], [0.17, 0.145]]) put([[C + x - 0.035, Y - 0.04 - h], [C + x + 0.035, Y - 0.04 - h], [C + x + 0.035, Y - 0.04 + h], [C + x - 0.035, Y - 0.04 + h]], paint('#241a10', 0.2), 'bar', ['label', 'wing', 'bee']);
      put(el(-0.32, -0.02, 0.11, 0.12), paint('#241a10', 0.2), 'head', ['label', 'wing', 'bee', 'bar']); put(el(-0.35, 0.02, 0.028, 0.03), { color: '#ffffff', glow: 0.8, gloss: 0 }, 'eye', ['label', 'head']); });
    m.part('shine', () => put([[-0.98, 0.3], [-0.9, 0.28], [-0.88, 1.15], [-0.98, 1.15]], { color: '#ffe9b0', glow: 0.9, gloss: 0 }, 'shine'));
  });
  // The dipper lies in a pool of honey.
  m.part('pool', () => { const p = circle(1, 60).map(([x, z]) => { const a = Math.atan2(z, x); return [0.98 + 0.52 * x * (1 + 0.1 * Math.sin(3 * a)), 0.92 + 0.3 * z * (1 + 0.1 * Math.cos(2 * a))]; }); m.ext({ pts: p.map(([x, z]) => [x, -z]).reverse(), axis: 'y', from: 0, to: 0.05, bevel: 0.02, mat: gold, tag: 'pool', over: 'jar' }); });
  m.move(at(0.92, 0.27, 0.92).multiply(turnY(20)).multiply(at(0, 0, 0, -84)), () => { const o = { over: ['pool', 'jar', 'lid'] }; m.part('dipper', () => { turned(m, [[0.05, 0.3], [0.055, 1.0], [0.075, 1.7], [0.08, 1.76], [0.001, 1.8]], { n: 24, mat: wood, ...o, tag: 'stick' }); const l = []; for (let i = 0; i < 6; i++) { const y = -0.32 + i * 0.12, r = 0.24 * Math.sqrt(1 - ((i - 2.5) / 4.2) ** 2); l.push([r * 0.6, y - 0.045], [r, y - 0.03], [r, y + 0.03], [r * 0.6, y + 0.045]); } turned(m, [[0.001, -0.38], ...l, [0.05, 0.36]], { n: 40, mat: wood, over: [...o.over, 'stick'], tag: 'head' }); }); });
  return m;
}

export const views = {
  topics: ['jar of honey', 'honey jar', 'honey'],
  whole: { says: 'Bees make honey from flowers.' },
  parts: {
    says: 'Dip the stick in and turn it. The honey holds on to the grooves.',
    shows: [
      { name: 'Lid', hue: 'pink', of: ['lid'], tells: 'It keeps the honey clean.', at: [-0.29, 1.72, -0.07] },
      { name: 'Label', hue: 'purple', of: ['label'], tells: 'It has a bee on it.', at: [-0.45, 0.73, 0.74] },
      { name: 'Honey', hue: 'amber', of: ['jar', 'pool', 'shine'], tells: 'It is thick and very sweet.', at: [-0.9, 1.21, 0.09] },
      { name: 'Dipper', hue: 'cyan', of: ['dipper'], tells: 'It has grooves that hold honey.', at: [0.99, 0.15, 0.65] },
    ],
  },
};
