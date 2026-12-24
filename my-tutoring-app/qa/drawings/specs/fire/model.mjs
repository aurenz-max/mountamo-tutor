/** A campfire. Decimetres times two. */
import { Model, add, circle, cross, dot, sub, unit } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, smooth, tube } from '../../kit/shapes.mjs';
import { ROCK, lump } from '../../kit/parts.mjs';

export const view = { from: [-1.4, 3.2, 9], to: [0, 1.02, 0], fov: 23, size: 900 };
const bark = { color: '#4d311a', gloss: 0.06 }, cut = paint('#b98a4e', 0.08);

export function build(t = 0) {
  const m = new Model(), w = 2 * Math.PI * t;
  m.part('stones', () => { for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * Math.PI + 0.1; lump(m, [1.3 * Math.cos(a), 0.14, 1.0 * Math.sin(a)], 0.25 + 0.03 * Math.sin(i * 5), i, ROCK, i * 31, { tag: Math.sin(a) > 0 ? 'near' : 'far', over: Math.sin(a) > 0 ? ['log', 'fire', 'end'] : undefined }); } });
  // Flames: each is a pointed shape that leans, stretches and settles in its own time.
  const flame = (x, z, r, h, k, c, g, q, tag, over) => { const s = 1 + 0.13 * Math.sin(w + q) + 0.06 * Math.sin(2 * w + q * 2), lean = 0.12 * Math.sin(w + q + 1.2); mesh(m, smooth([[0.35, 0], [0.85, 0.1], [1, 0.25], [0.78, 0.48], [0.4, 0.72], [0.14, 0.9], [0.001, 1]], 20).map(([a, b]) => Array.from({ length: 26 }, (_, j) => { const e = (j / 26) * 2 * Math.PI, y = b * h * s; return [x + a * r * k * Math.cos(e) + lean * b * b + 0.07 * h * Math.sin(b * 6 - w + q) * b, 0.12 + y, z + a * r * k * Math.sin(e)]; })), { mat: { color: c, glow: g, gloss: 0 }, noShadow: true, tag, over }); };
  m.part('fire', () => { const under = 'far';
    flame(-0.42, -0.1, 0.36, 1.25, 1, '#e8380a', 0.75, 0, 'fire', under); flame(0.45, -0.1, 0.36, 1.4, 1, '#e8380a', 0.75, 2, 'fire', under); flame(0, -0.05, 0.58, 2.05, 1, '#ee4a0c', 0.8, 4, 'fire', under);
    flame(-0.27, 0.12, 0.27, 0.95, 1, '#ff9410', 1, 1, 'mid', [under, 'fire']); flame(0.27, 0.12, 0.28, 1.05, 1, '#ff9410', 1, 3, 'mid', [under, 'fire']); flame(0, 0.15, 0.4, 1.45, 1, '#ff9c14', 1, 5, 'mid', [under, 'fire']);
    flame(0.01, 0.3, 0.25, 0.85, 1, '#ffe070', 1.3, 6, 'core', [under, 'fire', 'mid']);
  });
  m.part('logs', () => { const wood = (a, b, i) => { const d = unit(sub(b, a)); tube(m, [a, add(a, sub(b, a), 0.35), add(a, sub(b, a), 0.7), b], 0.17, bark, { n: 18, up: [0, 1, 0], ends: false, over: ['far', 'fire', 'mid', 'core'], tag: 'log' }); const u = unit(cross(d, [0, 1, 0])), v = cross(u, d), e = dot(d, sub(view.from, b)) > 0 ? [b, d] : [a, d.map(q => -q)]; m.keep({ faces: [{ kind: 'cap', holes: [], n: e[1], p: circle(0.17, 22).map(([p, q]) => add(add(add(e[0], u, p), v, q), e[1], 0.003)) }], mat: cut, over: ['log', 'far', 'fire', 'mid', 'core'], tag: 'end' }); for (const r of [0.05, 0.1]) m.paint({ p: circle(r, 18).map(([p, q]) => add(add(add(e[0], u, p), v, q), e[1], 0.003)), n: e[1], mat: paint('#7a5226'), width: 0.01 }); };
    wood([-0.95, 0.17, -0.2], [0.5, 0.2, 0.62]); wood([0.95, 0.18, -0.15], [-0.45, 0.24, 0.66]); });
  return m;
}
export const motion = { seconds: 1.8, frames: 18, build };

export const views = {
  topics: ['campfire', 'campfires', 'camp fire', 'a fire burns', 'fires burn'],
  whole: { says: 'A campfire is hot and bright. Stay back!' },
  parts: {
    says: 'Wood burns and makes flames. A ring of stones keeps the fire in.',
    shows: [
      { name: 'Flames', hue: 'orange', of: ['fire'], tells: 'They are hot, glowing gas.', at: [0.06, 0.9, 0.03] },
      { name: 'Logs', hue: 'amber', of: ['logs'], tells: 'They are the wood that burns.', at: [0.26, 0.24, 0.47] },
      { name: 'Stones', hue: 'purple', of: ['stones'], tells: 'They keep the fire in one place.', at: [-0.66, -0.15, -0.03] },
    ],
  },
};
