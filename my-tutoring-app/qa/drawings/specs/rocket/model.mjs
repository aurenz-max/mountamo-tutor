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
