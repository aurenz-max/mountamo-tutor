/** A tennis ball. */
import { turnX, turnY, add, sub, dot, cross, unit } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, oval, linear, mix } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 1, side: 1 }), ground = false;

export function build() {
  const m = new Laid(), R = 1.4, cam = unit(view.from), g = linear('#b7d021'), d = linear('#94ad14');
  m.part('ball', () => oval(m, [0, 0, 0], [R, R, R], { color: '#b7d021', gloss: 0.06, skin: ([x, y, z]) => mix(g, d, 0.4 + 0.4 * Math.sin(x * 41 + y * 13) * Math.sin(y * 37 + z * 19)) }, { n: 72, rows: 40 }));
  m.move(turnY(-60).multiply(turnX(28)), () => m.part('line', () => { const N = 200, on = (t) => { const a = 0.44; return unit([Math.cos(t) * a + (1 - a) * Math.cos(3 * t), Math.sin(t) * a - (1 - a) * Math.sin(3 * t), 2 * Math.sqrt(a * (1 - a)) * Math.sin(2 * t)]); }; const vis = Array.from({ length: N }, (_, i) => dot(m.dir(on((i / N) * 2 * Math.PI)), cam) > 0.02), start = vis.findIndex((v, i) => v && !vis[(i + N - 1) % N]); let run = []; const flush = () => { if (run.length > 1) mesh(m, run.map(({ p, s }) => [-1, 0, 1].map(k => unit(add(p, s, k * 0.042)).map(c => c * R * 1.004))), { mat: paint('#f0f2ea', 0.2), ring: false, noShadow: true }); run = []; };
    for (let k = 0; k <= N; k++) { const i = (start + k) % N, t = (i / N) * 2 * Math.PI, p = on(t), q = unit(sub(on(t + 0.01), p)); if (vis[i] && k < N) run.push({ p, s: cross(p, q) }); else flush(); } }));
  return m;
}
