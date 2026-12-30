/** A plaid kilt: a flat front, pleats at the sides, a belt and a pin. Decimetres divided by two. */
import { rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, tube } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-1.6, 2.2, 9.5], to: [0, -0.1, 0], fov: 22, size: 900 }, ground = false;
const steel = { color: '#c3c9d2', metal: 1, gloss: 0.85 };

export function build() {
  const m = new Laid(), N = 120, T = 0.95, B = -1.25;
  const R = (y) => 0.86 + 0.36 * ((T - y) / (T - B)), fold = (a) => { const f = Math.abs(Math.cos(a)); return f < 0.62 ? 0 : (f - 0.62) / 0.38; };
  const at2 = (a, y, k = 1) => { const p = 1 + 0.05 * fold(a) * ((T - y) / (T - B)) * (((a * 14) / Math.PI) % 1 - 0.5); return [R(y) * k * p * Math.cos(a), y, R(y) * k * p * 0.68 * Math.sin(a)]; };
  m.part('inside', () => mesh(m, [B + 0.02, B + 0.25].map(y => Array.from({ length: N }, (_, j) => at2((j / N) * 6.28318, y, 0.97))), { mat: paint('#3a0a0c', 0.03), both: true }));
  m.part('cloth', () => mesh(m, Array.from({ length: 14 }, (_, i) => Array.from({ length: N }, (_, j) => at2((j / N) * 6.28318, T - (i / 13) * (T - B)))), { mat: paint('#b01c22', 0.06) }));
  // Wide green bands cross both ways and are darker where they meet, with thin yellow lines between them.
  m.part('plaid', () => {
    const cols = Array.from({ length: 7 }, (_, i) => 0.15 + i * 0.47), rows = [0.32, -0.42, -1.16], w = 0.09, h = 0.14, green = paint('#125c3c', 0.05), navy = paint('#122a55', 0.05), yellow = paint('#f0c83c', 0.05);
    const cloth = (a0, a1, y0, y1, mat, I, J) => mesh(m, Array.from({ length: I }, (_, i) => Array.from({ length: J }, (_, j) => at2(a0 + ((a1 - a0) * j) / (J - 1), y0 + ((y1 - y0) * i) / (I - 1), 1.004))), { mat, ring: false, noShadow: true });
    for (const a of cols) cloth(a - w, a + w, T, B, green, 6, 3); for (const y of rows) cloth(0.02, 3.12, Math.min(T, y + h), Math.max(B, y - h), green, 2, 40);
    for (const y of rows) for (const a of cols) cloth(a - w, a + w, Math.min(T, y + h), Math.max(B, y - h), navy, 2, 3);
    for (const a of cols) cloth(a + 0.23, a + 0.248, T, B, yellow, 6, 2); for (const y of rows) cloth(0.02, 3.12, y + 0.38, y + 0.35, yellow, 2, 40);
  });
  m.part('edge', () => tube(m, Array.from({ length: 20 }, (_, i) => { const p = at2(0.95, T - (i / 19) * (T - B) * 0.995, 1.015); return p; }), 0.018, paint('#4a0c10', 0.05), { n: 8 }));
  m.part('belt', () => { mesh(m, [[0.99, 0.98], [1.03, 0.95], [1.045, 0.7], [1.01, 0.67]].map(([k, y]) => Array.from({ length: 96 }, (_, j) => { const a = (j / 96) * 6.28318; return [0.88 * k * Math.cos(a), y, 0.88 * k * 0.7 * Math.sin(a)]; })), { mat: paint('#241509', 0.5) }); const h = (r) => round(rect(-0.2 * r, 0.815 - 0.17 * r, 0.2 * r, 0.815 + 0.17 * r), 0.05); m.ext({ pts: h(1), holes: [h(0.6).reverse()], from: 0.62, to: 0.69, bevel: 0.02, mat: steel }); });
  m.part('pin', () => { const p = at2(1.12, -0.75, 1.03); m.rod([p[0], p[1] - 0.22, p[2]], [p[0], p[1] + 0.22, p[2]], 0.025, steel); m.ball({ at: [p[0], p[1] + 0.23, p[2]], r: 0.055, mat: steel }); });
  return m;
}
