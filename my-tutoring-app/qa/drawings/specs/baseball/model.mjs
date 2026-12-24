/** A baseball. */
import { round, turnX, turnY, add, sub, dot, cross, unit } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { oval } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 1, side: 1 }), ground = false;

export function build() {
  const m = new Laid(), R = 1.4, red = paint('#c8202c', 0.3), cam = unit(view.from);
  m.part('ball', () => oval(m, [0, 0, 0], [R, R, R], paint('#e9e7e1', 0.2), { n: 72, rows: 40 }));
  // The real seam: one line that winds round the ball twice.
  m.move(turnY(-64).multiply(turnX(22)), () => m.part('stitches', () => { const N = 108, on = (t) => { const a = 0.44; const v = [Math.cos(t) * a + (1 - a) * Math.cos(3 * t), Math.sin(t) * a - (1 - a) * Math.sin(3 * t), 2 * Math.sqrt(a * (1 - a)) * Math.sin(2 * t)]; return unit(v); };
    let run = []; const flush = () => { if (run.length > 1) m.hose({ pts: run, r: 0.018, mat: red, noShadow: true }); run = []; };
    for (let i = 0; i <= N * 2; i++) { const p = on((i / N) * Math.PI); if (dot(m.dir(p), cam) > 0.14) run.push(p.map(c => c * R)); else flush(); } flush();
    for (let i = 0; i < N; i++) { const t = (i / N) * 2 * Math.PI, p = on(t), q = unit(sub(on(t + 0.01), p)), s = cross(p, q); if (dot(m.dir(p), cam) < 0.16) continue; for (const k of [-1, 1]) m.hose({ pts: [p, unit(add(add(p, s, 0.1 * k), q, 0.05))].map(v => v.map(c => c * R * 1.003)), r: 0.022, mat: red, noShadow: true }); } }));
  return m;
}
