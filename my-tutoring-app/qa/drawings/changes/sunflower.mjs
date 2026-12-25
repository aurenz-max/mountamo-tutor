/** A sunflower seed grows into a flower. The soil is cut open, so the child sees the roots too. Decimetres, with the seed drawn four times too large. */
import { Model, at, turnX } from '../kit/solids.mjs';
import { paint } from '../kit/materials.mjs';
import { linear, mesh, mix, oval, smooth, tube, turned } from '../kit/shapes.mjs';
import { dice } from '../kit/parts.mjs';

export const view = { from: [-1.5, 3.1, 12.5], to: [0, 0.72, 0], fov: 24, size: 900 };
const clamp = (v) => Math.max(0, Math.min(1, v)), grown = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
const green = { color: '#3a7a20', gloss: 0.2 }, young = { color: '#6aa936', gloss: 0.3 }, root = { color: '#e9dcc0', gloss: 0.15 }, petal = [{ color: '#e0a004', gloss: 0.25 }, { color: '#c98503', gloss: 0.2 }], seeds = [paint('#2e190b', 0.2), paint('#4a2a10', 0.2), paint('#6a4015', 0.15)];
const soil = linear('#4a2e18'), dry = linear('#6b472a'), dark = linear('#1c1512'), pale = linear('#efe8d6');
const SEED = [0, -0.42, 0.06], TOP = 2.55;

