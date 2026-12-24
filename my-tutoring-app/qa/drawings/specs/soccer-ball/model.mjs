/** A soccer ball: 12 black five-sided patches and 20 white six-sided ones, sewn together. Decimetres. */
import { Model, add, cross, dot, sub, unit } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { decal, linear, mesh } from '../../kit/shapes.mjs';

export const view = { from: [-1.8, 3.0, 8.4], to: [0, 1.1, 0], fov: 16, size: 1000 };
const R = 1.1, white = linear('#dcdfe2'), black = linear('#17181c'), seam = paint('#474b52', 0.2);
const G = (1 + Math.sqrt(5)) / 2;
/** The 12 corners of an icosahedron, tipped so one black patch looks at the child. Each is the middle of a black patch. */
const tip = ([x, y, z]) => { const a = 0.36, b = -0.28, c = Math.cos(a), s = Math.sin(a), q = [x, y * c - z * s, y * s + z * c]; return unit([q[0] * Math.cos(b) + q[2] * Math.sin(b), q[1], -q[0] * Math.sin(b) + q[2] * Math.cos(b)]); };
const MIDS = [-1, 1].flatMap(a => [-1, 1].flatMap(b => [[0, a, b * G], [a, b * G, 0], [b * G, 0, a]])).map(tip);
const near = (v) => MIDS.filter(n => n !== v && dot(n, v) > 0.4);
const on = (n, r = R) => add([0, R, 0], unit(n), r);

export function build() {
  const m = new Model(), out = (n) => dot(unit(n), sub(view.from, on(n))) > 0.02;
  m.part('ball', () => mesh(m, Array.from({ length: 37 }, (_, i) => { const v = (i / 36) * Math.PI; return Array.from({ length: 64 }, (_, j) => { const a = (j / 64) * 2 * Math.PI; return on([Math.sin(v) * Math.cos(a) + 1e-6, -Math.cos(v), Math.sin(v) * Math.sin(a)]); }); }), { mat: { color: '#dcdfe2', gloss: 0.5 }, tag: 'ball' }));
  m.part('patches', () => {
    for (const v of MIDS) {
      const e1 = unit(cross(Math.abs(v[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], v)), e2 = cross(v, e1), flat = (n) => { const d = dot(n, v); return [dot(n, e1) / d, dot(n, e2) / d]; };
      const corners = near(v).map(n => flat(add(v, n, 0.5))).sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]));
      const edge = corners.flatMap((p, i) => { const q = corners[(i + 1) % 5]; return Array.from({ length: 8 }, (_, k) => { const f = k / 8, bulge = 1 + 0.05 * Math.sin(Math.PI * f); return [(p[0] + (q[0] - p[0]) * f) * bulge, (p[1] + (q[1] - p[1]) * f) * bulge]; }); });
      if (edge.some(([x, y]) => out(add(add(v, e1, x), e2, y)))) decal(m, edge, [0, 0], (x, y) => on(add(add(v, e1, x), e2, y), R * 1.002), { color: '#17181c', gloss: 0.5 }, { over: 'ball', noShadow: true });
    }
  });
  m.part('seams', () => {
    for (const [i, v] of MIDS.entries()) for (const n of near(v)) if (MIDS.indexOf(n) > i) {
      const a = unit(add(v, n, 0.5)), b = unit(add(n, v, 0.5)), pts = Array.from({ length: 25 }, (_, k) => add(a, sub(b, a), k / 24)).filter(q => dot(unit(q), sub(view.from, on(q))) > 1.4).map(q => on(q, R * 1.001));
      if (pts.length > 1) m.hose({ pts, r: 0.0055, mat: seam, over: 'ball', noShadow: true });
    }
  });
  return m;
}

/** The rubber bag that holds the air, and the little valve the pump goes in. */
function inside(m) {
  m.part('valve', () => { m.rod([0, 2.0, 0.1], [0, 2.2, 0.12], 0.07, paint('#c8d2de'), { n: 20, tag: 'valve', over: 'bag' }); });
  m.part('air bag', () => m.lathe({ line: Array.from({ length: 31 }, (_, i) => { const a = (i / 30) * Math.PI; return [Math.max(0, 0.9 * Math.sin(a)), R - 0.9 * Math.cos(a)]; }), n: 64, mat: paint('#c8d2de', 0.5), tag: 'bag' }));
}

export const views = {
  topics: ['soccer ball', 'soccer balls', 'football is made'],
  whole: { says: 'A soccer ball is round and bouncy.' },
  parts: {
    says: 'It is made of flat pieces sewn together: some have five sides and some have six.',
    shows: [
      { name: 'Five sides', hue: 'purple', of: ['patches'], tells: 'They are the pieces with five sides.', at: [-0.19, 1.19, 0.55] },
      { name: 'Six sides', hue: 'cyan', of: ['ball'], tells: 'They are the pieces with six sides.', at: [0.57, 1.33, 0.07] },
    ],
  },
  inside: {
    says: 'A rubber bag full of air pushes out on every side. That makes the ball round and bouncy.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Air bag', hue: 'cyan', of: ['air bag'], tells: 'It is full of squashed air.', at: [0.01, 1.08, 0.01] },
      { name: 'Valve', hue: 'pink', of: ['valve'], tells: 'It is where the pump goes in.', at: [0, 2.07, 0.12] },
    ],
  },
};
