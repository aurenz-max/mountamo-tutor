/** A snow house: rings of blocks that lean in to a round roof, and an entrance tunnel. Metres. */
import { sub, add, cross, unit, circle, Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, mesh, cushion, turned } from '../../kit/shapes.mjs';

export const view = { from: [-2.6, 2.8, 9.4], to: [-0.1, 0.75, 0.3], fov: 25, size: 950 };
const snow = { color: '#d3dcea', gloss: 0.12 }, shade = { color: '#c4cfe0', gloss: 0.12 }, dark = paint('#16233a', 0.05), R = 1.6;
const spot = (a, v, r = R) => [r * Math.cos(v) * Math.cos(a), r * Math.sin(v), r * Math.cos(v) * Math.sin(a)];

export function build() {
  const m = new Model(), rows = 7;
  m.part('ground', () => m.ext({ pts: circle(1, 64).map(([x, y]) => [x * 2.4, y * 2.2 - 0.3]), axis: 'y', from: -0.08, to: 0, bevel: 0.04, mat: { color: '#e4ebf5', gloss: 0.1 }, tag: 'ground' }));
  m.part('dome', () => { m.part('core', () => mesh(m, Array.from({ length: 20 }, (_, i) => Array.from({ length: 64 }, (_, j) => spot((j / 64) * 2 * Math.PI, (i / 19.02) * (Math.PI / 2), R * 0.97))), { mat: shade, over: 'ground', tag: 'core' }));
    for (let r = 0; r < rows; r++) { const v0 = (r / rows) * 1.42, v1 = ((r + 1) / rows) * 1.42, n = Math.max(5, Math.round(19 * Math.cos(v0 + 0.08))); for (let k = 0; k < n; k++) { const a0 = ((k + (r % 2) / 2) / n) * 2 * Math.PI, a1 = a0 + (2 * Math.PI) / n, g = 0.014 / Math.max(0.2, Math.cos(v0)), mid = (a0 + a1) / 2; if (Math.sin(mid) < -0.35 && r < 5) continue; mesh(m, Array.from({ length: 4 }, (_, i) => Array.from({ length: 6 }, (_, j) => spot(a0 + g + ((a1 - a0 - 2 * g) * j) / 5, v0 + 0.012 + ((v1 - v0 - 0.024) * i) / 3))), { mat: (k * 7 + r * 3) % 3 ? snow : shade, ring: false, both: false, flip: true, over: ['core', 'ground'], tag: 'block' }); } }
    turned(m, [[0.26, R * 0.985], [0.2, R * 1.004], [0.001, R * 1.012]], { n: 24, mat: snow, over: ['core', 'block', 'ground'], tag: 'block' }); });
  const arch = (r, z) => Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * Math.PI; return [r * Math.cos(a), r * 1.15 * Math.sin(a), z]; });
  m.part('tunnel', () => { const o = ['core', 'block', 'ground']; for (let i = 0; i < 3; i++) mesh(m, [1.3 + i * 0.32, 1.6 + i * 0.32].map(z => arch(0.62, z)), { mat: i % 2 ? shade : snow, ring: false, over: [...o, ...Array.from({ length: i }, (_, k) => `t${k}`)], tag: `t${i}` });
    const z = 2.24, a = arch(0.62, z).map(p => p.slice(0, 2)), b = arch(0.42, z).map(p => p.slice(0, 2)); m.ext({ pts: [...a, ...b.slice().reverse()], from: z - 0.06, to: z, bevel: 0.02, mat: snow, over: [...o, 't0', 't1', 't2'], tag: 'lip' }); });
  m.part('door', () => m.keep({ faces: [{ kind: 'cap', holes: [], n: [0, 0, 1], p: arch(0.43, 2.2) }], mat: dark, over: ['t0', 't1', 't2', 'core', 'block', 'ground'], tag: 'hole', noShadow: true }));
  m.solids.find(s => s.tag === 'lip').over.push('hole');
  return m;
}
/** Warm air rises and stays round the sleeping bench. Cold air is heavier, so it sinks and runs out by the low tunnel. */
function inside(m) {
  const pale = paint('#c3ccd8', 0.2);
  m.part('bench', () => m.ext({ pts: [...Array.from({ length: 25 }, (_, i) => { const a = Math.PI * (i / 24); return [1.42 * Math.cos(a), 1.42 * Math.sin(a)]; }), [-1.42, -0.1], [1.42, -0.1]], axis: 'y', from: 0.02, to: 0.5, bevel: 0.03, mat: pale, tag: 'bench' }));
  m.part('fur', () => cushion(m, { x: [-0.9, 0.9], y: [0.48, 0.68], z: [-0.85, -0.2], sq: 5, edge: 3, mat: pale, over: 'bench' }));
  m.part('lamp', () => { turned(m, [[0.12, 0.5], [0.18, 0.56], [0.17, 0.6], [0.001, 0.58]], { n: 32, mat: pale, over: 'bench', tag: 'bowl' }); });
  m.part('lamp', () => turned(m, smooth([[0.001, 0.58], [0.06, 0.64], [0.05, 0.74], [0.001, 0.9]], 12), { n: 20, mat: { color: '#ffb84a', glow: 1, gloss: 0 }, over: ['bowl', 'bench'], noShadow: true }));
  const arrow = (pts, part) => m.part(part, () => { const q = smooth(pts, 20), b = q.at(-1), d = unit(sub(b, q.at(-4))), side = unit(cross(d, [0, 0, 1])); m.hose({ pts: q, r: 0.026, mat: pale, noShadow: true }); for (const s of [-1, 1]) m.hose({ pts: [b, add(add(b, d, -0.16), side, 0.1 * s)], r: 0.026, mat: pale, noShadow: true }); });
  arrow([[-0.3, 0.85, 0], [-0.55, 1.15, 0], [-0.35, 1.32, 0]], 'warm air'); arrow([[0.3, 0.85, 0], [0.55, 1.15, 0], [0.35, 1.32, 0]], 'warm air');
  arrow([[-0.45, 0.32, 0.9], [-0.2, 0.18, 1.6], [-0.12, 0.14, 2.5]], 'cold air'); arrow([[0.5, 0.32, 0.9], [0.25, 0.18, 1.6], [0.2, 0.14, 2.5]], 'cold air');
}

