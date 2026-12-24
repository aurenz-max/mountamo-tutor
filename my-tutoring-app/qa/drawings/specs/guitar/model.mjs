/** A wooden guitar. Decimetres divided by two. */
import { Model, at, circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mesh, mix, oval, smooth, tube } from '../../kit/shapes.mjs';

export const view = { from: [-2.0, 1.2, 10], to: [0, 0.05, 0], fov: 23, size: 800 }, ground = false;
const top = { color: '#c07a2a', gloss: 0.6, skin: ([x, y]) => mix(linear('#d79a4a'), linear('#a8581a'), Math.hypot(x * 0.9, y + 0.95) * 0.75 - 0.25 + 0.05 * Math.sin(x * 70)) }, side = paint('#5a2a0e', 0.5), neck = paint('#6b3a18', 0.4), board = paint('#2a1a12', 0.3), steel = paint('#c8ccd2', 0.7), cream = paint('#dccfae', 0.4);

export function build() {
  const m = new Model(), one = smooth([[0, -1.92], [0.42, -1.88], [0.8, -1.62], [0.88, -1.22], [0.74, -0.86], [0.52, -0.6], [0.54, -0.32], [0.64, -0.02], [0.52, 0.26], [0.24, 0.34], [0, 0.33]], 44), body = [...one, ...one.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
  m.move(at(0.1, -0.15, 0, -14), () => {
    m.part('body', () => { m.ext({ pts: body, from: -0.34, to: 0.02, bevel: 0.03, mat: side, tag: 'body' }); const c = [0, -0.9]; mesh(m, Array.from({ length: 15 }, (_, i) => body.map(([x, y]) => { const k = Math.max(0.002, i / 14) * 0.975; return [c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k, 0.03 + 0.03 * (1 - k * k)]; })), { mat: top, both: true, over: 'body', tag: 'top' }); tube(m, body.map(([x, y]) => [x * 0.985, y * 0.99 - 0.01, 0.03]), 0.022, cream, { n: 8, loop: true, over: ['body', 'top'], tag: 'edge' }); });
    const o = ['body', 'top', 'edge'], disc = (r, z, mat, tag, over) => m.keep({ faces: [{ kind: 'cap', holes: [], n: m.dir([0, 0, 1]), p: circle(r, 48, 0, -0.42).map(([x, y]) => m.point([x, y, z])) }], mat, over, tag });
    m.part('hole', () => { disc(0.3, 0.064, cream, 'ring', o); disc(0.27, 0.066, paint('#7a3c12', 0.3), 'ring2', [...o, 'ring']); disc(0.235, 0.068, paint('#120a06', 0), 'hole', [...o, 'ring', 'ring2']); });
    m.part('neck', () => { m.box({ x: [-0.13, 0.13], y: [-0.16, 2.3], z: [-0.12, 0.06], bevel: 0.02, mat: neck, over: [...o, 'ring', 'ring2', 'hole'], tag: 'neck' }); m.box({ x: [-0.13, 0.13], y: [-0.2, 2.28], z: [0.06, 0.1], bevel: 0.008, mat: board, over: [...o, 'neck', 'ring', 'ring2', 'hole'], tag: 'board' }); let y = 2.22; for (let i = 0; i < 15; i++) { m.paint({ p: [[-0.125, y, 0.1], [0.125, y, 0.1]], n: [0, 0, 1], mat: steel, width: 0.016 }); const next = y - 0.215 * 0.95 ** i; if ([2, 4, 6, 8, 11].includes(i)) m.paint({ p: circle(0.028, 14, 0, (y + next) / 2).map(q => [...q, 0.1]), n: [0, 0, 1], mat: cream }); y = next; } });
    m.part('head', () => { m.ext({ pts: [[-0.13, 2.26], [0.13, 2.26], [0.22, 2.4], [0.2, 2.92], [0.08, 2.98], [0, 2.94], [-0.08, 2.98], [-0.2, 2.92], [-0.22, 2.4]], from: -0.1, to: 0.04, bevel: 0.015, mat: neck, over: ['neck', 'board'], tag: 'head' }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const q = 2.48 + i * 0.17; m.rod([s * 0.2, q, -0.03], [s * 0.3, q, -0.03], 0.018, steel, { over: 'head', n: 10 }); oval(m, [s * 0.34, q, -0.03], [0.05, 0.045, 0.035], cream, { n: 16, rows: 10, over: 'head' }); m.ball({ at: [s * 0.11, q, 0.05], r: 0.025, mat: steel, over: 'head', tag: 'peg' }); } });
    m.part('bridge', () => m.box({ x: [-0.32, 0.32], y: [-1.36, -1.24], z: [0.04, 0.11], r: 0.03, bevel: 0.012, mat: board, over: o, tag: 'bridge' }));
    m.part('strings', () => { for (let i = 0; i < 6; i++) { const k = (i - 2.5) / 2.5, s = k < 0 ? -1 : 1, q = 2.48 + (i < 3 ? i : 5 - i) * 0.17; m.hose({ pts: [[k * 0.15, -1.29, 0.12], [k * 0.095, 2.27, 0.125], [s * 0.11, q, 0.06]], r: 0.009 - i * 0.0008, mat: steel, over: [...o, 'ring', 'ring2', 'hole', 'neck', 'board', 'head', 'bridge', 'peg'], noShadow: true }); } });
  });
  return m;
}

/** Under the top: the crossed braces and the plate below the bridge. */
function inside(m) {
  const pine = paint('#d9b27a', 0.2), brace = (a, b, w = 0.035) => m.rod([a[0], a[1], -0.04], [b[0], b[1], -0.04], w, pine, { n: 10 });
  m.move(at(0.1, -0.15, 0, -14), () => {
    m.part('braces', () => { brace([-0.66, -1.62], [0.42, -0.5]); brace([0.66, -1.62], [-0.42, -0.5]); brace([-0.5, -0.02], [0.5, -0.02]); brace([-0.3, -1.72], [0.05, -1.45], 0.028); brace([-0.05, -1.78], [0.3, -1.52], 0.028); for (const s of [-1, 1]) brace([s * 0.78, -1.2], [s * 0.4, -1.05], 0.028); });
    m.part('plate', () => m.box({ x: [-0.34, 0.34], y: [-1.4, -1.2], z: [-0.02, 0.01], r: 0.03, mat: pine, over: 'none' }));
  });
}

export const views = {
  topics: ['guitar', 'guitars'],
  whole: { says: 'A guitar makes music when you pluck its strings.' },
  parts: {
    says: 'Pluck the strings. Press them on the neck to change the note.',
    shows: [
      { name: 'Head', hue: 'pink', of: ['head'], tells: 'It has pegs that tighten the strings.', at: [0.82, 2.62, -0.01] },
      { name: 'Strings', hue: 'cyan', of: ['strings'], tells: 'They shake and make the notes.', at: [0.63, 2.3, 0] },
      { name: 'Neck', hue: 'blue', of: ['neck'], tells: 'It is where your fingers press.', at: [0.46, 1.75, -0.05] },
      { name: 'Sound hole', hue: 'purple', of: ['hole'], tells: 'It lets the sound out.', at: [-0.21, -0.52, 0.02] },
      { name: 'Bridge', hue: 'orange', of: ['bridge'], tells: 'It holds the strings to the body.', at: [0.03, -1.46, 0.13] },
      { name: 'Body', hue: 'amber', of: ['body'], tells: 'It is hollow and makes the sound loud.', at: [-0.59, -1, -0.11] },
    ],
  },
  inside: {
    says: 'The strings shake the bridge. The bridge shakes the thin wooden top and the air in the hollow body.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Strings', hue: 'cyan', of: ['strings'], tells: 'They shake when you pluck them.', at: [0.64, 2.3, 0] },
      { name: 'Bridge', hue: 'orange', of: ['bridge', 'plate'], tells: 'It passes the shaking to the wood.', at: [0.02, -1.47, 0.09] },
      { name: 'Braces', hue: 'amber', of: ['braces'], tells: 'They make the thin wood strong.', at: [-0.32, -0.72, -0.13] },
    ],
  },
};
