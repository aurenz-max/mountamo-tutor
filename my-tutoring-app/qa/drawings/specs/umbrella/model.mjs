/** An open umbrella with red and white panels. Decimetres. */
import { Model, at, turnX } from '../../kit/solids.mjs';
import { through } from '../../kit/parts.mjs';
import { mesh, smooth, tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.2, 1.4, 10], to: [0, 0.02, 0], fov: 27, size: 1000 }, ground = false;
const red = { color: '#bd0f22', gloss: 0.3 }, white = { color: '#e2e6ec', gloss: 0.3 }, steel = { color: '#8d97a6', gloss: 0.7 }, wood = { color: '#7b4418', gloss: 0.6 };

/** A place on an open umbrella, [out, up], when it is folded down round the top by `shut` degrees. */
const fold = ([x, y], shut) => { const a = (-shut * Math.PI) / 180, v = y - 1; return [x * Math.cos(a) - v * Math.sin(a), 1 + x * Math.sin(a) + v * Math.cos(a)]; };

/** `shut`: how far it is folded, in degrees. */
export function build({ shut = 0 } = {}) {
  const m = new Model(), R = 1.75, H = 1.0, K = 8;
  m.move(at(0, 0.45, 0, 13).multiply(turnX(17)), () => {
    // Between two ribs the cloth is pulled in, so each panel's edge is a shallow curve.
    const on = (a, u) => { const s = (((a / (2 * Math.PI)) * K) % 1 + 1) % 1, dip = Math.sin(Math.PI * s), r = R * u * (1 - 0.1 * dip * u), [x, y] = fold([r, H * (1 - u ** 2.1) + 0.06 * dip * u * u], shut); return [x * Math.cos(a), y, x * Math.sin(a)]; };
    const order = Array.from({ length: K }, (_, i) => i).sort((a, b) => Math.sin(((a + 0.5) / K) * 2 * Math.PI) - Math.sin(((b + 0.5) / K) * 2 * Math.PI));
    m.part('shaft', () => { m.rod([0, -1.75, 0], [0, 0.95, 0], 0.045, steel, { tag: 'shaft' }); tube(m, smooth([[0, -1.6, 0], [0, -1.95, 0], [0.06, -2.2, 0], [0.27, -2.32, 0], [0.47, -2.2, 0], [0.52, -2.02, 0]], 26), 0.085, wood, { over: 'shaft', tag: 'handle' }); });
    m.part('cloth', () => order.forEach((i, q) => mesh(m, Array.from({ length: 15 }, (_, p) => Array.from({ length: 11 }, (_, j) => on(((i + j / 10) / K) * 2 * Math.PI, 0.02 + (p / 14) * 0.98))), { mat: i % 2 ? red : white, ring: false, tag: `panel${q}`, over: ['shaft', ...Array.from({ length: q }, (_, k) => `panel${k}`)] })));
    m.part('ribs', () => { for (let i = 0; i < K; i++) { const a = (i / K) * 2 * Math.PI, p = on(a, 1); m.ball({ at: p, r: 0.045, mat: steel, over: Math.sin(a) < -0.1 ? undefined : order.map((_, k) => `panel${k}`) }); } });
    m.part('tip', () => turned(m, [[0.07, 0.96], [0.075, 1.02], [0.04, 1.08], [0.035, 1.3], [0.001, 1.34]], { n: 20, mat: steel, over: order.map((_, k) => `panel${k}`) }));
  });
  return m;
}

/** Under the cloth: the ribs, the struts that push them open, and the runner that slides on the shaft. */
function inside(m, shut = 0) {
  const R = 1.75, H = 1.0, K = 8, low = 0.02;
  m.move(at(0, 0.45, 0, 13).multiply(turnX(17)), () => {
    const line = (u) => fold([R * u, H * (1 - u ** 2.1) - 0.03], shut), on = (a, u) => { const [x, y] = line(u); return [x * Math.cos(a), y, x * Math.sin(a)]; };
    // A strut is always as long, so the runner goes down as the ribs fold.
    const [x0, y0] = [R * 0.52, H * (1 - 0.52 ** 2.1) - 0.03], long = Math.hypot(x0 - 0.09, y0 - low - 0.05), [x1, y1] = line(0.52), slid = y1 - Math.sqrt(long ** 2 - (x1 - 0.09) ** 2) - low - 0.05;
    m.part('frame', () => { for (let i = 0; i < K; i++) { const a = (i / K) * 2 * Math.PI; m.hose({ pts: Array.from({ length: 13 }, (_, k) => on(a, 0.03 + (k / 12) * 0.97)), r: 0.024, mat: steel }); } });
    m.part('struts', () => { for (let i = 0; i < K; i++) { const a = (i / K) * 2 * Math.PI; m.rod([0.09 * Math.cos(a), low + 0.05 + slid, 0.09 * Math.sin(a)], on(a, 0.52), 0.028, steel, { n: 10 }); } });
    m.part('runner', () => turned(m, [[0.05, low - 0.22], [0.08, low - 0.22], [0.09, low], [0.13, low + 0.02], [0.13, low + 0.09], [0.05, low + 0.1]].map(([r, y]) => [r, y + slid]), { n: 28, mat: steel, over: 'shaft' }));
  });
}
const handle = (s) => s.tag === 'handle';

export const views = {
  topics: ['umbrella'],
  whole: { says: 'An umbrella keeps the rain off you.' },
  parts: {
    says: 'Hold the handle. The cloth on top sends the rain away.',
    shows: [
      { name: 'Cloth', hue: 'blue', of: ['cloth'], tells: 'It keeps the rain off.', at: [-0.59, 1.29, 0.12] },
      { name: 'Point', hue: 'pink', of: ['tip'], tells: 'It is the very top.', at: [-0.23, 1.42, 0.35] },
      { name: 'Handle', hue: 'orange', of: [handle], tells: 'It is where you hold on.', at: [0.56, -1.59, -0.57] },
      { name: 'Shaft', hue: 'cyan', of: ['shaft'], tells: 'It is the long stick in the middle.', at: [0.24, -0.79, 0.02] },
    ],
  },
  inside: {
    says: 'Push the runner up the shaft. The struts push the ribs out, and the ribs stretch the cloth.',
    build: () => { const m = build(); inside(m); return m; },
    motion: { seconds: 7, frames: 42, turn: 14, slip: 3, travels: true, build: (t) => { const shut = through(t, [[0.08, 0], [0.42, 48], [0.56, 48], [0.92, 0]]), m = build({ shut }); inside(m, shut); return m; } },
    shows: [
      { name: 'Ribs', hue: 'purple', of: ['frame'], tells: 'They stretch the cloth wide.', at: [-0.01, 1.38, 0.15] },
      { name: 'Struts', hue: 'cyan', of: ['struts'], tells: 'They push the ribs open.', at: [0.44, 0.92, 0.16] },
      { name: 'Runner', hue: 'amber', of: ['runner'], tells: 'It slides up to open the umbrella.', at: [-0.09, 0.55, -0.03] },
      { name: 'Shaft', hue: 'blue', of: [(s) => s.tag === 'shaft'], tells: 'It holds everything up.', at: [-0.03, 0.71, -0.22] },
    ],
  },
};
