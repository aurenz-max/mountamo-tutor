/** A small sailing boat with two white sails, rocking on the water. Metres. */
import { Model, at, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mesh, mix } from '../../kit/shapes.mjs';

export const view = { from: [-3.2, 3.2, 13], to: [0, 1.75, 0], fov: 25, size: 1000 }, ground = false;
const hull = { color: '#b3121f', gloss: 0.7 }, white = paint('#e4e8ee', 0.5), wood = paint('#a87038', 0.4), cloth = { color: '#dfe3ea', gloss: 0.1 }, deep = linear('#0c5c9c'), light = linear('#3da4dc');
const beam = (x) => 0.62 * Math.max(0.001, 1 - Math.max(0, (x + 0.35) / 1.9) ** 2.2 - Math.max(0, (-x - 0.9) / 1.6) ** 2); // half the width at x; pointed at the bow, on the right
const sheer = (x) => 0.55 + 0.09 * (x + 0.2) ** 2 * (x > -0.2 ? 0.8 : 0.35);

export function build(t = 0) {
  const m = new Model(), w = 2 * Math.PI * t, roll = 3.5 * Math.sin(w), lift = 0.05 * Math.sin(w + 1.2);
  const wave = (x, z) => 0.045 * Math.sin(4 * x + 2 * z - w) + 0.03 * Math.sin(3 * z - 5 * x - 2 * w), X0 = -1.45, X1 = 1.45;
  const water = { color: '#0f69ad', gloss: 0.75, skin: ([x, y, z]) => mix(deep, light, 0.35 + y * 5 + 0.1 * Math.sin(9 * z + 3 * x)) };
  // The sea is a round pool in two halves, and the boat sits in the gap between them.
  const half = (s, o) => mesh(m, Array.from({ length: 9 }, (_, i) => { const v = (i / 8); return Array.from({ length: 33 }, (_, j) => { const c = j / 32, far = Math.PI * (1 - c), ex = 2.5 * Math.cos(far), ez = 1.5 * Math.sin(far), nx = X0 - 0.8 + (X1 + 0.8 - X0 + 0.8) * c, nz = nx > X0 && nx < X1 ? 0.88 * beam(nx) : 0, x = nx + (ex - nx) * v, z = nz + (ez - nz) * v; return [x, wave(x, s * z), s * z]; }); }), { mat: water, ring: false, noShadow: true, ...o });
  m.part('water', () => half(-1, { tag: 'far' }));
  m.move(at(0, lift, 0, roll), () => {
    m.part('hull', () => {
      const st = Array.from({ length: 41 }, (_, i) => X0 + ((X1 - X0) * i) / 40);
      mesh(m, st.map(x => { const b = beam(x), h = sheer(x), one = Array.from({ length: 9 }, (_, k) => { const u = (k / 8) * (Math.PI / 2); return [b * Math.sin(u) ** 0.7, -0.14 + (h + 0.14) * (1 - Math.cos(u)) ** 0.8]; }); return [...one.map(([z, y]) => [x + (x > 1 ? (y - 0.2) * 0.25 : 0), y, z]).reverse(), ...one.slice(1).map(([z, y]) => [x + (x > 1 ? (y - 0.2) * 0.25 : 0), y, -z])]; }), { mat: hull, ring: false, tag: 'hull', over: 'far' });
      const rim = (s) => st.map(x => [x + (x > 1 ? (sheer(x) - 0.2) * 0.25 : 0), sheer(x), s * beam(x)]);
      mesh(m, st.map((x, i) => [rim(1)[i], [rim(1)[i][0], sheer(x), 0], rim(-1)[i]]), { mat: wood, ring: false, tag: 'deck', over: 'hull' });
      for (const s of [-1, 1]) m.hose({ pts: rim(s), r: 0.035, mat: white, over: ['deck', 'hull'], tag: 'rail' });
    });
    m.part('mast', () => { m.rod([0.15, 0.5, 0], [0.15, 3.75, 0], 0.045, wood, { over: ['deck', 'rail'], tag: 'mast' }); m.rod([0.15, 0.95, 0.03], [-1.35, 0.95, 0.22], 0.035, wood, { over: ['deck', 'rail', 'mast'], tag: 'boom' }); });
    // Each sail is a three-cornered cloth, full of wind.
    const sail = (A, B, C, full, o) => mesh(m, Array.from({ length: 11 }, (_, i) => { const u = i / 10; return Array.from({ length: 9 }, (_, j) => { const v = j / 8, l = A.map((q, k) => q + (C[k] - q) * u), r = B.map((q, k) => q + (C[k] - q) * u), p = l.map((q, k) => q + (r[k] - q) * v); return [p[0], p[1], p[2] + full * Math.sin(Math.PI * v) * Math.sin(Math.PI * Math.min(1, u + 0.18)) * (1 + 0.12 * Math.sin(w))]; }); }), { mat: cloth, ring: false, ...o });
    m.part('sails', () => {
      sail([0.24, 0.75, 0.02], [1.62, 0.8, 0], [0.2, 3.35, 0], 0.26, { over: ['mast', 'deck', 'rail'], tag: 'jib' });
      sail([-1.3, 1.02, 0.22], [0.1, 1.02, 0.04], [0.1, 3.6, 0], 0.3, { over: ['mast', 'boom', 'deck', 'rail'], tag: 'main' });
      m.ext({ pts: [[0.15, 3.75], [-0.28, 3.63], [0.15, 3.52]], from: -0.01, to: 0.01, mat: paint('#e0a106', 0.2), over: ['mast', 'main'] });
    });
  });
  m.part('water', () => half(1, { tag: 'near', over: ['far', 'hull', 'deck', 'rail'] }));
  return m;
}
export const motion = { seconds: 4, frames: 16, build, slip: 4 };

