/** A lighthouse on a rock. Metres divided by eight. */
import { at, circle, turnY, Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, decal, tube, turned } from '../../kit/shapes.mjs';
import { lump, ROCK } from '../../kit/parts.mjs';

export const view = { from: [-2.6, 2.6, 11], to: [0, 1.62, 0], fov: 21, size: 800 };
const red = paint('#b8141f', 0.35), white = paint('#dfe4ec', 0.35), iron = paint('#232a36', 0.45), light = { color: '#ffe48a', glow: 1.3, gloss: 0 }, glass = { color: '#ffd978', glow: 0.5, gloss: 0.9 };
const BEAM = { color: '#ffe48a', glow: 1.2, gloss: 0, clear: true, solid: 0.4 };
const R = (y) => 0.56 - 0.2 * ((y - 0.3) / 2.2), LOW = 0.3, HIGH = 2.5;

/** `t`: two beams of light turn round, one opposite the other. One sweeps past the front while the other passes behind. */
export function build(t) {
  const m = new Model(), N = 5;
  m.part('rock', () => { for (const [x, y, z, r, i] of [[-0.62, 0.1, 0.12, 0.36, 1], [0.62, 0.1, 0.1, 0.38, 2], [-0.2, 0.08, 0.6, 0.34, 3], [0.36, 0.08, 0.56, 0.36, 4], [0, 0.12, 0, 0.6, 5], [-0.95, 0.04, 0.3, 0.2, 6], [0.98, 0.04, 0.3, 0.2, 7]]) lump(m, [x, y, z], r, i, ROCK, i * 31, { tag: 'rock' }); });
  m.part('tower', () => { for (let k = 0; k < N; k++) { const a = LOW + (k / N) * (HIGH - LOW), b = LOW + ((k + 1) / N) * (HIGH - LOW); turned(m, [[R(a), a], [R(b), b]], { n: 64, mat: k % 2 ? red : white, tag: `band${k}`, over: ['rock', ...Array.from({ length: k }, (_, i) => `band${i}`)] }); } });
  const all = ['rock', 'band0', 'band1', 'band2', 'band3', 'band4'], on = (a, y, k = 1.012) => [R(y) * k * Math.sin(a), y, R(y) * k * Math.cos(a)];
  m.part('door', () => decal(m, [[-0.3, 0.32], [0.12, 0.32], [0.12, 0.66], [0.04, 0.76], [-0.09, 0.8], [-0.22, 0.76], [-0.3, 0.66]], [-0.09, 0.55], on, paint('#1c5fa8', 0.4), { over: all }));
  m.part('windows', () => { for (const y of [1.08, 1.56, 2.02]) decal(m, circle(1, 24).map(([x, z]) => [-0.1 + 0.16 * x, y + 0.085 * z]), [-0.1, y], on, { color: '#ffd978', glow: 0.6, gloss: 0.5 }, { over: all }); });
  m.part('balcony', () => { turned(m, [[0.38, HIGH - 0.02], [0.52, HIGH + 0.03], [0.54, HIGH + 0.09], [0.001, HIGH + 0.09]], { n: 56, mat: iron, over: all, tag: 'deck' }); for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * Math.PI, p = [0.5 * Math.cos(a), HIGH + 0.09, 0.5 * Math.sin(a)]; m.rod(p, [p[0], HIGH + 0.3, p[2]], 0.011, iron, { n: 6, over: Math.sin(a) > 0 ? ['deck', 'lantern', 'roof', 'light'] : 'deck', tag: Math.sin(a) > 0 ? 'near' : 'far', noShadow: true }); } tube(m, circle(0.5, 48).map(([x, z]) => [x, HIGH + 0.3, z]), 0.014, iron, { n: 8, loop: true, up: [0, 1, 0], tag: 'rail', over: ['deck', 'lantern', 'light'], noShadow: true }); });
  m.part('light', () => { turned(m, [[0.29, HIGH + 0.09], [0.29, HIGH + 0.52]], { n: 48, mat: glass, over: ['deck', 'far'], tag: 'lantern' }); decal(m, circle(1, 28).map(([x, y]) => [-0.15 + 0.52 * x, HIGH + 0.31 + 0.13 * y]), [-0.15, HIGH + 0.31], (a, y) => [0.295 * Math.sin(a), y, 0.295 * Math.cos(a)], light, { over: 'lantern', tag: 'light', noShadow: true }); });
  m.part('roof', () => { turned(m, [[0.36, HIGH + 0.5], [0.36, HIGH + 0.55], [0.2, HIGH + 0.76], [0.001, HIGH + 0.86]], { n: 48, mat: red, over: ['lantern', 'deck', 'far', 'light'], tag: 'roof' }); m.ball({ at: [0, HIGH + 0.9, 0], r: 0.055, mat: iron, over: 'roof' }); });
  // A beam is one piece while it is in front and another while it is behind, and they change places at the sides.
  if (t !== undefined) for (const near of [true, false]) {
    const line = (r) => Array.from({ length: 28 }, (_, i) => { const b = (i / 28) * 2 * Math.PI; return [r * Math.cos(b), r * Math.sin(b)]; });
    for (const k of [0, 1]) m.part('light', () => m.move(at(0, HIGH + 0.31, 0).multiply(turnY(k * 180 + t * 360)), () => mesh(m, [[0.2, 0.09], [0.8, 0.14], [1.4, 0.19], [1.4, 0.001]].map(([x, r]) => line(r).map(([p, q]) => [x, p, q])), { mat: BEAM, noShadow: true, when: near === (k === 1) ? [0, 0.5] : [0.5, 1], tag: near ? 'near beam' : 'far beam', ...(near ? { over: ['lantern', 'light', 'roof', 'deck', 'near', 'far', 'rail', ...all] } : {}) })));
    if (!near) for (const s of m.solids) if (s.tag !== 'far beam') s.over = [...[s.over ?? []].flat(), 'far beam'];
  }
  return m;
}
export const motion = { seconds: 8, frames: 40, build };

