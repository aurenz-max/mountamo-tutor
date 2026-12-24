/** A round mud hut with a straw roof. Metres. */
import { circle, Model, unit } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { decal, linear, mix, smooth, tube, turned } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';

export const view = { from: [-3, 4.2, 11], to: [0, 1.35, 0], fov: 23, size: 900 };
const mud = linear('#a2713f'), pale = linear('#b98a55'), straw = ['#b98a32', '#a37524', '#cda24a'].map(c => paint(c, 0.08));

export function build() {
  const m = new Model(), rnd = dice(9), R = 1.25;
  m.part('wall', () => turned(m, [[R + 0.05, 0], [R + 0.02, 0.1], ...Array.from({ length: 10 }, (_, i) => [R, 0.2 + i * 0.145]), [R, 1.6]], { n: 72, k: (a, y) => 1 + 0.01 * Math.sin(7 * a + y * 5), mat: { color: '#a2713f', gloss: 0.04, skin: ([x, y, z]) => mix(mud, pale, 0.5 + 0.35 * Math.sin(x * 9 + y * 4) * Math.sin(y * 9 + z * 6)) }, tag: 'wall' }));
  const on = (x, y, o = 0) => [x, y, Math.sqrt(R * R - x * x) + o];
  m.part('door', () => {
    const arch = [[-0.34, 0], [0.34, 0], [0.34, 0.85], ...Array.from({ length: 11 }, (_, i) => [0.34 * Math.cos((i / 10) * Math.PI), 0.85 + 0.3 * Math.sin((i / 10) * Math.PI)]), [-0.34, 0.85]];
    decal(m, arch.flatMap((p, i) => { const q = arch[(i + 1) % arch.length]; return [0, 0.25, 0.5, 0.75].map(k => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); }), [0, 0.6], (x, y) => on(x, y, 0.01), paint('#1c1009', 0.02), { over: 'wall', tag: 'door', noShadow: true });
    tube(m, smooth([[-0.38, 0.02], [-0.38, 0.85], [-0.2, 1.13], [0, 1.2], [0.2, 1.13], [0.38, 0.85], [0.38, 0.02]], 24).map(([x, y]) => on(x, y, 0.02)), 0.055, paint('#6d4a28', 0.1), { n: 10, over: ['wall', 'door'], tag: 'jamb' });
  });
  // The straw is laid in rings from the edge up, each ring over the one below it.
  m.part('roof', () => {
    const roofR = (h) => 1.75 * (1 - h) ** 0.92, y = (h) => 1.42 + 1.45 * h, rings = 9, all = ['wall', 'door', 'jamb'];
    turned(m, [[1.5, 1.36], [1.4, 1.42], [0.7, 2.0], [0.001, 2.66]], { n: 40, mat: straw[1], over: all, tag: 'core' });
    for (let k = 0; k < rings; k++) {
      const h = k / rings, n = Math.round(24 + 70 * (1 - h)), sets = straw.map(() => []), tag = `straw${k}`, L = 0.36;
      for (let i = 0; i < n; i++) for (const e of [0, 1]) { const a = ((i + e * 0.5 + rnd() * 0.5) / n) * 2 * Math.PI; if (Math.sin(a) < -0.45) continue; const r0 = roofR(h) + 0.03 + e * 0.02, h1 = Math.min(1, h + 0.27), r1 = roofR(h1) + 0.03, w = (0.055 + 0.02 * rnd()) * (0.6 + 0.4 * (1 - h)), j = (rnd() - 0.5) * 0.08, dy = (rnd() - 0.4) * L * 0.3, c = [Math.cos(a), Math.sin(a)], s = [-c[1], c[0]], tilt = rnd() * 0.7 - 0.35, nn = unit([c[0] * 0.75 + s[0] * tilt, 0.65, c[1] * 0.75 + s[1] * tilt]);
        const pt = (r, yy, o) => m.point([c[0] * r + s[0] * o, yy, c[1] * r + s[1] * o]); sets[Math.floor(rnd() * 3)].push({ kind: 'cap', holes: [], n: m.dir(nn), p: [pt(r1, y(h1), w * 0.8 + j), pt(r1, y(h1), -w * 0.8 + j), pt(r0, y(h) - 0.06 + dy * 0.4, -w), pt(r0 + 0.015, y(h) - 0.13 + dy * 0.4, 0), pt(r0, y(h) - 0.06 + dy * 0.4, w)] }); }
      sets.forEach((faces, q) => m.keep({ faces, mat: straw[q], tag, over: ['core', ...all, ...Array.from({ length: k }, (_, z) => `straw${z}`)], noShadow: true }));
    }
    turned(m, smooth([[0.2, 2.68], [0.22, 2.76], [0.12, 2.9], [0.07, 3.05], [0.001, 3.12]], 12), { n: 24, mat: straw[2], over: ['core', ...Array.from({ length: rings }, (_, z) => `straw${z}`)] });
  });
  return m;
}

/** The wooden poles that the mud and the straw are laid on. */
function inside(m) {
  const pole = paint('#8a5f34', 0.1), R = 1.25;
  m.part('poles', () => { for (let i = 0; i < 14; i++) { const a = ((i + 0.5) / 14) * 2 * Math.PI; m.rod([R * Math.cos(a), 0, R * Math.sin(a)], [R * Math.cos(a), 1.5, R * Math.sin(a)], 0.045, pole, { n: 12 }); } for (const y of [0.4, 0.85, 1.3]) m.hose({ pts: circle(R + 0.02, 40).map(([x, z]) => [x, y, z]).concat([[R + 0.02, y, 0]]), r: 0.018, mat: pole }); });
  m.part('rafters', () => { for (let i = 0; i < 14; i++) { const a = ((i + 0.5) / 14) * 2 * Math.PI; m.rod([1.62 * Math.cos(a), 1.3, 1.62 * Math.sin(a)], [0.05 * Math.cos(a), 2.75, 0.05 * Math.sin(a)], 0.04, pole, { n: 12 }); } for (const [r, y] of [[1.1, 1.78], [0.55, 2.28]]) m.hose({ pts: circle(r, 36).map(([x, z]) => [x, y, z]).concat([[r, y, 0]]), r: 0.025, mat: pole }); });
}

export const views = {
  topics: ['a hut', 'huts', 'mud hut'],
  whole: { says: 'A hut is a small house made from mud, wood and straw.' },
  parts: {
    says: 'The straw roof is steep, so rain runs off. Thick mud walls keep it cool.',
    shows: [
      { name: 'Straw roof', hue: 'amber', of: ['roof'], tells: 'It lets the rain run off.', at: [-0.14, 1.82, 0.41] },
      { name: 'Mud wall', hue: 'orange', of: ['wall'], tells: 'It keeps the inside cool.', at: [-0.65, 0.25, -0.04] },
      { name: 'Doorway', hue: 'purple', of: ['door'], tells: 'It is the way in.', at: [-0.05, 0.44, 1.29] },
    ],
  },
  inside: {
    says: 'Wooden poles stand in a ring. Mud covers the wall poles, and straw is tied to the roof poles.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Roof poles', hue: 'amber', of: ['rafters'], tells: 'They hold up the straw.', at: [-0.14, 2.46, -0.15] },
      { name: 'Wall poles', hue: 'cyan', of: ['poles'], tells: 'They make the mud wall strong.', at: [-1.14, 0.6, -0.27] },
    ],
  },
};
