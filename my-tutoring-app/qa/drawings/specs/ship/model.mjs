/** A container ship at sea. Metres; it faces left. A small one, so that each box can still be seen. */
import { Model, at, circle, rect, round, turnY } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { dice, glassDark } from '../../kit/parts.mjs';
import { mesh } from '../../kit/shapes.mjs';

export const view = { from: [-92, 40, 112], to: [0, 5, 0], fov: 27, size: 1000 };
export const ground = false;
const hull = paint('#173a78', 0.6, 0.1), red = paint('#b3262d', 0.45, 0.1), white = paint('#e8edf4', 0.6), deck = paint('#5d6b80', 0.2, 0.2);
const BOX = ['#c9372c', '#1f6fe0', '#1f9d5b', '#eda51b', '#dfe5ec', '#e0672a'].map(c => paint(c, 0.35, 0.15));
const H = 8, W = 6.4; // the deck's height over the water, half the width
const WAVES = 6, GAP = 7; // the waves run back one gap at a time
export const motion = { seconds: 9, frames: 48, build };

/** Half the ship's width at place x and height share v (0 at the water, 1 on deck): a sharp bow that flares, a flat stern. */
const half = (x, v) => { const bow = -34 - 5 * v, u = Math.max(0, Math.min(1, (x - bow) / (17 - 3 * v))), stern = Math.max(0, (x - 26) / 8); return W * Math.sin((u * Math.PI) / 2) ** (0.95 - 0.35 * v) * (1 - 0.18 * stern * (1.4 - v)); };
const high = (x) => H + 2.2 * Math.max(0, (-24 - x) / 15) ** 1.4;

export function build(t = 0) {
  const m = new Model();
  m.time = t;
  water(m, t); ship(m); boxes(m); bridge(m, t);
  return m;
}

function water(m, t) {
  m.part('water', () => {
    const edge = Array.from({ length: 72 }, (_, i) => { const a = (i / 72) * 2 * Math.PI; return [50 * Math.cos(a), 21 * Math.sin(a)]; });
    m.ext({ pts: edge, axis: 'y', from: -1.4, to: -0.05, bevel: 0.5, mat: { color: '#0a3f78', gloss: 0.9 }, crease: 40, tag: 'sea', noShadow: true });
    // Low waves that run back past the ship.
    const slide = ((t * WAVES) % 1) * GAP, foam = { color: '#8fd0f5', gloss: 0.6 };
    // Each grows as it comes in and shrinks as it leaves, so none pops up or vanishes when the round starts again.
    for (const [z, most] of [[9.2, 2.6], [12.6, 2.1], [16, 1.6]]) {
      const reach = 44 * Math.sqrt(1 - (z / 20) ** 2), n = Math.floor((2 * reach) / GAP), from = -reach + (2 * reach - n * GAP) / 2;
      for (let i = 0; i < n; i++) {
        const x = from + i * GAP + slide, k = Math.max(0.12, Math.min(1, (x - from) / 9, (from + n * GAP - x) / 9)), long = most * k, w = (q) => -z + q * k;
        m.ext({ pts: [[x - long, w(0)], [x - long * 0.4, w(-0.22)], [x + long * 0.5, w(-0.18)], [x + long, w(0)], [x + long * 0.4, w(0.1)], [x - long * 0.4, w(0.08)]], axis: 'y', from: -0.04, to: 0.02, mat: foam, over: 'sea', tag: 'foam', noShadow: true, loop: WAVES });
      }
    }
  });
}

function ship(m) {
  const N = 40, xs = (v) => Array.from({ length: N + 1 }, (_, i) => { const bow = -34 - 5 * v; return bow + (i / N) ** 1.25 * (34 - bow); });
  const side = (s, v0, v1, mat, more) => {
    const row = (v) => xs(v).map(x => [x, v * high(x), s * Math.max(0.03, half(x, v))]);
    return mesh(m, Array.from({ length: 5 }, (_, k) => row(v0 + ((v1 - v0) * k) / 4)), { mat, ring: false, ...more });
  };
  m.part('hull', () => {
    const rim = (s) => xs(1).map(x => [x, high(x) - 0.4, s * Math.max(0.03, half(x, 1))]);
    side(-1, 0, 1, hull, { tag: 'far', over: 'sea' });
    mesh(m, [rim(-1), rim(1)], { mat: deck, ring: false, tag: 'deck', over: 'far' });
    side(1, 0.0, 0.24, red, { tag: 'low', over: 'deck' });
    side(1, 0.24, 1, hull, { tag: 'near', over: 'deck' });
    side(1, 0.235, 0.262, white, { on: 'near' });
    // The flat stern is away from the child. A white wave at the bow and along the side.
    const spray = Array.from({ length: 34 }, (_, i) => { const x = -34.6 + i * 1.5, z = Math.max(0.05, half(x, 0)); return [[x, 0.6 * Math.exp(-i / 6) * (1 - i / 33), z + 0.02], [x + 0.2, 0.01, z + 0.03 + 1.1 * Math.sin((i / 33) * Math.PI) ** 0.7]]; });
    mesh(m, [spray.map(p => p[0]), spray.map(p => p[1])], { mat: { color: '#e6f4ff', gloss: 0.4 }, ring: false, over: 'low', noShadow: true });
    m.ext({ pts: circle(0.42, 20, -31.5, 7.2), from: half(-31.5, 0.85) - 0.1, to: half(-31.5, 0.85) + 0.12, bevel: 0.05, mat: M.steel, on: 'near' });
  });
  m.part('mast', () => { m.rod([-34, 9.5, 0], [-34, 15.5, 0], 0.22, white, { n: 12, over: 'near' }); m.rod([-34, 13.6, -1.1], [-34, 13.6, 1.1], 0.12, white, { n: 10 }); });
}