/** The stair goes round the wall to the lamp. The lens is a stack of glass rings that bends the light into one flat beam. */
function inside(m) {
  const pale = paint('#c3ccd8', 0.3), turns = 3.2, n = 58;
  m.part('stairs', () => { for (let i = 0; i < n; i++) { const u = i / n, a = u * turns * 2 * Math.PI + 1.2, y = 0.36 + u * 2.06, r = R(y) - 0.05; mesh(m, [[0.05, 0], [r, 0]].map(([q]) => [-0.14, 0.14].map(d => [q * Math.cos(a + d), y, q * Math.sin(a + d)])), { mat: pale, ring: false, noShadow: true }); } m.rod([0, 0.34, 0], [0, HIGH, 0], 0.035, pale, { noShadow: true }); });
  m.part('lens', () => turned(m, Array.from({ length: 36 }, (_, i) => { const u = i / 35; return [0.14 + 0.07 * Math.sin(u * Math.PI) + 0.012 * Math.sin(u * 40), HIGH + 0.14 + 0.32 * u]; }), { n: 40, mat: pale, noShadow: true, tag: 'lens' }));
  m.part('beam', () => { for (const s of [-1, 1]) m.ext({ pts: [[s * 0.24, HIGH + 0.26], [s * 1.15, HIGH + 0.12], [s * 1.15, HIGH + 0.48], [s * 0.24, HIGH + 0.34]], from: 0, to: 0.01, mat: light, noShadow: true, over: 'lens' }); });
}

export const views = {
  topics: ['lighthouse', 'lighthouses'],
  whole: { says: 'A lighthouse shines at night to help ships.' },
  parts: {
    says: 'The light is at the top, so ships can see it from far away.',
    shows: [
      { name: 'Roof', hue: 'purple', of: ['roof'], tells: 'It keeps the rain off the light.', at: [0, 3.19, 0.01] },
      { name: 'Light', hue: 'amber', of: ['light'], tells: 'It shines out over the sea.', at: [-0.02, 2.67, 0.16] },
      { name: 'Balcony', hue: 'cyan', of: ['balcony'], tells: 'It is for cleaning the windows.', at: [0.38, 2.54, 0.1] },
      { name: 'Tower', hue: 'blue', of: ['tower', 'windows'], tells: 'It is tall and strong in storms.', at: [-0.04, 1.2, 0.19] },
      { name: 'Door', hue: 'pink', of: ['door'], tells: 'It is the way in.', at: [-0.05, 0.43, 0.55] },
      { name: 'Rock', hue: 'orange', of: ['rock'], tells: 'It is hard, and ships must keep away.', at: [-0.02, -0.08, 0.29] },
    ],
  },
  inside: {
    says: 'The stairs go round and round up to the lamp. A big glass lens turns the light into a long, bright beam.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Beam', hue: 'amber', of: ['beam'], tells: 'It is light that reaches far-off ships.', at: [-0.95, 2.81, -0.22] },
      { name: 'Lens', hue: 'pink', of: ['lens'], tells: 'It is thick glass that bends light.', at: [0.05, 2.8, 0.01] },
      { name: 'Stairs', hue: 'cyan', of: ['stairs'], tells: 'They go round and round to the top.', at: [0.2, 0.91, 0.1] },
    ],
  },
};
