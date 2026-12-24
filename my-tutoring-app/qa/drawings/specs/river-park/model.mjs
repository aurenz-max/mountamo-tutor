/** A green valley: a river runs from the mountains to the child. */
import { at, rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, mesh, linear } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-2.5, 6, 12], to: [0, 0.75, 0], fov: 26, size: 1000 };

export function build() {
  const m = new Laid(), grass = paint('#4a9a3a', 0.05), rock = linear('#6a7280'), snow = linear('#e6edf5'), foot = linear('#4c7a3c');
  m.part('grass', () => m.ext({ pts: round(rect(-3, -2.2, 3, 2.2), 0.35), axis: 'y', from: -0.3, to: 0, bevel: 0.08, mat: grass }));
  const river = [[-0.1, -1.3, 0.12], [0.45, -0.8, 0.2], [0.2, -0.2, 0.3], [-0.5, 0.35, 0.4], [-0.35, 1.0, 0.52], [0.35, 1.6, 0.66], [0.6, 2.18, 0.78]], L = smooth(river, 40), bank = (k) => [...L.map(([x, z, w]) => [x - w * k, -z]), ...[...L].reverse().map(([x, z, w]) => [x + w * k, -z])];
  m.part('river', () => { m.ext({ pts: bank(1.18), axis: 'y', from: 0, to: 0.02, mat: paint('#c9b27a', 0.05), noShadow: true }); m.ext({ pts: bank(1), axis: 'y', from: 0.02, to: 0.04, mat: { color: '#1f86c8', gloss: 0.8 }, noShadow: true }); for (const [i, o, n] of [[10, -0.3, 6], [18, 0.3, 7], [24, -0.4, 7], [30, 0.2, 7], [34, -0.4, 5]]) m.hose({ pts: L.slice(i, i + n).map(([x, z, w]) => [x + w * o, 0.06, z]), r: 0.03, mat: paint('#bfe4f6', 0.3), noShadow: true }); });
  const peak = (x, z, R, H, s) => m.move(at(x, 0, z), () => mesh(m, Array.from({ length: 26 }, (_, i) => { const u = i / 25; return Array.from({ length: 70 }, (_, j) => { const a = (j / 70) * 2 * Math.PI, q = Math.max(1e-3, R * (1 - u) ** 0.95 * (1 + 0.13 * Math.sin(3 * a + s) + 0.09 * Math.sin(7 * a + s * 2 + u * 3) + 0.05 * Math.sin(13 * a))); return [q * Math.cos(a), H * u, q * 0.6 * Math.sin(a)]; }); }), { mat: { color: '#6a7280', gloss: 0.05, skin: ([px, y, pz]) => { const a = Math.atan2(pz - z, px - x); return y > H * (0.66 + 0.09 * Math.sin(7 * a + s)) ? snow : y < 0.3 + 0.08 * Math.sin(8 * a) ? foot : rock; } } }));
  m.part('mountains', () => { peak(-1.7, -1.5, 1.2, 1.9, 1); peak(1.75, -1.5, 1.15, 1.6, 4); peak(0.1, -1.75, 1.2, 2.4, 2.6); });
  const pine = (x, z, k) => m.move(at(x, 0, z), () => { m.rod([0, 0, 0], [0, 0.3 * k, 0], 0.07 * k, paint('#6b4427')); for (const [y, r, h] of [[0.2, 0.42, 0.55], [0.5, 0.34, 0.5], [0.8, 0.25, 0.5]]) m.lathe({ line: [[r * k, y * k], [0.001, (y + h) * k]], n: 24, mat: paint('#1f6a34', 0.08) }); });
  m.part('trees', () => { for (const t of [[-2.4, -0.6, 0.85], [-1.6, -0.4, 0.75], [1.4, -0.5, 0.75], [2.3, -0.4, 0.9], [-2.2, 0.5, 1.1], [1.7, 0.45, 1.05], [2.5, 1.0, 1.15], [-1.55, 1.3, 1.2], [-2.5, 1.5, 1.0]]) pine(...t); });
  return m;
}
