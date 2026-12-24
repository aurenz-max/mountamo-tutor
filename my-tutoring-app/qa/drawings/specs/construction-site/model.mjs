/** A tower crane and the frame of a building. Metres divided by eight. */
import { rect } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { along } from '../../kit/flesh.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-5, 4, 14], to: [0, 2.6, 0], fov: 26, size: 1000 };

export function build() {
  const m = new Laid(), yel = paint('#e8a812', 0.5), con = paint('#a9adb3', 0.08), dark = paint('#6e747d', 0.08), X = -1.35, Z = -0.3;
  m.part('ground', () => m.box({ x: [-2.3, 2.6], y: [-0.1, 0], z: [-1.2, 1.2], bevel: 0.03, mat: paint('#8a6a45', 0.05) }));
  const truss = (a, b, w, n, along) => { const P = (t, s, q) => along ? [a[0] + (b[0] - a[0]) * t, a[1] + s * w, a[2] + q * w] : [a[0] + s * w, a[1] + (b[1] - a[1]) * t, a[2] + q * w];
    for (const q of [-1, 1]) { for (const s of [-1, 1]) m.rod(P(0, s, q), P(1, s, q), 0.035, yel, { n: 8 }); for (let i = 0; i < n; i++) m.rod(P(i / n, i % 2 ? 1 : -1, q), P((i + 1) / n, i % 2 ? -1 : 1, q), 0.022, yel, { n: 6, noShadow: true }); }
    if (!along) for (let i = 0; i < n; i++) m.rod(P(i / n, -1, i % 2 ? 1 : -1), P((i + 1) / n, -1, i % 2 ? -1 : 1), 0.022, yel, { n: 6, noShadow: true }); };
  m.part('building', () => { for (let f = 0; f < 3; f++) { const y = f * 0.95; for (const z of [-0.85, 0.75]) for (const x of [0.1, 1.15, 2.2]) m.box({ x: [x - 0.08, x + 0.08], y: [y, y + 0.85], z: [z - 0.08, z + 0.08], mat: dark }); m.box({ x: [-0.1, 2.4], y: [y + 0.85, y + 0.95], z: [-1.05, 0.95], bevel: 0.02, mat: con }); } for (const x of [0.1, 1.15, 2.2]) for (const z of [-0.85, 0.75]) m.rod([x, 2.85, z], [x, 3.25, z], 0.035, paint('#a5542c', 0.2), { n: 8 }); });
  m.part('crane', () => {
    m.box({ x: [X - 0.42, X + 0.42], y: [0, 0.2], z: [Z - 0.42, Z + 0.42], bevel: 0.03, mat: con });
    truss([X, 0.2, Z], [X, 4.3, Z], 0.19, 10, false);
    m.box({ x: [X - 0.24, X + 0.24], y: [4.3, 4.42], z: [Z - 0.24, Z + 0.24], bevel: 0.02, mat: yel });
    for (const z of [-0.16, 0.16]) for (const x of [-0.16, 0.16]) m.rod([X + x, 4.42, Z + z], [X, 5.3, Z], 0.03, yel, { n: 8 });
    m.box({ x: [X - 1.15, X - 0.75], y: [4.2, 4.62], z: [Z - 0.2, Z + 0.2], bevel: 0.03, mat: con });
    truss([X - 1.15, 4.6, Z], [X + 3.7, 4.6, Z], 0.12, 20, true);
    m.rod([X, 5.28, Z], [X + 2.7, 4.72, Z], 0.018, M.steel, { n: 6 }); m.rod([X, 5.28, Z], [X - 1.0, 4.72, Z], 0.018, M.steel, { n: 6 });
    m.box({ x: [X + 0.22, X + 0.6], y: [4.05, 4.5], z: [Z + 0.05, Z + 0.4], bevel: 0.03, mat: yel }); m.marks([rect(X + 0.27, 4.2, X + 0.55, 4.43)], Z + 0.4, paint('#3b93c8', 0.9));
  });
  m.part('load', () => { const x = X + 2.55; for (const d of [-0.04, 0.04]) m.rod([x + d, 4.45, Z], [x + d, 3.95, Z], 0.012, M.steel, { n: 6 }); m.box({ x: [x - 0.08, x + 0.08], y: [3.8, 3.97], z: [Z - 0.05, Z + 0.05], bevel: 0.02, mat: yel }); for (const d of [-0.45, 0.45]) m.rod([x, 3.82, Z], [x + d, 3.58, Z], 0.012, M.steel, { n: 6 }); m.box({ x: [x - 0.7, x + 0.7], y: [3.45, 3.58], z: [Z - 0.09, Z + 0.09], bevel: 0.015, mat: paint('#b8402a', 0.3) }); });
  return m;
}
