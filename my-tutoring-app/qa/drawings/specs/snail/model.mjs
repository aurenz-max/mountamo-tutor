/** A garden snail gliding to the left. One unit is about 5 cm. */
import { Body } from '../../kit/flesh.mjs';
import { add, cross, unit } from '../../kit/solids.mjs';
import { TAU, clamp, ease } from '../../kit/legs.mjs';

const TURNS = 3.6;
export function build(t = 0) {
  const b = new Body(), glide = 0.025 * Math.sin(TAU * t), rock = 0.03 * Math.sin(TAU * t), wave = (x) => 0.006 * Math.sin(TAU * (3 * x + 2 * t));
  // The foot is flat on the ground, with ripples running along it.
  b.tube('foot', [[-0.62 - glide, 0.05, 0, 0.05, 0.13], [-0.4, 0.055, 0, 0.06, 0.16], [0, 0.055, 0, 0.06, 0.165], [0.4, 0.045, 0, 0.05, 0.13], [0.72, 0.028, 0, 0.028, 0.07], [0.9, 0.012, 0, 0.012, 0.02]].map(([x, y, z, r, w]) => [x, y, z, r, w + wave(x)]), { k: 0.04, steps: 10 });
  b.tube('body', [[0.2, 0.12, 0, 0.1, 0.12], [-0.12, 0.17, 0, 0.13, 0.135], [-0.42, 0.17, 0, 0.12, 0.125], [-0.62 - glide, 0.24, 0, 0.1, 0.1], [-0.74 - glide, 0.27, 0, 0.082, 0.085]], { k: 0.06, steps: 9 });
  b.tube('body', [[-0.16, 0.2, 0, 0.13, 0.15], [0.06, 0.19, 0.03, 0.17, 0.215], [0.24, 0.14, 0.02, 0.1, 0.16]], { k: 0.07, steps: 7 }); // the soft collar the shell grows from
  b.tube('body', [[-0.76 - glide, 0.19, 0, 0.05, 0.065]], { k: 0.05 });
  for (const s of [1, -1]) {
    const w = 0.035 * Math.sin(TAU * t + s * 1.2), top = [-0.92 - glide * 1.6 + w * 0.5, 0.62 + 0.02 * Math.sin(TAU * t + s), s * (0.14 + w * 0.6)];
    b.tube('horn', [[-0.74 - glide, 0.32, s * 0.045, 0.032, 0.032], [-0.82 - glide * 1.3, 0.47, s * 0.09, 0.02, 0.02], [...top, 0.017, 0.017]], { k: 0.02, steps: 7 });
    b.eye('eye', [top[0] - 0.003, top[1] + 0.012, top[2]], 0.0275);
    b.tube('horn', [[-0.8 - glide, 0.2, s * 0.05, 0.022, 0.022], [-0.9 - glide, 0.135 + w * 0.3, s * 0.08, 0.0145, 0.0145]], { k: 0.015 });
  }
  // The shell is one tube that winds up and grows as it goes, leaning a little toward the child.
  const c = [0.13, 0.53, 0.0], A = unit([Math.sin(rock * 0.4), 0.28, 0.96]), X = unit(cross([0, 1, 0], A)), Y = cross(A, X), at = (k) => { const a = -1.62 + rock * 0.3 + (1 - k) * TAU * TURNS, R = 0.335 * Math.exp(-(1 - k) * TURNS * 0.56), r = R * 0.66, h = 0.21 * (1 - R / 0.335) ** 1.1 - 0.03; return { p: add(add(add(c, X, R * Math.cos(a)), Y, R * Math.sin(a)), A, h), o: add(add([0, 0, 0], X, Math.cos(a)), Y, Math.sin(a)), r }; };
  b.loft('shell', Array.from({ length: 170 }, (_, i) => { const { p, o, r } = at(i / 169), f = i > 164 ? 1 + 0.05 * (i - 164) / 5 : 1; return Array.from({ length: 30 }, (_, j) => { const a = (j / 30) * TAU; return add(add(p, o, r * f * Math.cos(a)), A, r * f * 0.98 * Math.sin(a)); }); }), { cap: true });
  return b;
}

export const mats = { skin: { color: '#8a7657', gloss: 0.42 }, shell: { color: '#9a6a34', gloss: 0.55 }, band: { color: '#4a2a14', gloss: 0.55 }, eye: { color: '#15100c', gloss: 0.9 } };
export function paint(name, u, up, side, p) {
  if (name === 'eye') return 'eye';
  if (name === 'shell') { // fine growth lines across, and dark bands that follow the winding. `up` is cos, `side` sin of the ring
    const grow = 1 + 0.1 * Math.sin(u * 620) + 0.09 * Math.sin(u * 171 + 2 * Math.sin(u * 60)), a = Math.atan2(side, up), band = Math.max(...[1.25, 0.45, -0.4].map((m) => clamp((0.17 - Math.abs(a - m)) / 0.06)));
    return u > 0.985 ? ['shell', 1.7] : band > 0.5 ? ['band', grow] : ['shell', grow * (1.15 - 0.25 * Math.sin(u * 40) ** 2)];
  }
  const bump = Math.sin(p[0] * 70 + 2 * Math.sin(p[1] * 40)) * Math.sin(p[1] * 75 + p[2] * 40 + 2 * Math.sin(p[0] * 31));
  return ['skin', (1 + 0.16 * bump) * (name === 'horn' ? 0.85 : 1) * (name === 'foot' ? 1.12 : 1 - 0.2 * ease(clamp((p[1] - 0.2) / 0.1)))];
}
export const creature = { view: { from: [-3.6, 1.9, 7.2], to: [-0.02, 0.42, 0], fov: 14, size: 1000 }, motion: { seconds: 2.4, frames: 18 }, still: 0.1, step: 0.05, fill: 0.24, build, mats, paint, base: 'shell', cell: 0.0078 };
export { views } from './views.mjs';
