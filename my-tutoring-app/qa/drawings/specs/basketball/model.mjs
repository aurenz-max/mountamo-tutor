/** A basketball. Decimetres. */
import { Model, at, dot, sub, turnY, unit } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mesh } from '../../kit/shapes.mjs';

export const view = { from: [-1.6, 2.6, 8.5], to: [0, 1.2, 0], fov: 22, size: 760 };
const skinO = linear('#c2560e'), pale = linear('#d56a1c'), black = paint('#17120f', 0.2);

export function build(t = 0) {
  const m = new Model(), R = 0.92, u = 2 * t - 1, high = 1.25 * (1 - u * u), flat = 1 - 0.04 * Math.max(0, 1 - high / 0.12), wide = 1 + (1 - flat) * 0.5;
  // It falls and rises as a thrown ball does, and squashes for a moment where it hits the floor.
  const put = ([x, y, z]) => [x * wide, R * flat + y * flat + high, z * wide], turn = turnY(20).multiply(at(0, 0, 0, 24)), k = new Model(), spin = (p) => { k.stack = [turn]; return k.point(p); };
  m.part('ball', () => mesh(m, Array.from({ length: 31 }, (_, i) => { const v = (i / 30) * Math.PI; return Array.from({ length: 52 }, (_, j) => { const a = (j / 52) * 2 * Math.PI; return put([R * Math.sin(v) * Math.cos(a), -R * Math.cos(v), R * Math.sin(v) * Math.sin(a)]); }); }), { mat: { color: '#c2560e', gloss: 0.22 }, tag: 'ball' }));
  m.part('lines', () => {
    const run = (f) => { let part = []; const out = () => { if (part.length > 1) m.hose({ pts: part, r: 0.02, mat: black, over: 'ball', noShadow: true }); part = []; }; for (let i = 0; i <= 64; i++) { const n = unit(spin(f((i / 64) * 2 * Math.PI))), p = put(n.map(q => q * R * 1.002)); if (dot(n, sub(view.from, [0, R, 0])) > R * 1.02) part.push(p); else out(); } out(); };
    run(a => [Math.cos(a), 0, Math.sin(a)]); run(a => [0, Math.cos(a), Math.sin(a)]);
    for (const s of [-1, 1]) run(a => { const x = s * (0.62 + 0.13 * Math.cos(2 * a)), r = Math.sqrt(1 - x * x); return [x, r * Math.cos(a), r * Math.sin(a)]; });
  });
  return m;
}
export const motion = { seconds: 1.1, frames: 20, build };
