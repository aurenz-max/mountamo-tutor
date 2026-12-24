/** A butterfly net: a string bag on a hoop with a wooden handle. Decimetres. */
import { Model, at, circle, round, turnX, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube } from '../../kit/shapes.mjs';

export const view = { from: [-1.8, 2.4, 9], to: [0.2, 0.1, 0], fov: 27, size: 1000 }, ground = false;
const cord = paint('#dfe6ee', 0.15), wood = { color: '#9a6630', gloss: 0.35 }, steel = { color: '#1f6fc0', gloss: 0.6 };

export function build() {
  const m = new Model(), R = 1.0, D = 2.3, N = 26, rows = 10;
  // The bag hangs from the hoop and narrows to a round end.
  m.move(at(0.55, 0.75, 0, 24).multiply(turnX(24)), () => {
    const on = (a, v) => { const r = R * Math.sqrt(Math.max(0, 1 - v ** 1.9)) * (1 - 0.1 * v), sag = 0.12 * v; return [r * Math.cos(a) + sag * 4, -D * v, r * Math.sin(a)]; };
    const cords = (front) => { const tag = front ? 'front' : 'back', o = { over: front ? ['back', 'hoop'] : undefined, tag, noShadow: true }, from = front ? 0 : Math.PI;
      for (let i = 0; i <= N / 2; i++) { const a = from + (i / (N / 2)) * Math.PI; m.hose({ pts: Array.from({ length: 17 }, (_, q) => on(a + 0.05 * Math.sin(q * 1.57), (q / 16) * 0.995)), r: 0.013, mat: cord, ...o }); }
      for (let k = 1; k <= rows; k++) { const v = (k / rows) * 0.97; m.hose({ pts: Array.from({ length: 25 }, (_, q) => on(from + (q / 24) * Math.PI, v)), r: 0.012, mat: cord, ...o }); } };
    m.part('bag', () => cords(false));
    m.part('hoop', () => tube(m, circle(R, 60).map(([x, z]) => [x, 0, z]), 0.05, steel, { loop: true, up: [0, 1, 0], over: 'back', tag: 'hoop' }));
    m.part('bag', () => cords(true));
    m.part('handle', () => { tube(m, [[-R + 0.02, 0, 0], [-1.3, 0, 0], [-1.5, 0, 0]], 0.06, steel, { up: [0, 1, 0], over: 'hoop', tag: 'neck' }); tube(m, Array.from({ length: 12 }, (_, i) => [-1.4 - i * 0.16, 0, 0]), (t) => 0.095 + 0.02 * t, wood, { up: [0, 1, 0], over: ['neck', 'hoop', 'back', 'front'] }); });
  });
  // A butterfly flies just out of reach.
  m.move(at(-1.05, 1.75, 0.6, 18), () => m.part('butterfly', () => {
    const wing = { color: '#e58a06', gloss: 0.25 }, dark = paint('#2a1a10', 0.3);
    for (const s of [-1, 1]) for (const [a, l, w] of [[48, 0.62, 0.27], [-38, 0.46, 0.22]]) m.move(turnY(s * 24), () => { const q = (a * Math.PI) / 180, leaf = Array.from({ length: 28 }, (_, i) => { const u = (i / 28) * 2 * Math.PI, r = l * 0.5 * (1 - Math.cos(u)), o = w * Math.sin(u) * (0.6 + 0.4 * r / l); return [s * (r * Math.cos(q) - o * Math.sin(q)), r * Math.sin(q) + o * Math.cos(q)]; }); m.ext({ pts: s > 0 ? leaf : leaf.reverse(), from: -0.012, to: 0.012, mat: wing, tag: 'wing' }); m.paint({ p: leaf.map(p => [...p, 0.012]), n: [0, 0, 1], mat: dark, width: 0.045 }); m.paint({ p: circle(0.055, 14, s * l * 0.68 * Math.cos(q), l * 0.68 * Math.sin(q)).map(p => [...p, 0.012]), n: [0, 0, 1], mat: paint('#f6e3b0') }); });
    tube(m, [[0, -0.24, 0.03], [0, 0, 0.03], [0, 0.22, 0.03]], 0.04, dark, { over: 'wing', tag: 'bug' });
    for (const s of [-1, 1]) m.hose({ pts: smooth([[0, 0.22, 0.04], [s * 0.08, 0.36, 0.05], [s * 0.17, 0.42, 0.05]], 8), r: 0.01, mat: dark, over: ['wing', 'bug'] });
  }));
  return m;
}

export const views = {
  topics: ['butterfly net', 'butterfly nets', 'bug net'],
  whole: { says: 'A net catches a butterfly gently.' },
  parts: {
    says: 'Swing the handle. Air goes through the holes, but the butterfly does not.',
    shows: [
      { name: 'Butterfly', hue: 'orange', of: ['butterfly'], tells: 'It flies free again after you look.', at: [-1.06, 1.76, 0.61] },
      { name: 'Hoop', hue: 'pink', of: ['hoop'], tells: 'It holds the bag open.', at: [0.71, 0.12, 0.2] },
      { name: 'Bag', hue: 'cyan', of: ['bag'], tells: 'It is soft and full of holes.', at: [1.41, -0.78, -0.27] },
      { name: 'Handle', hue: 'amber', of: ['handle'], tells: 'It is long, so you can reach.', at: [-2.32, -0.57, -0.13] },
    ],
  },
};
