/** A stone well with a tiled roof, a roller with a crank, and a bucket that comes up. Metres times two. */
import { at, circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, tube, turned, vessel } from '../../kit/shapes.mjs';
import { dice, through } from '../../kit/parts.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-3, 3.6, 11], to: [0.05, 1.75, 0], fov: 24, size: 950 };
const wood = paint('#8a5a2e', 0.15), dark = paint('#5f3a1b', 0.1), roof = paint('#a3301f', 0.2), stones = ['#8d939c', '#7a808a', '#a09c94', '#6d737d'].map(c => paint(c, 0.1)), rope = paint('#d0ad6e', 0.05), iron = { color: '#8b919c', metal: 0.8, gloss: 0.5 };

export function build(t) {
  const m = new Laid(), rnd = dice(9), R = 1.15, H = 1.25, up = t === undefined ? 0.75 : through(t, [[0, 0], [0.45, 1], [0.65, 1], [1, 0]]), yb = 0.75 + 0.95 * up, spin = up * 900;
  m.part('posts', () => { for (const s of [-1, 1]) m.box({ x: [s * 1.02 - 0.09, s * 1.02 + 0.09], y: [H - 0.3, 3.0], z: [-0.09, 0.09], bevel: 0.02, mat: wood }); });
  m.part('hole', () => { turned(m, [[0.86, 0.2], [0.86, H]], { n: 60, mat: paint('#2b3038', 0.05), flip: true }); });
  m.part('water', () => mesh(m, [0.001, 0.86].map(r => circle(r, 48).map(([x, z]) => [x, 0.55, z])), { mat: { color: '#2a78b8', gloss: 0.9 }, both: true, noShadow: true }));
  m.part('roller', () => { m.move(at(0, 2.42, 0), () => { for (const [a, b] of [[-1.1, -0.86], [0.86, 1.14], [1.14, 1.42]]) m.rod([a, 0, 0], [b, 0, 0], 0.04, iron); m.rod([-0.86, 0, 0], [0.86, 0, 0], 0.13, dark, { n: 24, bevel: 0.02 }); for (let i = 0; i < 7; i++) { const x = -0.2 + i * 0.065; m.hose({ pts: circle(0.155, 16).filter(([, z]) => z > -0.05).map(([y, z]) => [x, y, z]).sort((p, q) => q[1] - p[1]), r: 0.03, mat: rope }); } const a = (spin * Math.PI) / 180 - 0.6; m.rod([1.42, 0, 0], [1.42, 0.38 * Math.sin(a), 0.38 * Math.cos(a)], 0.04, iron); m.rod([1.38, 0.38 * Math.sin(a), 0.38 * Math.cos(a)], [1.72, 0.38 * Math.sin(a), 0.38 * Math.cos(a)], 0.06, wood); }); });
  m.part('bucket', () => m.move(at(0.02, yb, 0.16), () => { m.rod([0, 0.62, 0], [0, 2.4 - yb, 0], 0.025, rope); tube(m, Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (i / 12); return [0.33 * Math.cos(a), 0.3 + 0.34 * Math.sin(a), 0]; }), 0.022, iron, { n: 8 }); vessel(m, { out: [[0.001, -0.22], [0.25, -0.22], [0.35, 0.32]], inn: [[0.32, 0.32], [0.28, 0.15], [0.001, 0.15]], mat: wood, inside: { color: '#3b8fd0', gloss: 0.8 }, n: 40 }); for (const y of [-0.1, 0.2]) turned(m, [[0.275 + (y + 0.1) * 0.19 + 0.01, y - 0.035], [0.285 + (y + 0.1) * 0.19 + 0.01, y + 0.035]], { n: 40, mat: iron }); }));
  // Round rows of stones, each laid over the gaps of the row below.
  m.part('stones', () => { turned(m, [[R - 0.05, 0], [R - 0.05, H - 0.1]], { n: 60, mat: paint('#3a3f48', 0.05) }); for (let r = 0; r < 5; r++) { const n = 15, y0 = r * 0.225 + 0.02; for (let i = 0; i < n; i++) { const a0 = ((i + (r % 2) * 0.5 + 0.05) / n) * 6.2832, a1 = a0 + (0.9 / n) * 6.2832, am = (a0 + a1) / 2; if (Math.sin(am) < -0.1) continue; const b = 0.03 * rnd(); mesh(m, Array.from({ length: 6 }, (_, p) => { const v = p / 5; return Array.from({ length: 8 }, (_, q) => { const u = q / 7, a = a0 + (a1 - a0) * u, g = Math.sqrt(Math.max(0, (1 - Math.abs(2 * u - 1) ** 5) * (1 - Math.abs(2 * v - 1) ** 4))), rr = R - 0.05 + (0.1 + b) * g; return [rr * Math.cos(a), y0 + 0.21 * v, rr * Math.sin(a)]; }); }), { mat: stones[Math.floor(rnd() * 4)], ring: false }); } } });
  m.part('rim', () => { const o = Array.from({ length: 72 }, (_, i) => i); mesh(m, [[0.86, H - 0.1], [0.86, H], [0.9, H + 0.03], [1.2, H + 0.03], [1.25, H - 0.01], [1.25, H - 0.09], [1.2, H - 0.12]].map(([r, y]) => o.map(j => [r * Math.cos((j / 72) * 6.2832), y, r * Math.sin((j / 72) * 6.2832)])), { mat: stones[2] }); });
  return top(m, wood, roof, dark, yb);
}
/** The roof on its posts, and the front half of the bucket's rope is behind it. */
function top(m, wood, roof, dark) {
  const deg = 36;
  m.part('roof', () => { m.ext({ pts: [[-1.02, 0], [1.02, 0], [0, 0.74]].map(([x, y]) => [x, y + 2.95]), from: -0.06, to: 0.06, bevel: 0.015, mat: wood }); for (const s of [1, -1]) m.move(at(0, 3.75, 0, s > 0 ? -deg : deg), () => { const x = s > 0 ? [0, 1.62] : [-1.62, 0]; m.box({ x, y: [0, 0.11], z: [-0.95, 0.95], bevel: 0.025, mat: roof }); for (let i = 1; i < 6; i++) m.paint({ p: [[s * i * 0.27, 0.11, -0.94], [s * i * 0.27, 0.11, 0.94]], n: [0, 1, 0], mat: paint('#54150c'), width: 0.03, opacity: 0.8 }); for (let i = 0; i < 6; i++) for (let z = -0.8 + (i % 2) * 0.16; z < 0.94; z += 0.32) m.paint({ p: [[s * i * 0.27, 0.11, z], [s * (i + 1) * 0.27, 0.11, z]], n: [0, 1, 0], mat: paint('#54150c'), width: 0.02, opacity: 0.6 }); }); });
  return m;
}
export const motion = { seconds: 5, frames: 40, build };
