/** A grey boulder with worn, flat faces and three pebbles. Decimetres. */
import { Model, add, cross, dot, sub, unit } from '../../kit/solids.mjs';
import { linear, mix } from '../../kit/shapes.mjs';
import { ROCK, dice, lump } from '../../kit/parts.mjs';
import { paint } from '../../kit/materials.mjs';

export const view = { from: [-2.4, 2.8, 7.4], to: [0, 0.7, 0], fov: 24, size: 1000 };
const grey = linear('#6f747d'), warm = linear('#847b6e');

export function build() {
  const m = new Model(), rnd = dice(19), size = [1.5, 0.92, 1.1];
  // Frost and water split a stone along planes. Each plane is one face: a big square cut back by all the others.
  const cuts = Array.from({ length: 30 }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / 30, r = Math.sqrt(1 - y * y), a = i * 2.39996 + rnd() * 0.9; return { n: unit([(r * Math.cos(a)) / size[0], y / size[1], (r * Math.sin(a)) / size[2]]), k: 0.86 + 0.16 * rnd(), d: [r * Math.cos(a) * size[0], y * size[1], r * Math.sin(a) * size[2]] }; }).map(({ n, k, d }) => ({ n, o: dot(n, d) * k }));
  cuts.push({ n: [0, -1, 0], o: 0.6 });
  const faces = [];
  cuts.forEach((c, i) => {
    const u = unit(cross(c.n, Math.abs(c.n[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0])), v = cross(c.n, u);
    let p = [[-3, -3], [3, -3], [3, 3], [-3, 3]].map(([a, b]) => add(add(c.n.map(q => q * c.o), u, a), v, b));
    cuts.forEach((o, j) => { if (j === i) return; const out = []; p.forEach((s, k) => { const e = p[(k + 1) % p.length], a = dot(s, o.n) - o.o, b = dot(e, o.n) - o.o; if (a <= 0) out.push(s); if ((a < 0) !== (b < 0)) out.push(add(s, sub(e, s), a / (a - b))); }); p = out; });
    if (p.length < 3) return;
    p = p.map(q => [q[0], q[1] + 0.6, q[2]]);
    faces.push({ kind: 'cap', p, holes: [], n: c.n });
  });
  m.part('rock', () => { m.keep({ faces, mat: { color: '#6f747d', gloss: 0.14, skin: (p) => mix(grey, warm, 0.4 + 0.4 * Math.sin(p[0] * 2.4 + p[1] * 3)) }, tag: 'rock' }); });
  m.part('pebbles', () => [[-1.75, 0.55, 0.17], [-1.4, 0.95, 0.11], [1.35, 0.95, 0.14]].forEach(([x, z, r], i) => lump(m, [x, r * 0.75, z], r, i + 2, ROCK)));
  return m;
}

/** Granite: grains of three minerals grown tight together. Each lies in its own cell of a grid, pushed a little out of line. */
function inside(m) {
  const rnd = dice(31), names = ['quartz', 'feldspar', 'mica'], grain = paint('#c3ccd8', 0.6), all = [];
  for (let x = -1.3; x <= 1.3; x += 0.25) for (let y = 0.14; y <= 1.42; y += 0.22) for (let z = -0.5; z <= 0.85; z += 0.27) { const p = [x + 0.07 * (rnd() - 0.5), y + 0.06 * (rnd() - 0.5), z + 0.07 * (rnd() - 0.5)]; if (((p[0]) / 1.28) ** 2 + ((p[1] - 0.6) / 0.74) ** 2 + (p[2] / 0.92) ** 2 > 0.9 || p[2] < 0 && p[1] < 0.9) continue; const q = rnd(); all.push([p, q < 0.42 ? 1 : q < 0.8 ? 0 : 2]); }
  all.sort((a, b) => a[0][2] - b[0][2]).forEach(([p, k], i) => m.part(names[k], () => lump(m, p, k === 2 ? 0.1 : 0.155, i, [grain], i * 53, { noShadow: true })));
}

export const views = {
  topics: ['a rock', 'rocks', 'granite', 'minerals', 'boulder'],
  whole: { says: 'Rocks are hard, and every one is a bit different.' },
  inside: {
    says: 'Look closely and many rocks are made of small grains packed tight. This rock has three kinds.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Quartz', hue: 'cyan', of: ['quartz'], tells: 'It is clear and very hard, like glass.', at: [-0.22, 0.66, 0.1] },
      { name: 'Feldspar', hue: 'pink', of: ['feldspar'], tells: 'It is white or pink.', at: [-0.03, 0.05, 0.34] },
      { name: 'Mica', hue: 'purple', of: ['mica'], tells: 'It is dark and shiny.', at: [0.29, 0.32, 0.42] },
    ],
  },
};