/** Boxes in stacks, three across, with a gap between the bays. */
function boxes(m) {
  const rnd = dice(23), L = 6.1, h = 2.6, w = 3.75;
  m.part('containers', () => {
    [2, 3, 4, 4, 3, 4].forEach((tall, bay) => {
      const x = -26.5 + bay * 7.2;
      for (let k = 0; k < 3; k++) {
        const z = (k - 1) * (w + 0.12), top = Math.max(1, tall - (rnd() < 0.35 ? 1 : 0));
        for (let j = 0; j < top; j++) {
          const y = H - 0.2 + j * (h + 0.06), mat = BOX[Math.floor(rnd() * BOX.length)], front = z + w / 2, seen = k === 2;
          m.box({ x: [x, x + L], y: [y, y + h], z: [z - w / 2, front], bevel: 0.06, mat, tag: `box${bay}${k}${j}` });
          if (seen) for (let i = 0; i < 9; i++) m.paint({ p: rect(x + 0.45 + i * 0.6, y + 0.25, x + 0.6 + i * 0.6, y + h - 0.25).map(p => [...p, front]), n: [0, 0, 1], mat: { ...mat, color: '#0b1020' }, opacity: 0.22 });
          for (const a of [-0.9, 0, 0.9]) m.paint({ p: [[x, y + 0.2, z + a], [x, y + h - 0.2, z + a]], n: [-1, 0, 0], mat: M.gap, width: a ? 0.08 : 0.14, opacity: 0.45 });
        }
      }
    });
  });
}

function bridge(m, t) {
  m.part('bridge', () => {
    m.box({ x: [19.2, 27], y: [H - 0.3, H + 9.5], z: [-5, 5], bevel: 0.15, mat: white, tag: 'tower' });
    for (let j = 0; j < 3; j++) { for (let i = 0; i < 5; i++) m.ext({ pts: round(rect(20.1 + i * 1.35, H + 1.3 + j * 2.6, 20.9 + i * 1.35, H + 2.3 + j * 2.6), 0.15), from: 5, to: 5.03, mat: glassDark, on: 'tower' }); }
    for (let j = 1; j < 4; j++) m.box({ x: [19.1, 27.1], y: [H - 0.1 + j * 2.6, H + 0.06 + j * 2.6], z: [5, 5.35], mat: paint('#c4cedb', 0.4), on: 'tower' });
    // The wheelhouse, wider than the tower, with windows all round.
    m.box({ x: [18.6, 25.6], y: [H + 9.5, H + 12.4], z: [-6.6, 6.6], bevel: 0.15, mat: white, tag: 'house', over: 'tower' });
    m.ext({ pts: rect(-6.2, H + 10.6, 6.2, H + 11.8), axis: 'x', from: 18.55, to: 18.6, mat: glassDark, on: 'house' });
    m.ext({ pts: rect(19.0, H + 10.6, 25.2, H + 11.8), from: 6.6, to: 6.64, mat: glassDark, on: 'house' });
    for (let i = 1; i < 6; i++) m.paint({ p: [[18.55, H + 10.6, -6.2 + i * 2.07], [18.55, H + 11.8, -6.2 + i * 2.07]], n: [-1, 0, 0], mat: white, width: 0.18 }, m.solids.at(-2));
    m.box({ x: [28, 32], y: [H - 0.3, H + 8.6], z: [-2.2, 2.2], bevel: 0.3, mat: hull, tag: 'funnel' });
    m.box({ x: [27.95, 32.05], y: [H + 6, H + 7.4], z: [-2.25, 2.25], bevel: 0.25, mat: red, over: 'funnel' });
    m.rod([22.4, H + 12.4, 0], [22.4, H + 16.6, 0], 0.24, white, { n: 14, over: 'house', tag: 'pole' });
    m.move(at(22.4, H + 16.7, 0).multiply(turnY(t * 1080)), () => m.box({ x: [-2.2, 2.2], y: [0, 0.5], z: [-0.22, 0.22], bevel: 0.06, mat: M.white, over: 'pole', noShadow: true }));
  });
}
