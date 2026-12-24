/** A bicycle, rolling. Metres; it faces left. */
import { Model, at, circle } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { smooth, tube } from '../../kit/shapes.mjs';
import { gear } from '../../kit/workings.mjs';

export const view = { from: [-1.9, 1.25, 4.6], to: [0, 0.52, 0], fov: 27, size: 1000 };
const blue = paint('#1a62dd', 0.9), D = Math.PI / 180, R = 0.34, F = [-0.52, R], B = [0.52, R], K = [0.08, 0.29]; // the front and back hubs and the cranks
const TURNS = 2, SPOKES = 14, SPIN = TURNS * SPOKES * 2; // the wheels go round twice while the pedals go round once
export const motion = { seconds: 6, frames: 40, turn: 12, build };

export function build(t = 0.06) {
  const m = new Model(), crank = t * 360 * TURNS;
  m.time = t;
  wheel(m, B, t, 'back'); wheel(m, F, t, 'front');
  pedal(m, crank + 180, -1);
  frame(m);
  pedal(m, crank, 1);
  return m;
}

function wheel(m, [x, y], t, tag) {
  m.part('wheels', () => m.move(at(x, y), () => {
    m.ext({ pts: circle(R, 64), holes: [circle(R - 0.032, 64).reverse()], from: -0.02, to: 0.02, bevel: 0.012, mat: M.rubber, crease: 60, convex: false, tag });
    m.ext({ pts: circle(R - 0.031, 64), holes: [circle(R - 0.05, 64).reverse()], from: -0.013, to: 0.013, bevel: 0.004, mat: M.chrome, crease: 60, convex: false, over: tag });
    for (let i = 0; i < SPOKES; i++) m.move(at(0, 0, 0, ((i + ((t * SPIN) % 1)) / SPOKES) * 360), () => m.rod([0.018, 0, 0.004], [R - 0.045, 0, 0], 0.0022, M.steel, { n: 6, loop: SPIN, noShadow: i % 2 > 0, over: tag, tag: `${tag}spoke` }));
    m.ext({ pts: circle(0.026, 24), from: -0.045, to: 0.045, bevel: 0.006, mat: M.steel, over: `${tag}spoke`, tag: `${tag}hub` });
  }));
}

function frame(m) {
  const S = [0.2, 0.76], H = [-0.36, 0.77], N = [-0.385, 0.68]; // under the seat, the top and bottom of the head tube
  const bar = (a, b, r = 0.017, mat = blue, more = {}) => m.rod([...a, 0], [...b, 0], r, mat, { n: 18, tag: 'frame', ...more });
  m.part('frame', () => {
    for (const s of [-1, 1]) { const z = s * 0.045; m.rod([...B, z], [...K, z * 0.6], 0.01, blue, { n: 12, over: 'backhub', tag: 'frame' }); m.rod([...B, z], [S[0] - 0.01, S[1] - 0.03, z * 0.4], 0.009, blue, { n: 12, over: 'backhub', tag: 'frame' }); m.rod([...F, z], [N[0], N[1], z * 0.75], 0.013, blue, { n: 14, over: 'fronthub', tag: 'frame' }); }
    bar(K, S); bar(K, [N[0] + 0.02, N[1] + 0.02], 0.021); bar(S.map((v, i) => v - [0.005, 0.03][i]), H, 0.018); bar([N[0] - 0.005, N[1] - 0.02], [H[0] + 0.012, H[1] + 0.05], 0.024);
    bar(S, [0.226, 0.87], 0.013, M.chrome); bar([H[0] + 0.012, H[1] + 0.05], [-0.336, 0.9], 0.013, M.chrome);
  });
  m.part('seat', () => tube(m, smooth([[0.1, 0.885, 0], [0.2, 0.888, 0], [0.32, 0.9, 0], [0.35, 0.9, 0]], 14), (k) => 0.022 + 0.05 * k ** 1.6, paint('#1b1f2a', 0.35), { n: 22, up: [0, 0, 1], over: 'frame' }));
  m.part('handlebars', () => {
    const half = (s) => smooth([[-0.336, 0.9, 0], [-0.345, 0.905, s * 0.1], [-0.33, 0.95, s * 0.2], [-0.24, 0.96, s * 0.27], [-0.17, 0.955, s * 0.28]], 18);
    tube(m, half(-1), 0.011, M.chrome, { n: 12 }); tube(m, half(-1).slice(-5), 0.017, M.black, { n: 14 });
    tube(m, half(1), 0.011, M.chrome, { n: 12, over: 'frame', tag: 'bars' }); tube(m, half(1).slice(-5), 0.017, M.black, { n: 14, over: 'bars' });
  });
  m.part('chain', () => {
    // The chain runs from the big ring at the pedals to the small one on the back wheel.
    const z = 0.062, a = 0.085, b = 0.03, dx = B[0] - K[0], dy = B[1] - K[1], tilt = Math.atan2(dy, dx), open = Math.acos((a - b) / Math.hypot(dx, dy)), run = (c, r, from, to) => Array.from({ length: 15 }, (_, i) => { const q = from + ((to - from) * i) / 14; return [c[0] + r * Math.cos(q), c[1] + r * Math.sin(q), z]; });
    tube(m, [...run(K, a, tilt + open, tilt - open + 2 * Math.PI), ...run(B, b, tilt - open, tilt + open)], 0.006, M.graphite, { n: 8, loop: true, up: [0, 0, 1], over: 'frame', tag: 'chain' });
    m.move(at(...K), () => m.ext({ pts: circle(0.08, 40), holes: [circle(0.05, 32).reverse()], from: z - 0.004, to: z + 0.004, bevel: 0.002, mat: M.chrome, convex: false, over: 'chain', tag: 'ring' }));
  });
}

