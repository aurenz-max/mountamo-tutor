/** A blue running shoe. Decimetres. */
import { Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, smooth, tube } from '../../kit/shapes.mjs';

export const view = { from: [-3.4, 3.6, 8], to: [0, 0.62, 0], fov: 23, size: 900 };
const blue = { color: '#1257b0', gloss: 0.25 }, white = paint('#d6dbe3', 0.25), lace = paint('#e2e6ec', 0.1), lining = paint('#0a2342', 0.05);

export function build() {
  const m = new Model(), N = 48;
  // The foot shape from the heel (x = 1.45) to the toe (x = -1.5): half width, height of the top line, and how far the sole reaches.
  const half = (x) => { const k = smooth([[0.36], [0.46], [0.53], [0.56], [0.54], [0.48], [0.44], [0.43], [0.44], [0.44], [0.42], [0.38]], 60).map(q => q[0]), u = ((x + 1.52) / 3.0) * 60, i = Math.max(0, Math.min(59, Math.floor(u))); return Math.max(0.001, (k[i] + (k[i + 1] - k[i]) * (u - i)) * Math.sqrt(Math.max(0, 1 - Math.max(0, (-0.95 - x) / 0.57) ** 2)) * Math.sqrt(Math.max(0, 1 - Math.max(0, (x - 1.15) / 0.33) ** 2))); };
  const top = (x) => { const k = smooth([[0.42], [0.6], [0.66], [0.7], [0.8], [0.97], [1.13], [1.17], [1.1], [1.08], [1.16], [1.24]], 60).map(q => q[0]), u = ((x + 1.52) / 3.0) * 60, i = Math.max(0, Math.min(59, Math.floor(u))); return k[i] + (k[i + 1] - k[i]) * (u - i); };
  const xs = Array.from({ length: 57 }, (_, i) => -0.02 - 1.495 * Math.cos((i / 56) * Math.PI) ), curve = (x) => 0.06 * Math.max(0, -x - 0.7) ** 2 * 2;
  m.part('sole', () => mesh(m, xs.map(x => { const h = half(x) + 0.07, y0 = curve(x), y1 = 0.27 + curve(x) * 0.6 + 0.03 * Math.max(0, x); return [[0, y0], [0.8, y0], [1, y0 + 0.04], [1.02, (y0 + y1) / 2], [0.98, y1], [0, y1]].flatMap(([k, y], i, a) => [[x, y, k * h]]).concat([[0.98, y1], [1.02, (y0 + y1) / 2], [1, y0 + 0.04], [0.8, y0]].map(([k, y]) => [x, y, -k * h])); }), { mat: white, tag: 'sole' }));
  const skin = (x, v, o = 0) => { const h = half(x) + o, H = top(x), y0 = 0.24 + curve(x) * 0.6, a = v * Math.PI, c = Math.cos(a), s = Math.sin(a); return [x, y0 + (H - y0) * Math.max(0, s) ** 0.75 + o * s, h * Math.sign(c) * Math.abs(c) ** 0.62]; };
  const open = (x) => (x < 0.12 ? 0 : 0.34 * Math.min(1, (x - 0.12) / 0.25) * Math.min(1, Math.max(0, (1.42 - x) / 0.2) + 0.25)); // the hole for the foot
  m.part('inside', () => mesh(m, xs.filter(x => x > 0.05).map(x => { const h = half(x) * 0.8, H = top(x); return Array.from({ length: 9 }, (_, j) => { const v = j / 4 - 1; return [x, H - 0.05 - 0.75 * (1 - v * v) ** 0.5, v * h * 0.7]; }); }), { mat: lining, ring: false, over: 'sole', tag: 'inside' }));
  const side = (sgn, o) => mesh(m, xs.map(x => Array.from({ length: 19 }, (_, j) => { const v = (j / 18) * (0.5 - open(x) * 0.5); return skin(x, sgn > 0 ? v : 1 - v); })), { mat: blue, ring: false, ...o });
  m.part('upper', () => { side(-1, { over: ['sole', 'inside'], tag: 'far' }); side(1, { over: ['sole', 'far', 'inside'], tag: 'near' }); });
  m.part('trim', () => {
    const o = { over: ['near', 'far', 'sole', 'inside'] }, edge = (sgn) => xs.filter(x => x > 0.14).map(x => skin(x, sgn > 0 ? 0.5 - open(x) * 0.5 : 0.5 + open(x) * 0.5, 0.005));
    tube(m, edge(-1), 0.045, blue, { n: 10, over: ['far', 'inside'], tag: 'rimfar' }); tube(m, edge(1), 0.045, blue, { n: 10, ...o, tag: 'rim' });
    // Toe cap, heel patch and a wave along the side.
    mesh(m, xs.filter(x => x < -0.95).map(x => Array.from({ length: 21 }, (_, j) => skin(x, 0.02 + (j / 20) * 0.96, 0.012))), { mat: white, ring: false, ...o, tag: 'toe' });
    mesh(m, Array.from({ length: 25 }, (_, i) => { const u = i / 24, x = -0.55 + 1.7 * u, v = 0.1 + 0.17 * u + 0.05 * Math.sin(u * 5), w = 0.035 * Math.sin(Math.PI * u) ** 0.6 + 0.004; return [-1, -0.3, 0.3, 1].map(k => skin(x, v + k * w, 0.012)); }), { mat: white, ring: false, ...o });
  });
  m.part('laces', () => { const o = { over: ['near', 'far', 'rim', 'rimfar', 'inside', 'toe'], tag: 'lace' }, xl = [-0.72, -0.5, -0.28, -0.06];
    xl.forEach((x, i) => { tube(m, Array.from({ length: 11 }, (_, k) => { const v = 0.3 + 0.34 * (k / 10); return skin(x + 0.16 * (k / 10), v, 0.03); }), 0.038, lace, { n: 10, ...o }); });
    const [cx, cy] = [0.1, top(0.1) + 0.06]; for (const s of [-1, 1]) { tube(m, Array.from({ length: 17 }, (_, k) => { const a = (k / 16) * 2 * Math.PI; return [cx - 0.1 * (1 - Math.cos(a)) , cy + 0.1 * Math.sin(a) - 0.03 * (1 - Math.cos(a)), s * 0.2 * (1 - Math.cos(a))]; }), 0.03, lace, { n: 8, ...o, over: [...o.over, 'lace'], tag: 'loop' }); tube(m, smooth([[cx, cy, 0], [cx - 0.12, cy - 0.02, s * 0.2], [cx - 0.24, cy - 0.2, s * 0.36]], 8), 0.028, lace, { n: 8, ...o, over: [...o.over, 'lace'], tag: 'loop' }); }
    m.ball({ at: [cx, cy + 0.01, 0.01], r: 0.055, mat: lace, over: [...o.over, 'lace', 'loop'] });
  });
  return m;
}