export function build(t = 0) {
  const m = new Model(), rnd = dice(7), up = grown(t, 0.2, 0.74), H = SEED[1] + (TOP - SEED[1]) * (0.02 + 0.98 * up) , thick = 0.35 + 0.65 * grown(t, 0.3, 0.8);
  m.part('soil', () => {
    m.box({ x: [-1.5, 1.5], y: [-1.5, 0], z: [-1, 0], bevel: 0.04, mat: { color: '#4a2e18', gloss: 0.02 }, tag: 'soil' });
    for (let i = 0; i < 46; i++) { const x = -1.4 + 2.8 * rnd(), y = -1.4 + 1.3 * rnd(), r = 0.02 + 0.035 * rnd(), c = ['#5f4028', '#38220f', '#7a5a3c'][i % 3]; m.paint({ p: Array.from({ length: 9 }, (_, j) => { const a = (j / 9) * 6.283, q = r * (0.8 + 0.4 * rnd()); return [x + q * 1.3 * Math.cos(a), y + q * Math.sin(a), 0]; }), n: [0, 0, 1], mat: paint(c, 0.02) }); }
  });
  // Every root is drawn whole and grows out of its own beginning.
  const long = grown(t, 0.08, 0.5), main = smooth([SEED, [0.03, -0.7, 0.05], [-0.04, -1.0, 0.05], [0.01, -1.36, 0.05]], 20).map(p => p.map((v, i) => SEED[i] + (v - SEED[i]) * Math.max(0.02, long)));
  m.part('roots', () => {
    tube(m, main, (u) => (0.05 * (1 - u) + 0.008) * (0.4 + 0.6 * thick), root, { n: 12, over: ['soil', 'side'], tag: 'root', when: [0.08, 1] });
    [[0.12, -1, 0.8, 0.22], [0.2, 1, 0.86, 0.26], [0.36, -1, 0.62, 0.26], [0.44, 1, 0.58, 0.26], [0.62, -1, 0.4, 0.2], [0.7, 1, 0.34, 0.18]].forEach(([u, d, l, drop], i) => {
      const a = main[Math.round(u * 20)], from = 0.24 + i * 0.045, k = Math.max(0.03, grown(t, from, from + 0.3)), P = (x, y) => [a[0] + d * x * k, a[1] - y * k, 0.045];
      tube(m, smooth([P(0, 0), P(l * 0.4, drop * 0.15), P(l * 0.75, drop * 0.6), P(l, drop)], 12), (v) => 0.026 * (1 - 0.8 * v) * (0.4 + 0.6 * k), root, { n: 8, over: 'soil', tag: 'side', when: [from, 1] });
    });
  });
  // The coat splits to let the root out, and its halves fall away from each other.
  const split = grown(t, 0.08, 0.3), striped = (p) => mix(dark, pale, Math.abs(Math.sin((p[0] - SEED[0]) * 27)) ** 5);
  m.part('seed', () => { for (const s of [-1, 1]) m.move(at(SEED[0] + s * 0.02 * split, SEED[1], SEED[2], -s * 26 * split), () => mesh(m, Array.from({ length: 17 }, (_, i) => { const v = i / 16, w = 0.16 * Math.sin(Math.PI * v) ** 0.62 * (1.12 - 0.5 * v); return Array.from({ length: 13 }, (_, j) => { const a = -Math.PI / 2 + (j / 12) * Math.PI; return [s * w * Math.cos(a), 0.27 - 0.54 * v, 0.075 * Math.sin(a) * Math.sin(Math.PI * v) ** 0.5 + 0.02]; }); }), { mat: { color: '#4a4038', gloss: 0.3, skin: striped }, ring: false, over: ['soil', 'root', 'side', 'stem'], tag: 'seed' })); });
  const line = smooth([[0, SEED[1], 0.06], [0.05, 1.1, 0.02], [0.02, 2.1, -0.02], [0, TOP, -0.1]], 24), k = (H - SEED[1]) / (TOP - SEED[1]), path = line.map(([x, y, z]) => [x * k, SEED[1] + (y - SEED[1]) * k, 0.06 + (z - 0.06) * k]);
  const on = (y) => { const q = SEED[1] + (y - SEED[1]) * k; return path.reduce((a, b) => (Math.abs(b[1] - q) < Math.abs(a[1] - q) ? b : a)); };
  m.part('stem', () => tube(m, path, (u) => (0.088 - 0.02 * u) * thick, { ...green, color: t < 0.42 ? young.color : green.color }, { n: 14, tag: 'stem', over: ['soil', 'root'], when: [0.18, 1] }));
  const leaf = (s, y, l, wide, a, b, mat, gone = 1, lift = 0.34) => { const p = on(y), g = Math.max(0.03, grown(t, a, b)); mesh(m, Array.from({ length: 15 }, (_, i) => { const u = i / 14, w = wide * Math.sin(Math.PI * u ** 0.7) ** 0.9, x = s * (0.05 * thick + l * u * g), h = p[1] + lift * Math.sin(u * 2.7) * g + (1 - g) * 0.5 * l * u * g; return [-1, -0.5, 0, 0.5, 1].map(v => [p[0] + x, h + (0.07 * v * v + v * w * 0.35) * g, p[2] + 0.05 + v * w * 0.95 * g]); }), { mat, ring: false, over: ['stem', 'soil'], tag: 'leaf', when: [a, gone] }); };
  m.part('leaves', () => { leaf(-1, 0.55, 0.42, 0.15, 0.3, 0.42, young, 1, 0.14); leaf(1, 0.55, 0.42, 0.15, 0.3, 0.42, young, 1, 0.14); leaf(-1, 1.02, 0.98, 0.34, 0.4, 0.7, green); leaf(1, 1.42, 0.92, 0.33, 0.48, 0.78, green); leaf(-1, 1.72, 0.55, 0.2, 0.56, 0.84, green); });
  // The head is a small green bud first. It swells, and then the petals open.
  const size = 0.16 + 0.84 * grown(t, 0.5, 0.92), open = grown(t, 0.76, 0.98), tip = path.at(-1);
  m.move(at(...tip).multiply(turnX(-8 - 40 * (1 - open))), () => {
    const blades = (n, l, w, z, off, bend, o, from) => { for (let i = 0; i < n; i++) m.move(at(0, 0, 0, (i / n) * 360 + off), () => { const a = (100 * (1 - bend) * Math.PI) / 180; mesh(m, Array.from({ length: 9 }, (_, p) => { const u = p / 8, b = w * Math.sin(Math.PI * (0.16 + 0.82 * u)) ** 0.8, c = a * Math.min(1, 0.35 + u), r = 0.42 + l * u * Math.cos(c) - 0.12 * (1 - bend) * u, h = z + l * u * Math.sin(c) + (0.12 * Math.sin(u * 2.4)) * bend; return [-1, 0, 1].map(v => [r * size, v * b * size, (h - 0.05 * (1 - v * v) + 0.02 * Math.sin(i * 5)) * size]); }), { ...o((i / n) * 360 + off), ring: false, when: [from, 1] }); }); };
    // While the head is closed, the blades nearest the child cover it.
    const shut = (deg) => open < 0.45 && Math.sin((deg * Math.PI) / 180) < 0.3;
    const under = ['stem', 'soil', 'leaf'];
    m.part('bud', () => { m.move(turnX(90), () => turned(m, [[0.001, -0.1], [0.3, -0.1], [0.46, 0], [0.44, 0.06], [0.001, 0.08]].map(([r, y]) => [r * size, y * size]), { n: 28, mat: green, over: under, tag: 'cup', when: [0.34, 1] })); blades(12, 0.5, 0.15, -0.1, 6, 0.95 * grown(t, 0.7, 0.9), (deg) => ({ mat: green, over: [...under, 'cup', ...(shut(deg) && open < 0.2 ? ['disc', 'back', 'front'] : [])], tag: shut(deg) ? 'near' : 'sepal' }), 0.34); });
    m.part('petals', () => { blades(17, 0.66, 0.135, -0.06, 10, open, (deg) => ({ mat: petal[1], over: [...under, 'cup', 'sepal', ...(shut(deg) ? ['disc', ...(open >= 0.2 ? ['near'] : [])] : [])], tag: shut(deg) ? 'back' : 'far' }), 0.74); blades(17, 0.58, 0.125, 0, 0, open, (deg) => ({ mat: petal[0], over: [...under, 'cup', 'sepal', 'far', ...(shut(deg) ? ['disc', 'back', ...(open >= 0.2 ? ['near'] : [])] : [])], tag: shut(deg) ? 'front' : 'farther' }), 0.74); });
    m.part('middle', () => {
      const below = [...under, 'cup', 'sepal', 'far', 'farther'];
      m.move(turnX(90), () => turned(m, smooth([[0.001, -0.05], [0.5, -0.05], [0.55, 0.02], [0.5, 0.1], [0.3, 0.14], [0.001, 0.15]], 16).map(([r, y]) => [Math.max(0.001, r * size * 0.98), y * size]), { n: 40, mat: seeds[1], over: below, tag: 'disc', when: [0.74, 1] }));
      const sets = seeds.map(() => []), n = m.dir([0, 0, 1]);
      for (let i = 0; i < 190; i++) { const r = 0.5 * Math.sqrt((i + 0.5) / 190), a = i * 2.39996, c = [r * Math.cos(a), r * Math.sin(a), 0.165 - 0.22 * r * r]; sets[r > 0.36 ? 2 - (i % 2) * 2 : i % 2].push({ kind: 'cap', holes: [], n, p: [[0.03, 0], [0, 0.017], [-0.03, 0], [0, -0.017]].map(([e, f]) => m.point([c[0] + e * Math.cos(a) - f * Math.sin(a), c[1] + e * Math.sin(a) + f * Math.cos(a), c[2]].map(v => v * size))) }); }
      sets.forEach((faces, q) => faces.length && m.keep({ faces, mat: [seeds[0], seeds[2], paint('#a8690f', 0.1)][q], over: [...below, 'disc'], tag: 'disc', noShadow: true, when: [0.74, 1] }));
    });
  });
  return m;
}
export const motion = { seconds: 9, frames: 54, build, turn: 7, slip: 3, once: true };
/** What the lesson says: the whole change, and each step from its share of the time on. */
export const says = "A sunflower seed grows into a flower.";
export const steps = [
  [0, "A seed lies in the soil."],
  [0.12, "A root comes out and grows down."],
  [0.27, "A green shoot pushes up into the light."],
  [0.45, "The stem grows tall and makes leaves."],
  [0.64, "A bud grows at the top."],
  [0.8, "The bud opens. It is a sunflower."],
];