// ── Views ────────────────────────────────────────────────────────────────────
/** Under the water: the heavy keel holds the boat upright, and the tiller in the sailor's hand turns the rudder. */
function inside(m) {
  m.part('keel', () => { m.ext({ pts: round([[-0.4, 0.0], [0.62, 0.0], [0.38, -0.95], [-0.3, -0.95]], [0, 0, 0.05, 0.05]), from: -0.035, to: 0.035, bevel: 0.015, mat: paint('#8d97a6', 0.5) }); mesh(m, Array.from({ length: 17 }, (_, i) => { const u = i / 16, r = 0.13 * Math.sin(Math.PI * Math.max(0.004, Math.min(0.996, u))) ** 0.6; return Array.from({ length: 20 }, (_, j) => { const a = (j / 20) * 2 * Math.PI; return [-0.62 + u * 1.3, -1.02 + r * Math.sin(a), r * Math.cos(a)]; }); }), { mat: paint('#a3a7ad', 0.5) }); });
  m.part('rudder', () => { m.ext({ pts: round([[-1.72, 0.52], [-1.5, 0.52], [-1.47, -0.7], [-1.82, -0.7]], 0.05), from: -0.03, to: 0.03, bevel: 0.012, mat: paint('#8d97a6', 0.5) }); });
  m.part('tiller', () => { m.rod([-1.6, 0.62, 0], [-0.78, 0.86, 0.12], 0.03, wood, { n: 14 }); m.rod([-1.6, 0.52, 0], [-1.6, 0.66, 0], 0.05, wood, { n: 14 }); });
}
const flag = (s) => s.part === 'sails' && !s.tag;
export const views = {
  topics: ['sailboat', 'sail boat', 'sailing boat'],
  whole: { says: 'A sailboat has no engine. The wind pushes it along.' },
  parts: {
    says: 'The sails catch the wind. The mast holds them up.',
    shows: [
      { name: 'Big sail', hue: 'orange', of: [(s) => s.tag === 'main'], at: [-0.5, 1.7, 0.25], tells: 'It catches the wind.' },
      { name: 'Small sail', hue: 'purple', of: [(s) => s.tag === 'jib'], at: [0.65, 1.5, 0.15], tells: 'It catches the wind too.' },
      { name: 'Flag', hue: 'pink', of: [flag], at: [0.03, 3.68, 0.01], tells: 'It shows which way the wind blows.' },
      { name: 'Mast', hue: 'amber', of: ['mast'], at: [0.15, 2.7, 0.045], put: [88, 14], tells: 'It holds the sails up.' },
      { name: 'Hull', hue: 'blue', of: ['hull'], at: [-0.4, 0.4, 0.55], put: [104, 74], tells: 'It floats, and you sit in it.' },
      { name: 'Water', hue: 'cyan', of: ['water'], at: [0.9, -0.02, 1.3], put: [60, 106], tells: 'It holds the boat up.' },
    ],
  },
  inside: {
    says: 'Under the water, a heavy keel stops the boat tipping over. The tiller turns the rudder to steer.',
    build: () => { const m = build(); m.move(at(0, 0.05 * Math.sin(1.2), 0), () => inside(m)); return m; },
    shows: [
      { name: 'Tiller', hue: 'amber', of: ['tiller'], at: [-1.1, 0.82, 0.08], tells: 'It is the stick you steer with.' },
      { name: 'Rudder', hue: 'cyan', of: ['rudder'], at: [-1.64, -0.4, 0.03], tells: 'It turns the boat left or right.' },
      { name: 'Keel', hue: 'purple', of: ['keel'], at: [0.05, -0.6, 0.04], tells: 'It is heavy and stops the boat tipping.' },
    ],
  },
};
