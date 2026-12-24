/** A stadium: rows of seats round a playing field. */
import { circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-4, 8.2, 11], to: [0, 0.35, 0], fov: 26, size: 1000 };

export function build() {
  const m = new Laid(), wall = paint('#c3ccd8', 0.25), N = 96, el = (rx, y, k = 0.68) => Array.from({ length: N }, (_, j) => { const a = (j / N) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); return [rx * Math.sign(c) * Math.abs(c) ** 0.85, y, (rx * k + 0.15) * Math.sign(s) * Math.abs(s) ** 0.85]; });
  const seat = ['#2566b8', '#c8303a', '#2566b8', '#d8dee6', '#2566b8'].map(c => paint(c, 0.15));
  m.part('field', () => { m.ext({ pts: el(1.72, 0).map(([x, , z]) => [x, -z]), axis: 'y', from: 0, to: 0.06, mat: paint('#8a5a36', 0.05), crease: 60 }); const g = (x0, z0, x1, z1, mat, y = 0.07) => m.keep({ faces: [{ kind: 'cap', holes: [], n: [0, 1, 0], p: [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]] }], mat, noShadow: true }); for (let i = 0; i < 8; i++) g(-1.3 + i * 0.325, -0.8, -1.3 + (i + 1) * 0.325, 0.8, paint(i % 2 ? '#2f9a3c' : '#3fae48', 0.05));
    const l = (pts) => m.hose({ pts: pts.map(([x, z]) => [x, 0.08, z]), r: 0.018, mat: paint('#f2f5f7'), noShadow: true }); l([[-1.22, -0.72], [1.22, -0.72], [1.22, 0.72], [-1.22, 0.72], [-1.22, -0.72]]); l([[0, -0.72], [0, 0.72]]); l([...circle(0.25, 30), [0.25, 0]]); for (const s of [-1, 1]) l([[s * 1.22, -0.36], [s * 0.88, -0.36], [s * 0.88, 0.36], [s * 1.22, 0.36]]); });
  m.part('seats', () => { for (let i = 0; i < 5; i++) { const r = 1.76 + i * 0.24, y = 0.1 + i * 0.2; mesh(m, [el(r, y), el(r, y + 0.13), el(r + 0.24, y + 0.2)], { mat: seat[i], flip: true, both: true, crease: 1 }); } });
  m.part('stairs', () => { for (let k = 0; k < 16; k++) { const j = Math.round((k / 16) * N) % N; if (Math.sin((j / N) * 2 * Math.PI) < 0.75) m.hose({ pts: [0, 1, 2, 3, 4, 5].map(i => { const p = el(1.76 + i * 0.24, 0.16 + i * 0.2)[j]; return p; }), r: 0.03, mat: paint('#eef1f5', 0.1), noShadow: true }); } });
  m.part('wall', () => { mesh(m, [el(3.02, 1.12), el(3.12, 1.12), el(3.05, 0.6), el(2.9, 0)], { mat: wall }); for (let j = 0; j < N; j += 4) { const a = el(3.07, 0.92)[j], b = el(2.95, 0.15)[j]; if (a[2] > -0.6 || a[0] < -2.2) m.hose({ pts: [a, b], r: 0.045, mat: paint('#5d7da4', 0.3), noShadow: true }); } });
  m.part('lamps', () => { for (const [x, z] of [[-2.6, -1.6], [2.6, -1.6]]) { m.rod([x, 0.8, z], [x, 2.4, z], 0.05, paint('#7f8ca0', 0.5)); m.box({ x: [x - 0.36, x + 0.36], y: [2.3, 2.75], z: [z - 0.05, z + 0.05], bevel: 0.02, mat: paint('#4c596e', 0.3) }); m.marks([0, 1, 2].flatMap(i => [0, 1].map(k => circle(0.085, 16, x - 0.23 + i * 0.23, 2.42 + k * 0.21))), z + 0.05, { color: '#fff2b8', glow: 1, gloss: 0 }); } });
  return m;
}