export const views = {
  topics: ['igloo', 'igloos'],
  whole: { says: 'An igloo is a house made of snow.' },
  parts: {
    says: 'Snow blocks lean on each other and make a round roof. You crawl in by the tunnel.',
    shows: [
      { name: 'Snow blocks', hue: 'cyan', of: ['dome', 'core'], tells: 'They keep the cold wind out.', at: [-0.84, 0.56, 0.32] },
      { name: 'Tunnel', hue: 'purple', of: ['tunnel'], tells: 'It is low, so little wind gets in.', at: [-0.3, 0.49, 1.79] },
      { name: 'Door', hue: 'amber', of: ['door'], tells: 'It is small to keep the warm in.', at: [-0.05, 0.23, 2.2] },
    ],
  },
  inside: {
    says: 'People slept up high, where the warm air is. The cold air sinks and stays down by the tunnel.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Warm air', hue: 'orange', of: ['warm air'], tells: 'It goes up and stays there.', at: [-0.4, 1.24, -0.11] },
      { name: 'Lamp', hue: 'amber', of: ['lamp'], tells: 'It burns oil and warms the room.', at: [-0.01, 0.58, 0.01] },
      { name: 'Furs', hue: 'pink', of: ['fur'], tells: 'They are soft and warm to sleep on.', at: [-0.28, 0.56, -0.6] },
      { name: 'Snow bench', hue: 'purple', of: ['bench'], tells: 'It is up high, away from the cold.', at: [-0.93, 0.08, -1] },
      { name: 'Cold air', hue: 'cyan', of: ['cold air'], tells: 'It is heavy, so it sinks.', at: [-0.03, 0.06, 2.17] },
    ],
  },
};
