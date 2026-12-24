/** A fire extinguisher. Decimetres divided by 1.5. */
import { at, circle, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { smooth, mesh, decal, tube } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(1.9, { up: 1, side: 1.4 });

export function build() {
  const m = new Laid(), red = paint('#c5161f', 0.75), black = paint('#262d3a', 0.5);
  m.part('tank', () => { m.lathe({ line: smooth([[0.62, 0], [0.7, 0.06], [0.7, 0.4], [0.7, 2.2], [0.68, 2.5], [0.5, 2.8], [0.25, 2.95], [0.2, 3.02]], 40), n: 64, mat: red }); m.lathe({ line: [[0.71, 0.1], [0.72, 0.14], [0.72, 0.26], [0.71, 0.3]], n: 60, mat: black }); });
  m.part('label', () => { const on = (u, v, r = 0.706) => [r * Math.sin(u), v, r * Math.cos(u)], patchAt = (u0, u1, v0, v1, mat, r) => mesh(m, [0, 1, 2].map(i => Array.from({ length: 15 }, (_, j) => on(u0 + ((u1 - u0) * j) / 14, v0 + ((v1 - v0) * i) / 2, r))), { mat, ring: false, noShadow: true }); patchAt(-0.8, 0.75, 0.75, 1.95, paint('#e6e8ec', 0.4)); const fl = smooth([[0, 1.75], [0.22, 1.45], [0.32, 1.2], [0.2, 0.98], [0, 0.92], [-0.2, 0.98], [-0.32, 1.2], [-0.12, 1.4]], 40, true); decal(m, fl, [0, 1.25], (u, v) => on(u, v, 0.712), paint('#e07a12', 0.4), { noShadow: true }); decal(m, fl.map(([u, v]) => [u * 0.5, 0.95 + (v - 0.92) * 0.55]), [0, 1.1], (u, v) => on(u, v, 0.717), paint('#f2c93a', 0.4), { noShadow: true }); });
  m.part('valve', () => { m.lathe({ line: [[0.22, 2.98], [0.22, 3.2], [0.15, 3.24], [0.15, 3.36]], n: 32, mat: M.steel }); m.ext({ pts: circle(0.13, 28, -0.02, 3.13), from: 0.18, to: 0.3, bevel: 0.02, mat: paint('#e6e9ee', 0.5) }); });
  m.part('handle', () => { m.ext({ pts: round([[-0.25, 3.3], [0.95, 3.22], [1.0, 3.34], [-0.2, 3.44]], 0.05), from: -0.1, to: 0.1, bevel: 0.03, mat: black }); m.ext({ pts: round([[-0.25, 3.46], [0.98, 3.78], [0.95, 3.92], [-0.3, 3.62]], 0.05), from: -0.1, to: 0.1, bevel: 0.03, mat: red }); m.hose({ pts: [...circle(0.12, 16), [0.12, 0]].map(([x, y]) => [-0.42 + x, 3.5 + y, 0.05]), r: 0.025, mat: M.chrome }); });
  m.part('hose', () => { tube(m, smooth([[-0.2, 3.25, 0.05], [-0.75, 3.3, 0.15], [-1.12, 2.75, 0.25], [-1.08, 1.9, 0.35], [-0.95, 1.3, 0.45]], 34), 0.085, black, { n: 16 }); m.move(at(-0.95, 1.32, 0.45, -8), () => m.lathe({ line: [[0.24, -0.72], [0.23, -0.68], [0.11, -0.05], [0.12, 0.05]], n: 30, mat: black })); });
  return m;
}

// ── Views ────────────────────────────────────────────────────────────────────
/** Squeezed gas at the top pushes the water down, and up the tube in the middle. The front is cut away. Laid far to near. */
function inside(m) {
  const half = (r) => Array.from({ length: 25 }, (_, i) => { const a = Math.PI * i / 24; return [r * Math.cos(a), r * Math.sin(a)]; });
  m.part('water', () => m.ext({ pts: half(0.62), axis: 'y', from: 0.1, to: 1.75, bevel: 0.03, mat: M.steel }));
  m.part('gas', () => m.ext({ pts: half(0.6), axis: 'y', from: 1.79, to: 2.6, bevel: 0.03, mat: M.steel }));
  m.part('tube', () => { m.rod([0, 0.3, 0.12], [0, 3.3, 0.12], 0.075, M.steel, { n: 18 }); m.lathe({ line: [[0.13, 0.16], [0.13, 0.3]], mat: M.steel, n: 24 }); });
}
export const views = {
  whole: { says: 'A fire extinguisher is a red can that puts out small fires.' },
  parts: {
    says: 'A grown-up pulls the pin, points the hose at the fire and squeezes the handle.',
    shows: [
      { name: 'Pin', hue: 'pink', of: [(s) => s.part === 'handle' && !!s.hose], at: [-0.54, 3.5, 0.05], tells: 'It stops it spraying by accident.' },
      { name: 'Handle', hue: 'amber', of: ['handle'], at: [0.6, 3.7, 0.1], tells: 'It lets the spray out when squeezed.' },
      { name: 'Gauge', hue: 'purple', of: ['valve'], at: [-0.02, 3.13, 0.3], put: [78, 26], tells: 'It shows if it is ready.' },
      { name: 'Hose', hue: 'cyan', of: ['hose'], at: [-1.1, 2.1, 0.4], tells: 'It points the spray at the fire.' },
      { name: 'Tank', hue: 'blue', of: ['tank', 'label'], at: [0.45, 2.2, 0.5], tells: 'It holds the spray inside.' },
    ],
  },
  inside: {
    says: 'Gas is squeezed in at the top. It pushes the water up the tube and out of the hose.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Handle', hue: 'pink', of: [(s) => s.part === 'handle' && !s.hose], at: [0.6, 3.7, 0.1], tells: 'It opens the way out.' },
      { name: 'Gas', hue: 'amber', of: ['gas'], at: [0.35, 2.3, 0], tells: 'It pushes hard on the water.' },
      { name: 'Water', hue: 'blue', of: ['water'], at: [0.38, 1.1, 0], tells: 'It puts the fire out.' },
      { name: 'Tube', hue: 'cyan', of: ['tube', 'hose'], at: [-1.1, 2.1, 0.4], tells: 'It carries the water out.' },
    ],
  },
};
