/** A blue baseball cap with a red bill. Decimetres. */
import { Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mesh, mix, smooth, tube } from '../../kit/shapes.mjs';

export const view = { from: [-4.4, 3.0, 6.4], to: [-0.25, 0.55, 0.1], fov: 25, size: 1000 };

export function build() {
  const m = new Model(), N = 72;
  const dome = smooth([[1.0, 0.1], [1.02, 0.35], [0.97, 0.58], [0.84, 0.84], [0.6, 1.02], [0.3, 1.11], [0.001, 1.13]], 36);
  m.part('bill', () => {
    // It grows from the front third of the band, dips at the sides and curves over the eyes.
    const grid = Array.from({ length: 21 }, (_, i) => Array.from({ length: 41 }, (_, j) => { const v = i / 20, a = Math.PI + (j / 40 - 0.5) * 1.6, s = Math.sin(a), out = 1.0 + v * 0.98 * Math.max(0, Math.cos((j / 40 - 0.5) * Math.PI)) ** 0.75; return [out * Math.cos(a) * 1.08, 0.2 - 0.3 * s * s * v + 0.05 * Math.sin(v * Math.PI) - 0.05 * v, (1 + (out - 1) * 0.42) * s * 0.95]; }));
    mesh(m, grid, { mat: { color: '#b5121f', gloss: 0.3, skin: (p) => { const r = Math.hypot(p[0], p[2]); return mix(linear('#b5121f'), linear('#6d0a12'), Math.sin(r * 42) > 0.86 ? 0.5 : 0); } }, ring: false, tag: 'bill' });
    const edge = grid[20].map(([x, y, z]) => [x, y, z]); tube(m, edge, 0.022, paint('#b5121f', 0.3), { up: [0, 1, 0], n: 10, over: 'bill' });
  });
  m.part('cap', () => mesh(m, dome.map(([r, y]) => Array.from({ length: N }, (_, j) => { const a = (j / N) * 2 * Math.PI; return [Math.max(1e-4, r) * Math.cos(a) * 1.08, y, Math.max(1e-4, r) * Math.sin(a) * 0.95]; })), { mat: { color: '#1252ac', gloss: 0.25 }, over: 'bill', tag: 'cap' }));
  // Six panels, sewn together from the button down, each with an eyelet.
  m.part('seams', () => { for (let i = 0; i < 6; i++) {
    const a = Math.PI * (i / 3 + 1 / 6 + 0.5 / 3), on = (r, y, b, k = 1.006) => [r * k * Math.cos(b) * 1.08, y * k, r * k * Math.sin(b) * 0.95];
    const seen = ([x, y, z]) => (x / 1.17) * -4.4 + y * 2 + (z / 0.9) * 6.4 > 0.4; // the side the child sees
    const line = dome.map(([r, y]) => on(r, y, a)).filter(seen), [r, y] = dome[21], eye = on(r, y, a + Math.PI / 6, 0.985);
    if (line.length > 6) m.hose({ pts: line.filter((_, k) => k % 3 === 0 || k === line.length - 1), r: 0.012, mat: paint('#0a2f69', 0.2), over: 'cap' });
    if (seen(eye)) m.ball({ at: eye, r: 0.032, mat: paint('#0a2550', 0.3), over: 'cap' });
  } });
  m.part('button', () => m.ball({ at: [0, 1.14, 0], r: 0.08, mat: paint('#b5121f', 0.35), over: 'cap' }));
  return m;
}

export const views = {
  topics: ['baseball cap', 'baseball caps', 'a cap'],
  whole: { says: 'A cap keeps the sun out of your eyes.' },
  parts: {
    says: 'The bill makes shade for your eyes. The panels are sewn into a round top.',
    shows: [
      { name: 'Button', hue: 'pink', of: ['button'], tells: 'It covers where the panels meet.', at: [-0.01, 1.2, -0.03] },
      { name: 'Panels', hue: 'blue', of: ['cap', 'seams'], tells: 'They are sewn together to make it round.', at: [-0.18, 0.56, 0.3] },
      { name: 'Bill', hue: 'amber', of: ['bill'], tells: 'It shades your eyes.', at: [-1.42, 0.11, -0.01] },
    ],
  },
};
