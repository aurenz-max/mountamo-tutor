/** A wooden house on posts over water, with a straw roof and a ladder. Metres. */
import { at, circle, rect } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { dice } from '../../kit/parts.mjs';
import { Laid, ellipse } from '../../kit/laid.mjs';

export const view = { from: [-6.6, 4.6, 13], to: [0, 1.95, 0], fov: 25, size: 1000 };
const wood = paint('#9a6535', 0.12), pale = paint('#c08a50', 0.1), line = paint('#5f3a1b'), post = paint('#7a4d28', 0.12), straw = paint('#c79a45', 0.05), thatch = paint('#8a6322'), water = paint('#1c6fae', 0.9), night = paint('#1a2431', 0.4);

export function build() {
  const m = new Laid(), W = 1.6, D = 1.15, B = 1.45, H = 2.85, P = 4.15, L = Math.hypot(W, P - H), deg = (Math.atan2(P - H, W) * 180) / Math.PI, rnd = dice(4);
  m.part('water', () => { m.ext({ pts: ellipse(0, 0.1, 2.9, 2.2, 72), axis: 'y', from: -0.1, to: 0, bevel: 0.04, mat: water, crease: 60 }); for (const [x, z, l] of [[-1.9, 0.9, 0.5], [1.4, 1.5, 0.55], [-0.6, 1.95, 0.5], [2.0, 0.3, 0.4], [-2.2, -0.2, 0.35], [0.1, 0.4, 0.4]]) m.paint({ p: Array.from({ length: 9 }, (_, i) => [x + (i / 8 - 0.5) * 2 * l, 0, z + 0.05 * Math.sin(i * 1.5)]), n: [0, 1, 0], mat: paint('#9fd6f2'), width: 0.045, curve: true }); });
  m.part('legs', () => { for (const z of [-1.0, 1.0]) { for (const x of [-1.6, 0, 1.6]) { m.rod([x, 0, z], [x, B - 0.06, z], 0.085, post); m.paint({ p: circle(0.17, 20).map(([a, b]) => [x + a, 0, z + b * 0.6]), n: [0, 1, 0], mat: paint('#bfe4f6'), width: 0.03 }, m.solids.find(s => s.part === 'water')); } if (z > 0) for (const [a, b] of [[-1.6, 0], [0, 1.6]]) m.rod([a, 0.35, z], [b, B - 0.15, z], 0.04, post); } });
  m.part('floor', () => { m.box({ x: [-2.05, 2.05], y: [B - 0.06, B + 0.08], z: [-1.4, 1.75], bevel: 0.02, mat: pale }); for (let x = -1.8; x < 2; x += 0.3) m.paint({ p: [[x, B + 0.08, -1.4], [x, B + 0.08, 1.75]], n: [0, 1, 0], mat: line, width: 0.02, opacity: 0.6 }); });
  m.part('walls', () => { m.ext({ pts: [[-W, B + 0.08], [W, B + 0.08], [W, H], [0, P], [-W, H]], from: -D, to: D, mat: wood }); for (let x = -W + 0.2; x < W; x += 0.2) m.lines([[[x, B + 0.1], [x, H + (P - H) * (1 - Math.abs(x) / W) - 0.02]]], D, 0.02, line); for (let z = -D + 0.2; z < D; z += 0.2) m.paint({ p: [[-W, B + 0.1, z], [-W, H, z]], n: [-1, 0, 0], mat: line, width: 0.02 }); m.paint({ p: [[-W, 1.98, -0.35], [-W, 1.98, 0.35], [-W, 2.5, 0.35], [-W, 2.5, -0.35]], n: [-1, 0, 0], mat: night }); });
  m.part('door', () => { m.ext({ pts: rect(-0.36, B + 0.08, 0.36, 2.78), from: D, to: D + 0.05, bevel: 0.015, mat: post }); m.marks([rect(-0.28, B + 0.1, 0.28, 2.7)], D + 0.05, night); });
  m.part('windows', () => { for (const s of [-1, 1]) { const x = s * 0.98; m.ext({ pts: rect(x - 0.3, 1.98, x + 0.3, 2.56), from: D, to: D + 0.05, bevel: 0.015, mat: post }); m.marks([rect(x - 0.22, 2.06, x + 0.22, 2.48)], D + 0.05, night); m.lines([[[x, 2.06], [x, 2.48]]], D + 0.05, 0.03, post); } });
  // Straw lies down the slope in uneven rows.
  m.part('roof', () => { for (const s of [1, -1]) m.move(at(0, P + 0.02, 0, s > 0 ? -deg : deg), () => { const E = L + 0.5; m.box({ x: s > 0 ? [0, E] : [-E, 0], y: [0, 0.24], z: [-D - 0.35, D + 0.45], bevel: 0.07, mat: straw });
    for (let k = 0; k < 5; k++) for (let i = 0; i < 40; i++) { const z = -D - 0.3 + rnd() * (2 * D + 0.7), x = (k + rnd() * 0.5) * (E / 5.2); m.paint({ p: [[s * x, 0.24, z], [s * Math.min(E - 0.08, x + 0.25 + 0.2 * rnd()), 0.24, z + 0.03 * (rnd() - 0.5)]], n: [0, 1, 0], mat: thatch, width: 0.02, opacity: 0.75 }); }
    for (let i = 0; i < 14; i++) m.paint({ p: [[s * (i + 0.5) * (E / 14), 0.06, D + 0.45], [s * (i + 0.8) * (E / 14), 0.2, D + 0.45]], n: [0, 0, 1], mat: thatch, width: 0.03, opacity: 0.7 }); }); m.box({ x: [-0.17, 0.17], y: [P + 0.22, P + 0.36], z: [-D - 0.38, D + 0.48], bevel: 0.05, mat: thatch }); });
  m.part('ladder', () => { const a = [0, 0.02, 2.5], b = [0, B + 0.1, 1.78], p = (u, s) => [s * 0.24, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; for (const s of [-1, 1]) m.rod(p(0, s), p(1.2, s), 0.045, pale); for (let i = 1; i < 7; i++) m.rod(p(i / 6.4, -1.15), p(i / 6.4, 1.15), 0.034, pale); });
  return m;
}
