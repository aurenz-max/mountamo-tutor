/** A sitting teddy bear with a red bow. Decimetres. */
import { at, Model, turnX, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { oval, smooth, tube, turned } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';

export const view = { from: [-1.7, 2.6, 8.4], to: [0, 1.22, 0], fov: 23, size: 760 };
const fine = { n: 34, rows: 16 };
const coat = paint('#7d4a1e', 0.06), light = paint('#c4945b', 0.05), black = paint('#17120f', 0.85), bow = paint('#b01022', 0.3);

export function build(t, soft = fine) {
  const m = new Model();
  m.part('body', () => { oval(m, [0, 0.8, 0], [0.72, 0.8, 0.6], coat, { tag: 'body', ...soft }); oval(m, [0, 0.78, 0.2], [0.5, 0.56, 0.46], light, { over: 'body', tag: 'tummy', ...soft }); });
  m.part('legs', () => { for (const s of [-1, 1]) m.move(at(s * 0.62, 0.32, 0.55).multiply(turnY(s * 24)), () => {
    oval(m, [0, 0, 0], [0.32, 0.32, 0.62], coat, { over: ['body', 'tummy'], tag: 'leg', ...soft });
    oval(m, [0, 0.04, 0.5], [0.33, 0.36, 0.2], coat, { over: ['leg', 'tummy'], tag: 'foot', ...soft });
    oval(m, [0, 0.04, 0.64], [0.22, 0.25, 0.08], light, { over: 'foot' });
  }); });
  m.part('arms', () => { for (const s of [-1, 1]) tube(m, smooth([[s * 0.55, 1.35, 0.1], [s * 0.86, 1.05, 0.3], [s * 0.85, 0.74, 0.56]], 14), (t) => 0.2 + 0.05 * Math.sin(Math.PI * t) + 0.03 * t, coat, { over: ['body', 'tummy'], tag: 'arm' }); });
  m.part('head', () => {
    for (const s of [-1, 1]) { oval(m, [s * 0.6, 2.42, -0.06], [0.28, 0.28, 0.15], coat, { over: 'body', tag: 'ear' }); oval(m, [s * 0.6, 2.41, 0.06], [0.17, 0.17, 0.07], light, { over: 'ear', tag: 'inner' }); }
    oval(m, [0, 1.98, 0.06], [0.76, 0.66, 0.64], coat, { over: ['body', 'tummy', 'arm', 'ear', 'inner'], tag: 'head', ...soft });
    oval(m, [0, 1.8, 0.58], [0.34, 0.27, 0.25], light, { over: 'head', tag: 'muzzle', ...soft });
    oval(m, [0, 1.93, 0.79], [0.12, 0.085, 0.07], black, { over: 'muzzle' });
    for (const s of [-1, 1]) m.ball({ at: [s * 0.29, 2.12, 0.62], r: 0.072, mat: black, over: 'head' });
    m.hose({ pts: [[0, 1.85, 0.83], [0, 1.74, 0.835]], r: 0.014, mat: black, over: 'muzzle' });
    m.hose({ pts: smooth([[-0.13, 1.75, 0.79], [-0.06, 1.7, 0.82], [0, 1.74, 0.835], [0.06, 1.7, 0.82], [0.13, 1.75, 0.79]], 12), r: 0.014, mat: black, over: 'muzzle' });
  });
  m.part('bow', () => {
    for (const s of [-1, 1]) oval(m, [s * 0.24, 1.36, 0.62], [0.23, 0.15, 0.1], bow, { over: ['head', 'tummy', 'body', 'muzzle'], tag: 'loop', shape: ([x, y, z]) => [x, 1.36 + (y - 1.36) * (0.45 + 1.1 * Math.min(1, Math.abs(x) / 0.4)), z] });
    m.ball({ at: [0, 1.36, 0.68], r: 0.095, mat: bow, over: ['loop', 'head', 'tummy'] });
  });
  return m;
}

/** Fluffy filling, the round joints that let the arms and legs turn, and a squeaker in the tummy. */
function inside(m) {
  const fluff = paint('#dfe4ea', 0.05), rnd = dice(12), puffs = (c, r, n, size) => { for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996, q = Math.sqrt(1 - y * y), k = 0.55 + 0.35 * rnd(); oval(m, [c[0] + r[0] * q * k * Math.cos(a), c[1] + r[1] * y * k, c[2] + r[2] * q * k * Math.sin(a)], [size, size * 0.9, size], fluff, { n: 14, rows: 9, tag: 'fluff' }); } };
  m.part('filling', () => { puffs([0, 0.8, 0], [0.62, 0.7, 0.5], 40, 0.17); puffs([0, 1.98, 0.06], [0.66, 0.56, 0.54], 36, 0.17); for (const s of [-1, 1]) { puffs([s * 0.78, 0.36, 0.85], [0.24, 0.24, 0.42], 9, 0.13); puffs([s * 0.8, 1.02, 0.3], [0.14, 0.3, 0.2], 6, 0.11); } });
  m.part('squeaker', () => { m.move(at(0, 0.78, 0.62).multiply(turnX(90)), () => turned(m, [[0.001, -0.07], [0.2, -0.07], [0.22, -0.03], [0.22, 0.03], [0.2, 0.07], [0.001, 0.07]], { n: 40, mat: paint('#3f8fd8', 0.6), over: 'fluff', tag: 'sq' })); });
  m.part('joints', () => { for (const s of [-1, 1]) for (const [x, y, z] of [[0.6, 1.3, 0.2], [0.52, 0.42, 0.42]]) m.move(at(s * x, y, z, 90), () => m.lathe({ line: [[0.13, -0.035], [0.14, 0], [0.13, 0.035]], n: 28, mat: paint('#b57a3c', 0.5), over: ['fluff', 'sq'] })); });
}

