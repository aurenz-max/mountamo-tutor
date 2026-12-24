/** A high mountain with snow on top. Kilometres. */
import { Model, at } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mesh, mix } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';
import { split } from '../../kit/insides.mjs';

export const view = { from: [-1.6, 2.6, 9], to: [0, 1.12, 0], fov: 25, size: 740 };
const rock = linear('#5e6470'), dark = linear('#444a58'), snow = linear('#dfe7f2'), grass = linear('#3f7a34');

export function build() {
  const m = new Model(), wob = (a, y, s) => 0.16 * Math.sin(3 * a + s) + 0.11 * Math.sin(5 * a + s * 2.3 + y * 2) + 0.09 * Math.sin(9 * a + s * 1.7 + y * 4) + 0.05 * Math.sin(17 * a + y * 9);
  const peak = (x, z, R, H, s, over, tag) => m.move(at(x, 0, z), () => { const sharp = (a, y) => 1 + wob(a, y, s) * Math.min(1, (H - y) / H * 2.4 + 0.15) * 1.15, n = 96, rows = 32;
    // Snow lies above a ragged line, rock is below it, and grass grows at the foot.
    const skin = ([px, y, pz]) => { const a = Math.atan2(pz - z, px - x), line = H * 0.62 + 0.2 * Math.sin(7 * a + s) + 0.12 * Math.sin(13 * a), low = 0.26 + 0.1 * Math.sin(6 * a + s) + 0.05 * Math.sin(15 * a), stone = mix(rock, dark, 0.5 + 0.5 * Math.sin(y * 13 + 3 * Math.sin(4 * a))); return y > line ? snow : y < low ? grass : stone; };
    mesh(m, Array.from({ length: rows }, (_, i) => { const u = i / (rows - 1), y = H * u, r = R * ((1 - u) ** 0.92 * 0.86 + 0.14 * (1 - u) ** 3); return Array.from({ length: n }, (_, j) => { const a = (j / n) * 2 * Math.PI, q = Math.max(1e-3, r * sharp(a, y)); return [q * Math.cos(a), y, q * 0.8 * Math.sin(a)]; }); }), { mat: { color: '#5e6470', gloss: 0.05, skin }, over, tag }); });
  m.part('far', () => { peak(-1.35, -0.7, 1.15, 1.7, 2.1, [], 'left'); peak(1.45, -0.55, 1.1, 1.45, 4.4, [], 'right'); });
  m.part('mountain', () => peak(0.05, 0.1, 1.75, 2.75, 0.6, ['left', 'right'], 'main'));
  const rnd = dice(9);
  m.part('trees', () => { const t = []; for (let i = 0; i < 26; i++) { const a = 0.15 + (i / 25) * 2.85, r = 1.75 + rnd() * 0.4; t.push([0.05 + r * 1.05 * Math.cos(a), 0.1 + r * 0.85 * Math.sin(a), 0.2 + rnd() * 0.13]); } t.sort((p, q) => p[1] - q[1]).forEach(([x, z, h]) => m.move(at(x, 0, z), () => m.lathe({ line: [[0.075, 0.03], [0.03, h * 0.5], [0.055, h * 0.5], [0.001, h]], n: 12, mat: paint('#1f5a2a', 0.05), over: ['main', 'left', 'right'], tag: 'tree' }))); });
  return m;
}

/** Each peak in three pieces, split where its own colours change: snow on top, rock below it and grass at the foot. */
const inColours = () => split(build(), (s) => s.mat.skin, (p, s) => { const c = s.mat.skin(p); return c === snow ? 'snow' : c === grass ? 'grass' : 'rock'; });
/** The big peak cut open: flat layers of rock, bent up into an arch. The top of the arch has worn away. */
function inside(m) {
  const R = 1.5, H = 2.55, slope = (x) => { let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const u = (lo + hi) / 2; if (R * ((1 - u) ** 0.92 * 0.86 + 0.14 * (1 - u) ** 3) > Math.abs(x)) lo = u; else hi = u; } return H * lo; };
  const N = 60, xs = Array.from({ length: N + 1 }, (_, i) => -R + (2 * R * i) / N), fold = (k, x) => 0.52 * k - 0.62 + 1.05 * Math.cos((x / R) * Math.PI * 0.5) ** 1.5;
  ['oldest', 'old', 'newer', 'newest'].forEach((name, k, all) => {
    const low = (x) => (k ? Math.max(0, Math.min(slope(x), fold(k, x))) : 0), high = (x) => (k === all.length - 1 ? slope(x) : Math.max(0, Math.min(slope(x), fold(k + 1, x)))), at2 = xs.filter(x => high(x) - low(x) > 0.004);
    m.part(name, () => { let run = []; const out = () => { if (run.length > 2) m.ext({ pts: [...run.map(x => [x + 0.05, low(x)]), ...run.slice().reverse().map(x => [x + 0.05, high(x)])], from: 0.05, to: 0.12, mat: paint('#c3ccd8', 0.1), noShadow: true }); run = []; }; xs.forEach(x => { if (at2.includes(x)) run.push(x); else out(); }); out(); });
  });
}

export const views = {
  topics: ['mountain', 'mountains'],
  whole: { says: 'A mountain is land that rises very high.' },
  parts: {
    says: 'It is cold at the top, so snow stays there. Trees grow only lower down.',
    build: inColours,
    shows: [
      { name: 'Snow', hue: 'cyan', of: ['snow'], tells: 'It stays because the top is cold.', at: [0.18, 2.16, -0.46] },
      { name: 'Rock', hue: 'purple', of: ['rock'], tells: 'It is too cold and steep for trees.', at: [-0.02, 0.58, -0.37] },
      { name: 'Grass', hue: 'amber', of: ['grass'], tells: 'It grows where it is warmer.', at: [-0.64, -0.34, -0.43] },
      { name: 'Trees', hue: 'blue', of: ['trees'], tells: 'They grow at the bottom.', at: [1.4, 0.17, 1.46] },
    ],
  },
  inside: {
    says: 'Rock lies in layers, with the oldest at the bottom. The land was squeezed from the sides, and the layers bent up.',
    build: () => { const m = build(); m.solids = m.solids.filter(s => s.part !== 'trees'); inside(m); return m; },
    shows: [
      { name: 'Newest rock', hue: 'cyan', of: ['newest'], tells: 'It was made last, so it is on top.', at: [0.05, 2.19, 0.07] },
      { name: 'Newer rock', hue: 'blue', of: ['newer'], tells: 'It lies on the older layers.', at: [-0.15, 1.67, 0.01] },
      { name: 'Old rock', hue: 'purple', of: ['old'], tells: 'It was flat before it bent.', at: [-0.13, 1.15, -0.02] },
      { name: 'Oldest rock', hue: 'orange', of: ['oldest'], tells: 'It was made first, so it is lowest.', at: [-0.03, 0.45, 0.04] },
    ],
  },
};
