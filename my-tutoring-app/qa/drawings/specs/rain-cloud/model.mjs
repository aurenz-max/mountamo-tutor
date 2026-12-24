/** A grey rain cloud with falling drops. No scale. */
import { Model, at } from '../../kit/solids.mjs';
import { oval, smooth, turned } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';

export const view = { from: [-0.9, 0.9, 10], to: [0, -0.25, 0], fov: 25, size: 900 }, ground = false;
const cloud = { color: '#8fa0b8', gloss: 0.05 }, drop = { color: '#1a86dc', gloss: 0.8, glow: 0.1 };
const PUFFS = [[-1.12, 0.22, -0.1, 0.5], [1.15, 0.2, -0.1, 0.52], [-0.55, 0.72, -0.1, 0.62], [0.42, 0.8, -0.1, 0.72], [-0.62, 0.2, 0.2, 0.6], [0.66, 0.22, 0.2, 0.62], [0.02, 0.26, 0.38, 0.66]];
const DROPS = Array.from({ length: 11 }, (_, i) => [-1.15 + (i % 6) * 0.46 + (i > 5 ? 0.23 : 0), (i * 0.37) % 1]);

export function build(t = 0) {
  const m = new Model();
  // Each drop falls from the cloud to the bottom edge, shrinks to nothing and starts again.
  m.part('rain', () => DROPS.forEach(([x, late]) => { const u = (t + late) % 1, k = Math.max(0.02, Math.min(1, u * 6, (1 - u) * 6)); m.move(at(x, 0.0 - 1.75 * u, 0.1), () => turned(m, smooth([[0.001, -0.1], [0.075, -0.07], [0.09, -0.01], [0.05, 0.1], [0.001, 0.23]], 12).map(([r, y]) => [r * k, y * k]), { n: 18, mat: drop, tag: 'drop', noShadow: true })); }));
  m.part('cloud', () => PUFFS.forEach(([x, y, z, r], i) => oval(m, [x, y, z], [r * 1.12, r * 0.95, r], cloud, { n: 34, rows: 17, tag: `puff${i}`, over: ['drop', ...Array.from({ length: i }, (_, k) => `puff${k}`)] })));
  return m;
}
export const motion = { seconds: 1.8, frames: 24, build };

/** Ice at the cold top, tiny drops in the middle, and big drops, made of many tiny ones, at the bottom. */
function inside(m) {
  const rnd = dice(17), water = { color: '#8fd3ff', gloss: 0.7 }, held = (p) => PUFFS.some(([x, y, , r]) => ((p[0] - x) / (r * 1.0)) ** 2 + ((p[1] - y) / (r * 0.84)) ** 2 < 1), spots = [];
  for (let i = 0; i < 900 && spots.length < 150; i++) { const p = [-1.7 + 3.4 * rnd(), -0.35 + 1.85 * rnd(), 0.2 + 0.3 * rnd()]; if (held(p) && spots.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.125)) spots.push(p); }
  for (const p of spots) {
    if (p[1] > 0.88) m.part('ice', () => { for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI + p[0], d = [0.055 * Math.cos(a), 0.055 * Math.sin(a), 0]; m.hose({ pts: [p.map((v, j) => v - d[j]), p.map((v, j) => v + d[j])], r: 0.009, mat: water, noShadow: true }); } });
    else if (p[1] > 0.2) m.part('tiny', () => m.ball({ at: p, r: 0.028, mat: water, noShadow: true }));
    else m.part('big', () => m.ball({ at: p, r: 0.062, mat: water, noShadow: true }));
  }
}

export const views = {
  topics: ['rain falls', 'rain forms', 'rain comes', 'rain is made', 'makes rain', 'raincloud', 'rain cloud', 'clouds', 'a cloud'],
  whole: { says: 'Rain falls from clouds.' },
  parts: {
    says: 'The cloud holds the water. The drops fall when they get too heavy.',
    shows: [
      { name: 'Cloud', hue: 'purple', of: ['cloud'], tells: 'It is made of tiny drops of water.', at: [0.25, 0.54, 0.06] },
      { name: 'Raindrops', hue: 'cyan', of: ['rain'], tells: 'They fall when they are heavy.', at: [-0.46, -1.05, 0.08] },
    ],
  },
  inside: {
    says: 'A cloud is full of tiny drops. They bump and join into bigger drops. When the drops are too heavy, they fall as rain.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Ice', hue: 'purple', of: ['ice'], tells: 'It forms at the top, where it is coldest.', at: [-0.78, 0.92, 0.28] },
      { name: 'Tiny drops', hue: 'cyan', of: ['tiny'], tells: 'They are so light that they float.', at: [0.42, 0.23, 0.41] },
      { name: 'Big drops', hue: 'amber', of: ['big'], tells: 'They are many tiny drops joined together.', at: [0.51, -0.08, 0.39] },
      { name: 'Rain', hue: 'blue', of: ['rain'], tells: 'It is drops too heavy to float.', at: [-0.23, -1.3, 0.13] },
    ],
  },
};