export const views = {
  topics: ['teddy bear', 'teddy bears', 'teddy', 'stuffed animal', 'stuffed toy'],
  whole: { says: 'A teddy bear is a soft toy to hug.' },
  parts: {
    says: 'A teddy has a head, arms, legs and a round tummy.',
    build: () => build(0, { n: 28, rows: 14 }),
    shows: [
      { name: 'Ears', hue: 'pink', of: [(s) => s.tag === 'ear' || s.tag === 'inner'], tells: 'They are round, like a real bear\u2019s.', at: [-0.67, 2.52, -0.15] },
      { name: 'Head', hue: 'blue', of: ['head'], tells: 'It has two eyes and a nose.', at: [-0.05, 2.04, 0.59] },
      { name: 'Bow', hue: 'cyan', of: ['bow'], tells: 'It is tied under the chin.', at: [-0.27, 1.35, 0.59] },
      { name: 'Arms', hue: 'purple', of: ['arms'], tells: 'They are for hugging.', at: [-0.83, 1.05, 0.16] },
      { name: 'Tummy', hue: 'amber', of: ['body'], tells: 'It is soft and round.', at: [0.01, 0.74, 0.11] },
      { name: 'Legs', hue: 'orange', of: ['legs'], tells: 'They bend so teddy can sit.', at: [-0.76, 0.31, 0.75] },
    ],
  },
  inside: {
    says: 'Fluffy filling makes teddy soft. Round joints let the arms and legs turn. A squeaker squeaks when you press.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Filling', hue: 'cyan', of: ['filling'], tells: 'It is fluffy and makes teddy soft.', at: [0, 2, 0.06] },
      { name: 'Joints', hue: 'orange', of: ['joints'], tells: 'They let the arms and legs turn.', at: [0.5, 0.39, 0.49] },
      { name: 'Squeaker', hue: 'pink', of: ['squeaker'], tells: 'It squeaks when you press it.', at: [0, 0.78, 0.62] },
    ],
  },
};
