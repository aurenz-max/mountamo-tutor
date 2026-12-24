/** A woven basket with a handle. Decimetres. */
import { Model, circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, tube } from '../../kit/shapes.mjs';

export const view = { from: [-1.6, 3.4, 8], to: [0, 0.95, 0], fov: 24, size: 900 };
const cane = [{ color: '#a86f2c', gloss: 0.2 }, { color: '#8f5a20', gloss: 0.2 }], dark = paint('#3d240d', 0.05);

export function build() {
  const m = new Model(), rows = 9, K = 22, H = 1.05, R = (y) => 0.98 + 0.26 * (y / H), Z = 0.78;
  m.part('inside', () => { mesh(m, [0.02, 0.3, 0.6, 0.9, H].map(y => circle(R(y) * 0.95, 60).map(([x, z]) => [x, y, z * Z])), { mat: paint('#6b431a', 0.05), flip: true, tag: 'inside' }); mesh(m, [0.001, 0.5, 1].map(k => circle(R(0.1) * 0.94 * k, 60).map(([x, z]) => [x, 0.08, z * Z])), { mat: paint('#7d5122', 0.05), both: true, over: 'inside', tag: 'floor' }); });
  // Canes go over one stake and under the next; each row starts one stake on.
  m.part('back', () => { for (let i = 0; i <= 14; i++) { const a = Math.PI + (i / 14) * Math.PI; m.hose({ pts: [[R(0.1) * 0.93 * Math.cos(a), 0.1, R(0.1) * 0.93 * Math.sin(a) * Z], [R(H) * 0.93 * Math.cos(a), H, R(H) * 0.93 * Math.sin(a) * Z]], r: 0.025, mat: cane[1], over: 'inside', tag: 'inside2', noShadow: true }); } });
  m.part('weave', () => { mesh(m, [0, 0.3, 0.6, 0.9, H].map(y => circle(R(y) * 0.985, 60).map(([x, z]) => [x, y, z * Z])), { mat: dark, over: ['inside', 'inside2'], tag: 'wall' });
    for (let r = 0; r < rows; r++) { const y = 0.07 + (r / rows) * (H - 0.03), N = 90; tube(m, Array.from({ length: N + 1 }, (_, i) => { const a = -0.15 + (i / N) * (Math.PI + 0.3), w = R(y) + 0.035 * Math.cos((a / Math.PI) * K + r * Math.PI); return [w * Math.cos(a), y, w * Math.sin(a) * Z]; }), 0.062, cane[r % 2], { n: 8, up: [0, 1, 0], on: 'wall' }); }
    for (let i = 0; i <= K; i++) { const a = (i / K) * Math.PI; for (let r = 0; r < rows; r++) { if (Math.cos((a / Math.PI) * K + r * Math.PI) > 0) continue; const y = 0.07 + (r / rows) * (H - 0.03), w = R(y) + 0.045; m.hose({ pts: [[w * Math.cos(a), y - 0.055, w * Math.sin(a) * Z], [(w + 0.012) * Math.cos(a), y + 0.055, (w + 0.012) * Math.sin(a) * Z]], r: 0.03, mat: cane[0], on: 'wall', noShadow: true }); } } });
  const rope = (y, r, k, o) => { for (const s of [0, 1]) tube(m, Array.from({ length: 160 }, (_, i) => { const a = (i / 160) * 2 * Math.PI, q = a * k + s * Math.PI; return [(r + 0.04 * Math.cos(q)) * Math.cos(a), y + 0.04 * Math.sin(q), (r + 0.04 * Math.cos(q)) * Math.sin(a) * Z]; }), 0.05, cane[s], { n: 8, loop: true, up: [0, 1, 0], ...o }); };
  m.part('rim', () => rope(H + 0.03, R(H), 22, { over: ['wall', 'inside', 'inside2', 'floor'], tag: 'rim' }));
  m.part('handle', () => { for (const s of [0, 1]) tube(m, Array.from({ length: 90 }, (_, i) => { const u = i / 89, a = u * Math.PI, q = u * 34 + s * Math.PI, w = R(H) - 0.02; return [(w + 0.045 * Math.cos(q)) * Math.cos(a), H + 0.02 + (1.12 + 0.045 * Math.cos(q)) * Math.sin(a), 0.045 * Math.sin(q)]; }), 0.055, cane[s], { n: 8, over: ['inside', 'inside2', 'rim'] }); });
  return m;
}

export const views = {
  topics: ['woven basket', 'woven baskets', 'picnic basket', 'a basket', 'baskets'],
  whole: { says: 'A basket carries things.' },
  parts: {
    says: 'Thin sticks go over and under each other. That makes the basket strong.',
    shows: [
      { name: 'Handle', hue: 'pink', of: ['handle'], tells: 'It goes over the top for carrying.', at: [-1.04, 1.59, -0.17] },
      { name: 'Rim', hue: 'cyan', of: ['rim'], tells: 'It holds the edge together.', at: [0.08, 0.8, 0.1] },
      { name: 'Weave', hue: 'amber', of: ['weave', 'back', 'inside'], tells: 'It goes over, under, over, under.', at: [-0.08, 0.35, 0.45] },
    ],
  },
};
