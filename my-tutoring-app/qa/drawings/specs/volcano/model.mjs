/** A volcano erupting on a block of ground. Kilometres times one. */
import { rad, circle, Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { flow } from '../../kit/workings.mjs';
import { smooth, mesh, tube, linear, mix, turned, oval } from '../../kit/shapes.mjs';

export const view = { from: [-2.4, 3.4, 10], to: [0, 1.2, 0], fov: 28, size: 900 };
const rock = linear('#6a5a55'), ash = linear('#453b3a'), grass = paint('#4f8a34', 0.05), soil = paint('#7a5637', 0.04), hot = { color: '#ff5a12', glow: 0.9, gloss: 0.1 }, bright = { color: '#ffc23a', glow: 1.3, gloss: 0 };
const TOP = 1.75, RIM = 0.36, R = (y) => RIM + 1.34 * (1 - y / TOP) ** 1.7;

/** `loop`: it goes on erupting, that many bursts in a movement whose time is `t`. */
export function build({ t = 0, loop } = {}) {
  const m = new Model(), puffs = [[0, 2.95, 0, 0.36], [-0.32, 3.2, 0.05, 0.4], [0.34, 3.28, -0.05, 0.42], [-0.62, 3.55, 0, 0.42], [0.02, 3.62, 0.1, 0.5], [0.62, 3.68, 0, 0.44]];
  m.part('ground', () => { turned(m, [[1.98, -0.95], [2.05, -0.9], [2.05, -0.06]], { n: 72, mat: soil, tag: 'soil' }); turned(m, [[2.05, -0.06], [2.07, -0.02], [2.02, 0.02], [1.4, 0.03], [0.001, 0.03]], { n: 72, mat: grass, over: 'soil', tag: 'grass' }); });
  m.part('smoke', () => puffs.forEach(([x, y, z, r], i) => oval(m, [x, y, z], [r * 1.1, r * 0.88, r], paint(i % 2 ? '#7d828e' : '#8c919c', 0.05), { n: 36, rows: 18, tag: `puff${i}`, noShadow: true })));
  m.part('hole', () => mesh(m, [[0.2, TOP - 0.22], [RIM, TOP]].map(([r, y]) => circle(r, 48).map(([x, z]) => [x, y, z])), { mat: hot, flip: true, tag: 'hole', over: 'grass' }));
  const beat = (k) => (loop ? 1 + 0.12 * Math.sin(2 * Math.PI * (((t * loop) % 1) + k)) : 1);
  m.part('fountain', () => { for (const [x, h0, r] of [[-0.12, 0.75, 0.08], [0.12, 0.8, 0.08], [0, 1.02, 0.12]]) { const h = h0 * beat(x); turned(m, smooth([[r * 1.3, 0], [r, h * 0.4], [r * 0.7, h * 0.8], [0.001, h]], 14).map(([a, y]) => [a, y + TOP - 0.16]), { n: 24, mat: x ? hot : bright, over: ['hole', 'puff0', 'puff1', 'puff2'], tag: 'jet', noShadow: true, loop }); } for (const [x, y, z, r] of [[-0.42, 2.35, 0.2, 0.055], [0.46, 2.45, 0.1, 0.05], [-0.62, 2.0, 0.3, 0.05], [0.68, 2.1, 0.2, 0.055], [0.27, 2.75, 0.2, 0.045], [-0.26, 2.68, 0.2, 0.04]]) { if (loop) flying(m, [x, y, z], r, t, loop); else m.ball({ at: [x, y, z], r, mat: hot, over: ['puff0', 'puff1', 'puff2'], noShadow: true }); } });
  const ridge = (a, y) => 1 + (1 - y / TOP) * (0.07 * Math.sin(7 * a + 1) + 0.04 * Math.sin(13 * a));
  m.part('cone', () => turned(m, Array.from({ length: 28 }, (_, i) => { const y = 0.03 + (i / 27) * (TOP - 0.03); return [R(y), y]; }), { n: 96, k: ridge, mat: { color: '#6a5a55', gloss: 0.08, skin: ([x, y, z]) => mix(rock, ash, 0.35 + 0.35 * Math.sin(7 * Math.atan2(z, x) + 1) + (y - 1.1) * 0.5) }, over: ['hole', 'grass', 'jet', 'soil'], tag: 'cone' }));
  m.part('lava', () => { for (const [a0, bend, low, w] of [[100, 14, 0.12, 0.1], [62, -20, 0.55, 0.075], [138, 18, 0.75, 0.07]]) tube(m, Array.from({ length: 26 }, (_, i) => { const u = i / 25, y = TOP - u * (TOP - low), a = rad(a0 + bend * Math.sin(u * 3)), r = R(y) * ridge(a, y) + 0.012; return [r * Math.cos(a), y, r * Math.sin(a)]; }), (u) => w * (0.7 + 0.6 * u), hot, { n: 14, flat: 0.45, up: [0, 0, 1], over: ['cone', 'hole', 'grass'], tag: 'lava', noShadow: true }); });
  return m;
}
/** A lump of lava thrown out of the top: two follow each other over the same arc, through the place where the still shows it. */
function flying(m, [x, y, z], r, t, loop) {
  for (const k of [0, 0.5]) { const f = k + ((t * loop) % 1) / 2, y0 = TOP - 0.1, rise = (y - y0 + 0.25) / 0.25; m.ball({ at: [x * 2 * f, y0 + rise * f * (1 - f) * 1.0 - 0.5 * f * f, z * 2 * f], r, mat: hot, over: ['puff0', 'puff1', 'puff2', 'hole', 'cone'], noShadow: true, loop }); }
}
/** Melted rock gathers in a chamber under the ground and pushes up the pipe. Each old eruption left a layer of lava and ash. */
function inside(m, { t, loop } = {}) {
  const stone = paint('#c3ccd8', 0.1);
  m.part('layers', () => { for (let k = 0; k < 4; k++) { const y0 = 0.05 + k * 0.4, line = (d) => Array.from({ length: 13 }, (_, i) => { const x = 0.14 + (i / 12) * (R(y0) - 0.2), y = Math.min(TOP - 0.1, 0.06 + (TOP - 0.05) * Math.max(0, 1 - ((x - 0.1) / (R(0) - 0.1)) ** 0.62) - (3 - k) * 0.24 + d); return [x, Math.max(0.05, y)]; }); for (const s of [-1, 1]) m.hose({ pts: line(0).map(([x, y]) => [s * x, y, 0]), r: 0.02, mat: stone, noShadow: true }); } });
  const swell = loop ? 1 + 0.03 * Math.sin(2 * Math.PI * ((t * loop) % 1)) : 1;
  m.part('chamber', () => oval(m, [0, -0.5, 0], [0.92 * swell, 0.3 * swell, 0.6], hot, { n: 56, rows: 28, tag: 'chamber', noShadow: true, loop }));
  m.part('pipe', () => { tube(m, smooth([[0, -0.4, 0], [0.03, 0.3, 0], [-0.02, 1, 0], [0, TOP - 0.05, 0]], 30), (u) => 0.11 + 0.05 * Math.abs(u - 0.5), hot, { n: 24, over: 'chamber', tag: 'pipe', noShadow: true }); tube(m, smooth([[0, 0.35, 0], [0.35, 0.6, 0.1], [0.62, 0.72, 0.2]], 14), 0.055, hot, { n: 16, over: 'pipe', tag: 'side', noShadow: true }); });
  // Bubbles of gas going up with the melted rock.
  const over = ['chamber', 'pipe', 'side'];
  for (const s of [-1, 1]) flow(m, 'chamber', [[s * 0.62, -0.56, 0.3], [s * 0.25, -0.44, 0.25], [0, -0.28, 0.1]], { t, loop, gap: 0.24, r: 0.045, over });
  flow(m, 'pipe', [[0, -0.24, 0.1], [0.03, 0.3, 0.1], [-0.02, 1, 0.1], [0, TOP - 0.05, 0.1]], { t, loop, gap: 0.28, r: 0.06, over });
}

export const views = {
  topics: ['volcano', 'volcanoes', 'volcanos', 'lava', 'magma'],
  whole: { says: 'A volcano is a mountain that hot rock comes out of.' },
  parts: {
    says: 'Hot, runny rock comes out of the top and flows down. Ash goes up in a dark cloud.',
    shows: [
      { name: 'Ash cloud', hue: 'purple', of: ['smoke'], tells: 'It is tiny bits of rock and gas.', at: [-0.07, 3.38, 0] },
      { name: 'Lava', hue: 'orange', of: ['lava', 'fountain'], tells: 'It is rock so hot that it runs.', at: [-0.16, -0.13, 0.67] },
      { name: 'Crater', hue: 'pink', of: ['hole'], tells: 'It is the hole at the top.', at: [0.2, 1.75, 0.02] },
      { name: 'Cone', hue: 'blue', of: ['cone'], tells: 'It is made of old, cold lava.', at: [-0.89, 0.15, -0.05] },
      { name: 'Ground', hue: 'cyan', of: ['ground'], tells: 'It is hard rock and soil.', at: [-0.91, -1.1, -0.05] },
    ],
  },
  inside: {
    says: 'Melted rock waits deep under the ground. Gas bubbles push it up the pipe and out of the top.',
    build: () => { const m = build(); inside(m); return m; },
    motion: { seconds: 6, frames: 24, build: (t) => { const m = build({ t, loop: 6 }); inside(m, { t, loop: 6 }); return m; } },
    shows: [
      { name: 'Lava', hue: 'amber', of: ['fountain'], tells: 'It is what magma is called outside.', at: [-0.05, 1.75, 0.24] },
      { name: 'Pipe', hue: 'pink', of: ['pipe'], tells: 'It is the way up to the top.', at: [0.03, 0.44, 0.05] },
      { name: 'Magma', hue: 'orange', of: ['chamber'], tells: 'It is hot, melted rock under the ground.', at: [-0.41, -0.53, -0.09] },
      { name: 'Old layers', hue: 'cyan', of: ['layers'], tells: 'They are lava from long ago.', at: [-0.98, 0.04, -0.08] },
    ],
  },
};