/** The soft layers under a foot, and the stiff cup that holds its heel. */
function inside(m) {
  const foot = smooth([[1.3, 0], [1.1, 0.27], [0.6, 0.33], [0, 0.33], [-0.6, 0.43], [-1.05, 0.38], [-1.35, 0]], 24), pts = [...foot, ...foot.slice(1, -1).reverse().map(([x, z]) => [x, -z])];
  m.part('cushion', () => m.ext({ pts, axis: 'y', from: 0.1, to: 0.27, bevel: 0.03, mat: paint('#e8edf5', 0.1), tag: 'cushion' }));
  m.part('insole', () => m.ext({ pts: pts.map(([x, z]) => [x * 0.96, z * 0.94]), axis: 'y', from: 0.29, to: 0.35, bevel: 0.015, mat: paint('#c8d2de', 0.1), over: 'cushion', tag: 'insole' }));
  m.part('heel cup', () => mesh(m, [0.36, 0.55, 0.75, 0.92].map((y, i) => Array.from({ length: 21 }, (_, j) => { const a = (j / 20 - 0.5) * Math.PI; return [0.86 + (0.44 + 0.02 * i) * Math.cos(a), y, 0.34 * Math.sin(a)]; })), { mat: paint('#c8d2de', 0.2), ring: false, over: ['insole', 'cushion'] }));
}

export const views = {
  topics: ['a shoe', 'shoes', 'sneaker', 'sneakers'],
  whole: { says: 'A shoe keeps your foot safe when you run.' },
  parts: {
    says: 'Tie the laces to keep it on. The sole grips the ground.',
    shows: [
      { name: 'Laces', hue: 'pink', of: ['laces'], tells: 'They tie the shoe on tight.', at: [0.03, 1.19, 0.03] },
      { name: 'Opening', hue: 'purple', of: ['inside', (s) => s.tag === 'rim' || s.tag === 'rimfar'], tells: 'It is where your foot goes in.', at: [0.52, 1.01, -0.21] },
      { name: 'Toe cap', hue: 'orange', of: [(s) => s.tag === 'toe'], tells: 'It keeps your toes safe.', at: [-1.14, 0.47, 0.08] },
      { name: 'Upper', hue: 'blue', of: ['upper', 'trim'], tells: 'It covers the top of your foot.', at: [0.35, 0.61, 0.28] },
      { name: 'Sole', hue: 'amber', of: ['sole'], tells: 'It grips the ground.', at: [-0.55, -0.19, -0.1] },
    ],
  },
  inside: {
    says: 'A thick soft layer squashes when your foot lands. A stiff cup keeps your heel in place.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Heel cup', hue: 'purple', of: ['heel cup'], tells: 'It holds your heel still.', at: [1.09, 0.7, -0.05] },
      { name: 'Insole', hue: 'cyan', of: ['insole'], tells: 'It is soft under your foot.', at: [-0.64, 0.21, -0.24] },
      { name: 'Cushion', hue: 'amber', of: ['cushion'], tells: 'It squashes when you land.', at: [-0.71, -0.08, -0.21] },
      { name: 'Laces', hue: 'pink', of: ['laces'], tells: 'They pull the shoe tight.', at: [0.03, 1.19, 0.03] },
    ],
  },
};
