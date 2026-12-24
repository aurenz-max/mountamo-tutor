/** An open pea pod. Centimetres divided by 1.5. */
import { Model, rad, turnY } from '../../kit/solids.mjs';
import { mesh, oval, smooth, tube } from '../../kit/shapes.mjs';

export const view = { from: [-1.0, 4.2, 7.4], to: [0, 0.3, 0], fov: 24, size: 950 };
const pod = { color: '#4c9226', gloss: 0.35 }, inside = { color: '#a4c860', gloss: 0.25 }, pea = { color: '#5fae2a', gloss: 0.6 };

export function build() {
  const m = new Model(), L = 2.3, w = (u) => 0.46 * Math.max(0, 1 - Math.abs(u) ** 2.6) ** 0.7 + 0.012, bend = (x) => 0.12 * x * x * 0.5;
  // The pod is a long boat: its back wall, the peas, then its front wall.
  const wall = (a0, a1, k, o) => mesh(m, Array.from({ length: 57 }, (_, i) => { const u = (i / 56) * 2 - 1, x = u * L, W = w(u) * k; return Array.from({ length: 15 }, (_, j) => { const a = rad(a0 + ((a1 - a0) * j) / 14); return [x, 0.46 + bend(x) + W * 0.98 * Math.sin(a), W * 1.12 * Math.cos(a)]; }); }), { ring: false, ...o });
  m.move(turnY(14), () => {
    m.part('pod', () => { wall(150, 280, 1, { mat: pod, tag: 'back' }); wall(155, 385, 0.95, { mat: inside, over: 'back', tag: 'inside' }); });
    const o = ['back', 'inside'], N = 6;
    m.part('peas', () => { for (let i = 0; i < N; i++) { const u = (i - (N - 1) / 2) / (N / 2 + 0.55), x = u * L * 0.98, r = 0.36 * (1 - 0.32 * u * u); oval(m, [x, 0.52 + bend(x), 0], [r, r, r], pea, { n: 34, rows: 18, over: [...o, ...(i ? [`p${i - 1}`] : [])], tag: `p${i}` }); } });
    const all = [...o, ...Array.from({ length: N }, (_, i) => `p${i}`)];
    m.part('pod', () => { wall(268, 372, 1.02, { mat: pod, over: all, tag: 'front' }); for (const [a, ov] of [[12, [...all, 'front']], [152, o]]) tube(m, Array.from({ length: 57 }, (_, i) => { const u = (i / 56) * 2 - 1, x = u * L, W = w(u) * 1.01; return [x, 0.46 + bend(x) + W * 0.98 * Math.sin(rad(a)), W * 1.12 * Math.cos(rad(a))]; }), 0.026, { color: '#6fb038', gloss: 0.3 }, { n: 8, up: [0, 1, 0], over: ov, tag: a > 90 ? 'rimback' : 'rim' }); });
    m.solids.filter(s => /^p\d/.test(s.tag || '')).forEach(s => s.over.push('rimback'));
    m.part('stalk', () => { const y = 0.46 + bend(L); tube(m, smooth([[L - 0.1, y - 0.02, 0], [L + 0.2, y + 0.06, 0], [L + 0.45, y + 0.24, 0]], 12), 0.055, pod, { n: 14, over: [...all, 'front', 'rim'], tag: 'stem' }); for (const a of [40, 160, 280]) { const c = Math.cos(rad(a)), s = Math.sin(rad(a)); mesh(m, Array.from({ length: 8 }, (_, i) => { const u = i / 7, b = 0.075 * Math.sin(Math.PI * (0.2 + 0.8 * u)) + 0.002; return [-1, 0, 1].map(v => [L + 0.12 - 0.42 * u, y + 0.02 + (0.06 + 0.13 * u) * c - v * b * s, (0.06 + 0.13 * u) * s + v * b * c]); }), { mat: { color: '#5fa030', gloss: 0.3 }, ring: false, over: [...all, 'front', 'rim', 'stem'] }); } });
  });
  return m;
}
export { views } from './views.mjs';