function pedal(m, deg, side) {
  const l = 0.165, a = deg * D, z = side * 0.085, [x, y] = [K[0] + l * Math.cos(a), K[1] + l * Math.sin(a)], tag = `crank${side}`;
  m.part('pedals', () => {
    m.rod([...K, z], [x, y, z], 0.012, M.steel, { n: 14, tag, ...(side > 0 && { over: 'ring' }) });
    if (side > 0) m.ext({ pts: circle(0.022, 20, ...K), from: 0.05, to: z + 0.014, bevel: 0.004, mat: M.steel, over: tag });
    m.box({ x: [x - 0.05, x + 0.05], y: [y - 0.012, y + 0.012], z: side > 0 ? [z + 0.012, z + 0.1] : [z - 0.1, z - 0.012], bevel: 0.005, mat: M.black, ...(side > 0 && { over: tag }) });
  });
}

// ── Views ────────────────────────────────────────────────────────────────────
/** Nothing is hidden on a bicycle, so the look inside lights what your feet move: pedals, cogs, chain and the back wheel. */
function inside(m) { gear(m, { x: B[0], y: B[1], r: 0.038, teeth: 12, z: [0.058, 0.066], part: 'small-cog', arms: 3, more: { over: ['backhub', 'chain', 'frame'], tag: 'cog' } }); gear(m, { x: K[0], y: K[1], r: 0.088, teeth: 30, z: [0.0585, 0.0655], part: 'big-cog', arms: 5, more: { over: ['chain', 'frame', 'ring'], tag: 'ring' } }); }
export const views = {
  topics: ['bike', 'bicycle'],
  whole: { says: 'A bike goes when you push the pedals.' },
  parts: {
    says: 'You sit on the seat, hold the handlebars, and push the pedals.',
    shows: [
      { name: 'Wheels', hue: 'cyan', of: ['wheels'], at: [-0.8, 0.52, 0.02], tells: 'They roll along the ground.' },
      { name: 'Frame', hue: 'blue', of: ['frame'], at: [-0.16, 0.5, 0.02], put: [36, 48], tells: 'It holds all the parts together.' },
      { name: 'Handlebars', hue: 'orange', of: ['handlebars'], at: [-0.22, 0.96, 0.275], tells: 'They turn the front wheel.' },
      { name: 'Seat', hue: 'pink', of: ['seat'], at: [0.27, 0.92, 0.04], tells: 'It is where you sit.' },
      { name: 'Chain', hue: 'amber', of: ['chain'], at: [0.32, 0.375, 0.062], tells: 'It joins the pedals to the wheel.' },
      { name: 'Pedals', hue: 'purple', of: ['pedals'], at: [0.195, 0.4, 0.15], put: [52, 100], tells: 'They are for your feet.' },
    ],
  },
  inside: {
    says: 'Your feet push the pedals. They turn a big cog, the cog pulls the chain, and the chain turns the back wheel.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Pedals', hue: 'purple', of: ['pedals'], at: [0.195, 0.4, 0.15], put: [48, 26], tells: 'They go round when you push.' },
      { name: 'Big cog', hue: 'blue', of: ['big-cog', (s) => s.tag === 'ring'], at: [0.06, 0.22, 0.066], put: [44, 100], tells: 'It has teeth that pull the chain.' },
      { name: 'Chain', hue: 'amber', of: ['chain'], at: [0.32, 0.25, 0.062], put: [64, 104], tells: 'It pulls the small cog round.' },
      { name: 'Small cog', hue: 'pink', of: ['small-cog'], at: [0.52, 0.355, 0.067], put: [76, 20], tells: 'It turns the back wheel.' },
      { name: 'Back wheel', hue: 'cyan', of: [(s) => s.part === 'wheels' && [s.tag, s.over].some(q => typeof q === 'string' && q.startsWith('back'))], at: [0.8, 0.52, 0.02], tells: 'It pushes the bike along.' },
    ],
  },
};
