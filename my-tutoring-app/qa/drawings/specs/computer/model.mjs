/** An open laptop computer. Decimetres. */
import { Model, at, circle, rect, round, turnX } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';

export const view = { from: [-2.0, 3.4, 7.8], to: [0, 0.78, -0.1], fov: 25, size: 900 };
const shell = paint('#8f9aa8', 0.6), dark = paint('#1c222c', 0.4), key = paint('#2b323e', 0.35);

export function build() {
  const m = new Model(), W = 1.65, D = 1.1, H = 0.12;
  m.part('screen', () => m.move(at(0, H, -D + 0.05).multiply(turnX(-14)), () => {
    m.box({ x: [-W, W], y: [0, 2.05], z: [-0.09, 0], r: 0.09, bevel: 0.02, mat: shell, tag: 'lid' });
    const on = (p, mat, width) => m.paint({ p: p.map(q => [...q, 0]), n: [0, 0, 1], mat, width }), lit = (color) => ({ color, glow: 0.75, gloss: 0 });
    on(round(rect(-W + 0.04, 0.05, W - 0.04, 2.01), 0.07), dark); const x = W - 0.14, y0 = 0.2, y1 = 1.88; on(rect(-x, y0, x, y1), lit('#3f9fe0'));
    // The picture on the screen: a hill, the sun and a cloud.
    on([[-x, y0], [x, y0], [x, 0.72], ...Array.from({ length: 25 }, (_, i) => { const u = i / 24; return [x - 2 * x * u, 0.72 + 0.22 * Math.sin(u * 5.2 + 0.4) + 0.1 * u]; })], lit('#46a83e')); on([[-x, y0], [x, y0], ...Array.from({ length: 25 }, (_, i) => { const u = i / 24; return [x - 2 * x * u, 0.42 + 0.16 * Math.sin(u * 4 + 2.6)]; })], lit('#2f8a34'));
    on(circle(0.2, 32, 0.9, 1.5), lit('#ffd23c')); for (const [a, b, r] of [[-0.85, 1.42, 0.13], [-0.66, 1.5, 0.18], [-0.45, 1.42, 0.14]]) on(circle(r, 26, a, b), lit('#ffffff')); on(rect(-0.86, 1.29, -0.44, 1.42), lit('#ffffff'));
    on(circle(0.018, 12, 0, 1.945), paint('#4a5566', 0.4));
  }));
  m.part('base', () => { m.box({ x: [-W, W], y: [0.02, H], z: [-D, D], r: 0.09, bevel: 0.03, mat: shell, over: 'lid', tag: 'base' }); const on = (x0, z0, x1, z1, mat) => m.paint({ p: round(rect(x0, -z1, x1, -z0), 0.02).map(([x, z]) => [x, H, -z]), n: [0, 1, 0], mat }); on(-W + 0.18, -D + 0.22, W - 0.18, 0.28, dark); on(-0.46, 0.4, 0.46, D - 0.12, paint('#7a8594', 0.5)); });
  m.part('keys', () => { const top = -D + 0.26, h = 0.2, k = 0.232; for (let r = 0; r < 5; r++) for (let c = 0; c < 12; c++) { if (r === 4 && c > 3 && c < 8) continue; const x = -W + 0.24 + c * k + 0.01, z = top + r * h + 0.01; m.box({ x: [x, x + k - 0.035], y: [H, H + 0.035], z: [z, z + h - 0.035], bevel: 0.012, mat: key, over: ['base', 'lid'], tag: 'key', noShadow: true }); } m.box({ x: [-W + 0.24 + 4 * k, -W + 0.24 + 8 * k - 0.025], y: [H, H + 0.035], z: [top + 4 * h + 0.01, top + 5 * h - 0.025], bevel: 0.012, mat: key, over: ['base', 'lid'], noShadow: true }); });
  return m;
}
