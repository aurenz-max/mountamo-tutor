/** A round nest of twigs with three blue eggs. Decimetres. */
import { Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { dice } from '../../kit/parts.mjs';
import { linear, mesh, vessel, smooth } from '../../kit/shapes.mjs';

export const view = { from: [-1.6, 5.4, 7.4], to: [0, 0.35, 0], fov: 21, size: 1000 };
const twigs = ['#6b4a2c', '#8a6238', '#4f3620', '#a37c4c', '#7a5733'].map(c => paint(c, 0.15));

export function build() {
  const m = new Model(), rnd = dice(23);
  m.part('nest', () => {
    vessel(m, { out: smooth([[0.7, 0.0], [1.05, 0.12], [1.28, 0.42], [1.22, 0.68], [1.02, 0.74]], 16), inn: smooth([[0.001, 0.2], [0.5, 0.22], [0.8, 0.4], [1.02, 0.74]], 16), mat: paint('#4a3320', 0.05), inside: paint('#5b4128', 0.05), tag: 'bowl', over: 'inner' });
    // Twigs wound round, far side first; those on the near wall lie over the eggs' hollow.
    const all = Array.from({ length: 170 }, (_, i) => { const v = rnd(), inside = i % 4 === 0, a = rnd() * 2 * Math.PI, len = 0.5 + 0.7 * rnd(); return { v, inside, a, len, tilt: (rnd() - 0.5) * 0.34, i }; });
    for (let i = 0; i < 70; i++) all.push({ v: 0.93 + 0.1 * rnd(), top: rnd(), inside: false, a: rnd() * 2 * Math.PI, len: 0.5 + 0.6 * rnd(), tilt: (rnd() - 0.5) * 0.1, i: 171 + i });
    const ring = (v, inside, top) => top !== undefined ? [0.98 + 0.24 * top, 0.73 + 0.05 * Math.sin(top * 3)] : ring0(v, inside), ring0 = (v, inside) => (inside ? [0.72 + 0.3 * v, 0.32 + 0.42 * v] : [1.06 + 0.24 * Math.sin(v * 2.5), 0.06 + 0.7 * v]);
    for (const q of all.sort((a, b) => Math.sin(a.a) - Math.sin(b.a))) {
      const pts = Array.from({ length: 5 }, (_, k) => { const u = k / 4 - 0.5, [r, y] = ring(q.v, q.inside, q.top), a = q.a + u * q.len, out = r + 0.03 + 0.1 * Math.abs(u) ** 2 * (q.top === undefined ? q.i % 3 : 0.5); return [out * Math.cos(a), Math.max(0.03, y + u * q.tilt), out * Math.sin(a)]; });
      if (!q.inside && Math.sin(q.a) < -0.55 && q.v < 0.75) continue;
      if (q.inside && Math.sin(q.a) > 0.2) continue;
      m.hose({ pts, r: 0.022 + 0.018 * rnd(), mat: twigs[q.i % 5], over: q.inside ? ['bowl', 'hollow'] : Math.sin(q.a) > 0.35 ? ['bowl', 'egg', 'inner'] : ['bowl', 'hollow'], tag: q.inside ? 'inner' : 'outer' });
    }
  });
  m.part('eggs', () => [[-0.3, -0.12, 20], [0.33, -0.06, -28], [0.02, 0.3, 80]].forEach(([x, z, deg], n) => {
    const c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180);
    mesh(m, Array.from({ length: 25 }, (_, i) => { const v = (i / 24) * Math.PI, l = -0.36 * Math.cos(v), r = 0.265 * Math.sin(v) * (1 + 0.14 * Math.cos(v)); return Array.from({ length: 36 }, (_, j) => { const a = (j / 36) * 2 * Math.PI, y = Math.max(1e-4, r) * Math.cos(a), w = Math.max(1e-4, r) * Math.sin(a); return [x + l * c - w * s, 0.47 + y + l * 0.12, z + l * s + w * c]; }); }), { mat: { color: '#3aa0a8', gloss: 0.45, skin: () => linear('#2f97a6') }, over: ['bowl', 'hollow', 'inner', ...(n === 2 ? ['egg'] : [])], tag: 'egg' });
  }));
  return m;
}

export const views = {
  topics: ['bird nest', 'birds nest', 'bird s nest', 'birds build', 'bird builds', 'birds make nests'],
  whole: { says: 'A bird builds a nest for its eggs.' },
  parts: {
    says: 'The bird bends twigs round and round to make a bowl. The eggs cannot roll out.',
    shows: [
      { name: 'Eggs', hue: 'cyan', of: ['eggs'], tells: 'They have baby birds growing inside.', at: [0.24, 0.51, 0.06] },
      { name: 'Twigs', hue: 'amber', of: ['nest'], tells: 'They are pushed together to make a bowl.', at: [0.81, 0.35, 0.43] },
    ],
  },
};
