/** An exercise mat, half rolled up. Decimetres times five. */
import { Model, circle, rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh } from '../../kit/shapes.mjs';

export const view = { from: [-3.4, 4.6, 7.8], to: [0, 0.25, 0], fov: 24, size: 900 };
const top = { color: '#15906a', gloss: 0.12 }, under = paint('#0d5c44', 0.08);

export function build() {
  const m = new Model(), D = 0.78, T = 0.055, X0 = -1.75, XR = 1.0, turns = 3.2;
  // The mat lies flat from the left and then winds up in a spiral.
  const R = 0.36;
  const spiral = Array.from({ length: 121 }, (_, i) => { const u = i / 120, a = -Math.PI / 2 + u * turns * 2 * Math.PI, r = R - T - (R - T - 0.05) * u; return [XR + r * Math.cos(a), R + r * Math.sin(a)]; });
  const strip = (pts, mat, o) => mesh(m, pts.map(([x, y]) => [-1, -0.6, -0.2, 0.2, 0.6, 1].map(v => [x, y, v * D])), { mat, ring: false, ...o });
  m.part('mat', () => {
    m.ext({ pts: round(rect(X0, -D, XR, D), 0.06), axis: 'y', from: 0, to: T, bevel: 0.012, mat: top, tag: 'flat' });
    // Small ribs keep feet from slipping.
    for (let i = 1; i < 30; i++) { const x = X0 + (i / 30) * (XR - 0.3 - X0); m.paint({ p: [[x, T, -D + 0.05], [x, T, D - 0.05]], n: [0, 1, 0], mat: under, width: 0.012, opacity: 0.55 }); }
    strip(Array.from({ length: 41 }, (_, i) => { const a = -Math.PI / 2 + (i / 40) * 2 * Math.PI; return [XR + R * Math.cos(a), R + R * Math.sin(a)]; }), top, { over: 'flat', tag: 'roll' });
    m.ext({ pts: circle(R, 48, XR, R), from: D - 0.012, to: D, mat: under, over: ['flat', 'roll'], tag: 'end' });
    m.paint({ p: spiral.map(([x, y]) => [x, y, D]), n: [0, 0, 1], mat: paint('#04241a'), width: 0.02 });
    m.paint({ p: spiral.map(([x, y]) => { const d = Math.hypot(x - XR, y - R) || 1, q = (d + 0.03) / d; return [XR + (x - XR) * q, R + (y - R) * q, D]; }), n: [0, 0, 1], mat: paint('#2fc094'), width: 0.02 });
  });
  return m;
}
