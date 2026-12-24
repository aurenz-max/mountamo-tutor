/** A rocket on its way up, leaning a little. Metres; its nose is up. */
import * as THREE from 'three';
import { Model, at, circle } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { smooth } from '../../kit/shapes.mjs';

export const view = { from: [-7, 3, 17], to: [0, 0.1, 0], fov: 33, size: 900 };
export const ground = false;
const white = paint('#e8edf4', 0.8), red = paint('#d3202c', 0.8), blue = paint('#1c5fd6', 0.8), D = Math.PI / 180, SPIN = 10;
export const motion = { seconds: 5, frames: 24, build };
const SHAPE = smooth([[0.62, -1.9], [0.86, -1.2], [1.0, 0], [0.97, 1.2], [0.8, 2.3], [0.46, 3.35], [0.02, 4.1]], 30);
const wide = (y) => { const i = Math.max(1, SHAPE.findIndex(p => p[1] >= y)), a = SHAPE[i - 1], b = SHAPE[i]; return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]); };
const part = (y0, y1) => [[wide(y0), y0], ...SHAPE.filter(p => p[1] > y0 + 0.02 && p[1] < y1 - 0.02), [Math.max(0.001, wide(Math.min(y1, 4.09))), y1]];

export function build(t = 0) {
  const m = new Model();
  m.time = t;
  m.move(at(0, 0, 0, -16), () => {
    flame(m, t);
    m.part('engine', () => m.lathe({ line: [[0.62, -2.5], [0.4, -1.86]], n: 40, mat: M.dark, over: 'flame', tag: 'engine' }));
    const fin = (deg, more) => m.move(new THREE.Matrix4().makeRotationY(deg * D), () => m.ext({ pts: [[0.8, -0.35], [1.35, -1.0], [1.85, -1.9], [1.9, -2.75], [1.5, -2.35], [0.62, -1.85]], from: -0.08, to: 0.08, bevel: 0.05, mat: red, crease: 50, ...more }));
    m.part('fins', () => { fin(200, { over: 'engine', tag: 'back' }); });
    m.part('body', () => {
      m.lathe({ line: part(-1.9, 2.3), n: 56, mat: white, tag: 'body', over: 'back' });
      m.lathe({ line: part(2.3, 4.1), n: 56, mat: red, tag: 'nose', over: 'body' });
      for (const [a, b] of [[-1.5, -1.25], [2.05, 2.3]]) m.lathe({ line: [a, b].map(y => [wide(y) + 0.012, y]), n: 56, mat: blue, over: 'body' });
    });
    m.part('windows', () => { for (const [y, r] of [[1.25, 0.36], [0.2, 0.28]]) m.move(new THREE.Matrix4().makeRotationY(-14 * D), () => { const z = wide(y); m.ext({ pts: circle(r, 40, 0, y), from: z - 0.12, to: z + 0.05, bevel: 0.03, mat: M.chrome, over: 'body', tag: `w${y}` }); m.ext({ pts: circle(r * 0.74, 36, 0, y), from: z + 0.05, to: z + 0.06, mat: { color: '#12365a', gloss: 1, clear: true }, on: `w${y}` }); }); });
    m.part('fins', () => { fin(-20, { over: 'body' }); fin(-95, { over: 'body' }); });
  });
  return m;
}

/** Three tongues of fire, one inside the other, that stretch and shrink. */
function flame(m, t) {
  const TONGUES = [[0.58, 2.5, '#ff6a13', 1.5, 0], [0.4, 1.75, '#ffb01f', 1.9, 0.33], [0.22, 1.0, '#fff2b8', 2.4, 0.66]];
  m.part('flame', () => TONGUES.forEach(([r, l, color, glow, late], i) => {
    const k = 1 + 0.16 * Math.sin((t * SPIN + late) * 2 * Math.PI), w = 1 - 0.06 * Math.sin((t * SPIN + late) * 2 * Math.PI);
    m.move(at(0, -2.42, 0).multiply(new THREE.Matrix4().makeScale(w, k, w)), () => m.lathe({ line: smooth([[0.01, -l], [r * 0.42, -l * 0.66], [r * 0.95, -l * 0.25], [r * 0.86, 0]], 10), n: 32, mat: { color, glow, gloss: 0.2 }, noShadow: true, loop: SPIN, tag: 'flame', ...(i && { over: 'flame' }) }));
  }));
}

// ── Views ────────────────────────────────────────────────────────────────────
const upright = ([x, y, z]) => { const a = -16 * D; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z]; };
/** Two tanks, because a fire needs oxygen and there is none in space. Pumps push both into the engine, where they burn. */
function inside(m) {
  m.move(at(0, 0, 0, -16), () => {
    const can = (part, y0, y1, r, mat) => m.part(part, () => { m.lathe({ line: smooth([[0.02, y0], [r * 0.62, y0 + 0.05], [r, y0 + 0.24], [r, (y0 + y1) / 2], [r, y1 - 0.24], [r * 0.62, y1 - 0.05], [0.02, y1]], 26), n: 48, mat }); for (const k of [0.3, 0.7]) { const y = y0 + (y1 - y0) * k; m.lathe({ line: [[r + 0.012, y - 0.03], [r + 0.012, y + 0.03]], n: 48, mat: M.dark, noShadow: true }); } });
    can('fuel', -1.16, -0.2, 0.74, M.steel); can('oxygen', -0.1, 0.84, 0.76, M.steel);
    const run = (part, pts, r) => m.part(part, () => { for (let i = 1; i < pts.length; i++) { m.rod(pts[i - 1], pts[i], r, M.steel, { n: 14 }); m.ball({ at: pts[i], r, mat: M.steel }); } });
    run('oxygen', [[0.55, 0.0, 0.3], [0.7, -0.15, 0.42], [0.7, -1.2, 0.42], [0.3, -1.42, 0.2]], 0.05);
    m.part('pumps', () => { for (const s of [-1, 1]) m.rod([s * 0.24, -1.62, 0.12], [s * 0.24, -1.26, 0.12], 0.17, M.steel, { n: 28, bevel: 0.03 }); });
    m.part('burner', () => m.lathe({ line: smooth([[0.6, -2.56], [0.46, -2.2], [0.17, -1.92], [0.3, -1.8], [0.3, -1.66], [0.2, -1.6]], 22), n: 44, mat: M.steel }));
    m.part('cabin', () => { m.lathe({ line: [[0.8, 0.98], [0.8, 1.04]], n: 48, mat: M.steel }); m.box({ x: [-0.3, 0.3], y: [1.06, 1.2], z: [-0.2, 0.35], bevel: 0.04, r: 0.05, mat: M.steel }); m.box({ x: [-0.3, 0.3], y: [1.2, 1.95], z: [-0.28, -0.12], bevel: 0.05, r: 0.08, mat: M.steel }); });
    // Packed away in the nose: the folded cloth and its lines.
    m.part('chute', () => { m.lathe({ line: smooth([[0.5, 2.45], [0.56, 2.58], [0.48, 2.78], [0.4, 2.95], [0.26, 3.1], [0.02, 3.16]], 18), n: 40, mat: M.steel }); for (let i = 0; i < 4; i++) m.rod([-0.36 + i * 0.24, 2.46, 0.2], [-0.12 + i * 0.08, 2.14, 0.1], 0.018, M.worn, { n: 8 }); });
  });
}
export const views = {
  topics: ['rocket', 'rocket ship', 'spaceship'],
  whole: { says: 'A rocket flies all the way up into space.' },
  parts: {
    says: 'Fire shoots down out of the engine. That pushes the rocket up.',
    shows: [
      { name: 'Nose', hue: 'pink', of: [(s) => s.tag === 'nose'], at: upright([0.1, 3.0, 0.55]), tells: 'It is pointed, to cut through the air.' },
      { name: 'Windows', hue: 'cyan', of: ['windows'], at: upright([-0.02, 0.98, 1.0]), put: [110, 34], tells: 'They let the astronauts see out.' },
      { name: 'Body', hue: 'blue', of: ['body'], at: upright([-0.35, -0.5, 0.95]), put: [0, 44], tells: 'It is full of fuel.' },
      { name: 'Fins', hue: 'orange', of: ['fins'], at: upright([1.45, -1.75, 0.45]), tells: 'They keep the rocket flying straight.' },
      { name: 'Engine', hue: 'purple', of: ['engine'], at: upright([0.0, -2.2, 0.5]), tells: 'It is where the fire comes out.' },
      { name: 'Flame', hue: 'amber', of: ['flame'], at: upright([0, -3.6, 0.3]), tells: 'It pushes the rocket up.' },
    ],
  },
  inside: {
    says: 'Fuel and oxygen meet in the engine and burn. Hot gas shoots down, and the rocket goes up.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Parachute', hue: 'pink', of: ['chute'], at: upright([0.05, 2.75, 0.45]), tells: 'It opens to bring them down softly.' },
      { name: 'Seat', hue: 'blue', of: ['cabin'], at: upright([-0.12, 1.75, -0.1]), put: [2, 26], tells: 'It is where the astronaut sits.' },
      { name: 'Oxygen', hue: 'cyan', of: ['oxygen'], at: upright([-0.2, 0.4, 0.75]), tells: 'It helps the fuel burn.' },
      { name: 'Fuel', hue: 'amber', of: ['fuel'], at: upright([-0.2, -0.7, 0.72]), tells: 'It burns to make hot gas.' },
      { name: 'Pumps', hue: 'purple', of: ['pumps'], at: upright([0.24, -1.45, 0.29]), put: [106, 62], tells: 'They push the fuel down fast.' },
      { name: 'Engine', hue: 'orange', of: ['burner', 'flame'], at: upright([-0.1, -2.35, 0.5]), put: [92, 90], tells: 'It is where the fuel burns.' },
    ],
  },
};
