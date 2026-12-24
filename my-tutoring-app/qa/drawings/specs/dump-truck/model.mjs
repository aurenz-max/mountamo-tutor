/** A three-axle road dump truck facing left, its steel box tipping up. Metres; its left side faces the child. */
import { Model, at, circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { ROCK, dice, lump, through } from '../../kit/parts.mjs';
import { axle, engine, gearbox, hoses, pump, shaft } from '../../kit/workings.mjs';

export const view = { from: [-12.5, 4.6, 15.5], to: [0.6, 1.9, 0], fov: 28, size: 1000 };
const red = paint('#b3141c', 0.58, 0.4), box = paint('#8792a3', 0.4, 0.35), rib = paint('#6f7a8b', 0.4, 0.35), chassis = paint('#1b212b', 0.35, 0.6);
const D = Math.PI / 180, HINGE = [3.75, 1.12];
const tipOf = (t) => through(t, [[0.06, 0], [0.42, 44], [0.68, 44], [0.92, 0]]);
/** Loaded, it tips; the rocks slide out behind; the box comes down. */
export const motion = { seconds: 10, frames: 80, build: (t) => build({ tip: tipOf(t), t }) };

/** `roll`: { t, loop } turns the wheels, for a scene in which it drives. */
export function build({ tip = 38, t, roll = {}, m = new Model() } = {}) {
  m.part('frame', () => {
    for (const z of [-0.5, 0.38]) m.box({ x: [-3.3, 3.95], y: [0.78, 1.04], z: [z, z + 0.12], bevel: 0.015, mat: chassis });
    m.box({ x: [-0.9, -0.1], y: [0.5, 0.98], z: [0.56, 1.14], bevel: 0.04, r: 0.05, mat: M.steel });
    m.rod([0.05, 0.74, 0.86], [1.05, 0.74, 0.86], 0.27, M.chrome, { n: 40, bevel: 0.03 });
    m.box({ x: [3.55, 3.95], y: [0.92, 1.12], z: [-0.62, 0.62], bevel: 0.02, mat: chassis });
  });
  for (const z of [-1, 1]) { wheel(m, -2.55, 0.5, z, 0.3, roll); for (const x of [1.75, 3.1]) wheel(m, x, 0.5, z, 0.56, roll); }
  cab(m);
  bed(m, tip);
  if (t !== undefined) rocks(m, tip, t);
  return m;
}

function wheel(m, x, y, side, width, { t = 0, loop }) {
  const out = side > 0 ? 1.2 : -0.86, back = out - (side > 0 ? width : 0.34), r = 0.5;
  m.part('wheels', () => m.move(at(x, y), () => {
    const tread = Array.from({ length: 120 }, (_, i) => { const a = (i / 120) * 2 * Math.PI, q = i % 4 < 2 ? r : r - 0.018; return [q * Math.cos(a), q * Math.sin(a)]; });
    m.ext({ pts: side > 0 ? tread : circle(r, 40), from: side > 0 ? back : -1.2, to: out, bevel: 0.05, mat: M.rubber, crease: 60 });
    if (side < 0) return;
    m.ext({ pts: circle(0.36, 48), holes: [circle(0.29, 40)], from: out, to: out + 0.014, bevel: 0.006, mat: M.rubber });
    m.ext({ pts: circle(0.285, 44), from: out, to: out + 0.02, bevel: 0.012, mat: M.chrome });
    m.ext({ pts: circle(0.2, 36), from: out + 0.02, to: out + 0.035, bevel: 0.012, mat: M.steel });
    m.ext({ pts: circle(0.1, 28), from: out + 0.035, to: out + 0.1, bevel: 0.02, mat: M.chrome });
    for (let i = 0; i < 10; i++) { const a = ((i + (loop ? (t * loop) % 1 : 0)) / 10) * 2 * Math.PI; m.ext({ pts: circle(0.02, 6, 0.155 * Math.cos(a), 0.155 * Math.sin(a)), from: out + 0.035, to: out + 0.055, mat: M.steel, loop }); }
  }));
}

function cab(m) {
  const seam = (p, z) => m.paint({ p: p.map(q => [...q, z]), n: [0, 0, 1], mat: M.gap, width: 0.02 });
  const arch = (cx, r, a0, a1, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + ((a1 - a0) * i) / n) * D; return [cx + r * Math.cos(a), 0.5 + r * Math.sin(a)]; });
  m.part('cab', () => {
    // The long hood narrows toward the grille.
    m.ext({ pts: round([[-3.62, 0.82], [-1.85, 0.82], [-1.85, 2.02], [-3.48, 1.78], [-3.62, 1.62]], [0.02, 0, 0, 0.12, 0.08]), from: -0.72, to: 0.72, bevel: 0.12, mat: red });
    seam([[-3.4, 1.42], [-1.9, 1.6]], 0.72);
    for (let i = 0; i < 4; i++) m.paint({ p: [[-2.5 + i * 0.12, 1.3], [-2.44 + i * 0.12, 1.3], [-2.44 + i * 0.12, 1.5], [-2.5 + i * 0.12, 1.5]].map(q => [...q, 0.72]), n: [0, 0, 1], mat: M.gap });
    // The cab itself.
    const side = round([[-1.95, 0.7], [-0.72, 0.7], [-0.72, 2.92], [-1.45, 2.92], [-1.88, 2.05], [-1.95, 1.9]], [0.04, 0.05, 0.14, 0.18, 0.05, 0.05]);
    const pane = round([[-1.76, 2.02], [-0.98, 2.02], [-0.98, 2.74], [-1.42, 2.74]], [0.05, 0.06, 0.08, 0.1]);
    m.box({ x: [-1.9, -1.8], y: [1.7, 2.02], z: [-0.96, 0.94], mat: M.black });
    m.box({ x: [-1.9, -0.76], y: [0.72, 1.7], z: [-0.96, 0.96], mat: M.black });
    m.ext({ pts: side, holes: [pane], from: -1.02, to: -0.94, bevel: 0.01, mat: M.black });
    m.box({ x: [-0.8, -0.72], y: [1.75, 2.9], z: [-0.94, 0.94], mat: M.black });
    m.box({ x: [-1.25, -0.88], y: [1.75, 2.35], z: [0.2, 0.7], bevel: 0.05, r: 0.05, mat: M.seat });
    m.ext({ pts: [[-1.87, 2.06], [-1.85, 2.06], [-1.45, 2.86], [-1.47, 2.86]], from: -0.9, to: 0.9, mat: M.glass, convex: false, crease: 5 });
    m.ext({ pts: rect(-1.5, -1.04, -0.7, 1.04), axis: 'y', from: 2.9, to: 2.97, bevel: 0.03, mat: red });
    m.ext({ pts: side, holes: [pane], from: 0.94, to: 1.04, bevel: 0.02, mat: red });
    seam([[-1.86, 0.86], [-0.84, 0.86], [-0.84, 2.84]], 1.04); seam([[-1.86, 0.86], [-1.86, 1.95]], 1.04);
    m.paint({ p: rect(-1.06, 1.72, -0.9, 1.77).map(q => [...q, 1.04]), n: [0, 0, 1], mat: M.chrome });
    m.ext({ pts: pane, from: 0.98, to: 1.0, mat: M.glass });
    for (let i = 0; i < 5; i++) m.rod([-1.48, 3.0, -0.8 + i * 0.4], [-1.42, 3.0, -0.8 + i * 0.4], 0.035, M.amber, { bevel: 0.01 });
  });
  m.part('fenders', () => {
    const out = arch(-2.55, 0.74, 12, 168), inn = arch(-2.55, 0.62, 12, 168).reverse();
    for (const [a, b] of [[-1.2, -0.76], [0.76, 1.22]]) m.ext({ pts: [...out, ...inn], from: a, to: b, bevel: 0.03, mat: red, convex: false, crease: 40 });
    for (let i = 0; i < 2; i++) m.box({ x: [-1.7, -0.9], y: [0.36 + i * 0.3, 0.41 + i * 0.3], z: [0.96, 1.2], bevel: 0.012, mat: M.steel });
  });
  m.part('grille', () => {
    m.box({ x: [-3.7, -3.62], y: [0.86, 1.6], z: [-0.52, 0.52], bevel: 0.03, mat: M.chrome });
    m.box({ x: [-3.72, -3.7], y: [0.94, 1.52], z: [-0.44, 0.44], mat: M.black });
    for (let i = 0; i < 8; i++) m.box({ x: [-3.745, -3.72], y: [0.94, 1.52], z: [-0.42 + i * 0.113, -0.37 + i * 0.113], bevel: 0.006, mat: M.chrome });
    m.box({ x: [-3.9, -3.7], y: [0.5, 0.84], z: [-1.16, 1.16], bevel: 0.05, mat: M.chrome });
  });
  m.part('lights', () => { for (const z of [-0.94, 0.94]) { m.rod([-3.2, 1.02, z], [-3.42, 1.02, z], 0.15, M.chrome, { bevel: 0.02, n: 28 }); m.rod([-3.42, 1.02, z], [-3.44, 1.02, z], 0.12, M.lamp, { bevel: 0.01, n: 28 }); } });
  m.part('exhaust', () => { m.rod([-0.56, 1.0, 0.86], [-0.56, 3.35, 0.86], 0.075, M.chrome, { n: 28 }); m.rod([-0.56, 1.35, 0.86], [-0.56, 2.3, 0.86], 0.12, M.steel, { n: 28, bevel: 0.02 }); });
  m.part('mirrors', () => { m.rod([-1.8, 2.0, 1.04], [-1.98, 2.1, 1.3], 0.016, M.chrome, { n: 8 }); m.box({ x: [-2.02, -1.94], y: [1.95, 2.5], z: [1.2, 1.4], bevel: 0.02, mat: M.chrome }); });
}

/** Each rock lies in the box, slides to the open back as the box tips, falls and comes to rest on the pile. */
function rocks(m, tip, t) {
  const rnd = dice(11), [hx, hy] = HINGE;
  m.part('load', () => {
    for (let i = 0; i < 34; i++) {
      const r = 0.17 + rnd() * 0.15, x0 = -3.8 + (i % 17) * 0.22 + rnd() * 0.1, z = (rnd() - 0.5) * 1.75, y0 = 0.95 + 0.55 * Math.cos((x0 + 2) * 0.75) * (1 - Math.abs(z) * 0.35) + (i % 2) * 0.12;
      const go = 0.24 + ((x0 + 3.8) / 3.8 < 0.5 ? 0.12 : 0) + (1 - (x0 + 3.8) / 3.8) * 0.12 + rnd() * 0.04, out = go + 0.05 + (-x0 / 3.8) * 0.06, land = out + 0.055;
      const inBox = (x, y, k) => { const a = -k * D; return [hx + x * Math.cos(a) - y * Math.sin(a), hy + x * Math.sin(a) + y * Math.cos(a)]; };
      const slide = Math.max(0, Math.min(1, (t - go) / (out - go))), x = x0 + (0.45 - x0) * slide ** 1.7, y = y0 + (r + 0.22 - y0) * Math.min(1, slide * 1.6);
      let p = inBox(x, y, tip), spin = slide * 200;
      const ring = Math.sqrt(rnd()), way = rnd() * 6.28, end = [hx + 1.15 + Math.cos(way) * ring * 1.0, r * 0.8 + (1 - ring) * 0.75];
      if (t > out) { const f = Math.min(1, (t - out) / (land - out)), a = inBox(0.45, r + 0.22, tipOf(out)); p = [a[0] + (end[0] - a[0]) * f, a[1] + (end[1] - a[1]) * f * f]; spin = 200 + f * 160; }
      lump(m, [...p, z], r, i, ROCK, -spin, { when: [0, 0.9], loose: true });
    }
  });
}

function bed(m, tip) {
  const [hx, hy] = HINGE, L = 4.1, W = 1.2, foot = [-0.35, 1.0];
  const P = (x, y) => { const c = Math.cos(-tip * D), s = Math.sin(-tip * D); return [hx + x * c - y * s, hy + x * s + y * c]; };
  // The hoist: three tubes, one inside the next, from the frame to the box's front.
  const head = P(-L - 0.12, 0.8), l = Math.hypot(head[0] - foot[0], head[1] - foot[1]), u = [(head[0] - foot[0]) / l, (head[1] - foot[1]) / l], q = (t) => [foot[0] + u[0] * t, foot[1] + u[1] * t, 0];
  m.part('hoist', () => {
    m.rod(q(l - 1.25), q(l), 0.07, M.chrome, { n: 24, tag: 'h3' });
    m.rod(q((l - 1.25) / 2), q((l + 1.25) / 2), 0.1, M.chrome, { n: 24, tag: 'h2', over: 'h3' });
    m.rod(q(0), q(1.25), 0.13, chassis, { n: 24, bevel: 0.02, over: 'h2' });
  });
  m.move(at(hx, hy, 0, -tip), () => {
    m.part('box', () => {
      for (const z of [-0.2, 0.14]) m.ext({ pts: round([[-L, 0.45], [-L, 1.15], [-L - 0.18, 0.9], [-L - 0.18, 0.7]], 0.04), from: z, to: z + 0.06, bevel: 0.01, mat: rib });
      for (const z of [-0.4, 0.3]) m.box({ x: [-L + 0.1, 0.1], y: [0.0, 0.14], z: [z, z + 0.1], bevel: 0.01, mat: chassis });
      m.box({ x: [-L, 0.18], y: [0.14, 0.2], z: [-W, W], mat: box });
      m.box({ x: [-L, 0.12], y: [0.2, 1.42], z: [-W, -W + 0.06], mat: box });
      m.box({ x: [-L, -L + 0.06], y: [0.2, 1.6], z: [-W + 0.06, W - 0.06], bevel: 0.01, mat: box });
      m.ext({ pts: [[-L - 0.95, 1.62], [-L - 0.95, 1.68], [-L + 0.06, 1.68], [-L + 0.06, 1.6]], from: -W + 0.05, to: W - 0.05, bevel: 0.01, mat: box });
      m.box({ x: [-L, 0.12], y: [0.14, 1.42], z: [W - 0.06, W], bevel: 0.01, mat: box });
      for (let i = 0; i < 7; i++) { const x = -L + 0.04 + i * 0.66; m.ext({ pts: rect(x, 0.16, x + 0.12, 1.36), from: W, to: W + 0.07, bevel: 0.025, mat: rib }); }
      m.box({ x: [-L, 0.14], y: [1.36, 1.46], z: [W, W + 0.08], bevel: 0.02, mat: rib });
      m.box({ x: [-L, 0.14], y: [0.14, 0.24], z: [W, W + 0.08], bevel: 0.02, mat: rib });
    });
    // The tailgate hangs from its top edge, so it stays upright as the box tips.
    m.part('tailgate', () => m.move(at(0.16, 1.4, 0, tip * 0.75), () => { m.box({ x: [0, 0.06], y: [-1.22, 0.02], z: [-W + 0.02, W - 0.02], bevel: 0.01, mat: box }); }));
  });
}

// ── Views ────────────────────────────────────────────────────────────────────
/** The engine turns the back wheels, and it turns a pump that fills the hoist with oil. */
function inside(m) {
  engine(m, { x: [-3.35, -2.05], y: [0.92, 1.66], w: 0.72, n: 6 });
  gearbox(m, { x: [-2.03, -1.3], y: 1.16, r: 0.3 });
  shaft(m, [-1.22, 1.12, 0], [1.6, 0.6, 0], 0.06, 'gears'); shaft(m, [1.9, 0.55, 0], [2.95, 0.55, 0], 0.06, 'gears');
  for (const x of [1.75, 3.1]) axle(m, { x, y: 0.5, w: 0.72, r: 0.08, part: 'gears' });
  pump(m, { x: [-1.4, -0.95], y: 1.55, z: 0.42, r: 0.16 });
  hoses(m, 'hose', [[[-0.96, 1.52, 0.42], [-0.7, 1.4, 0.36], [-0.55, 1.12, 0.25], [-0.4, 1.02, 0.12]]], 0.05);
}
const inBox = (x, y, z, tip = 38) => { const c = Math.cos(-tip * D), s = Math.sin(-tip * D); return [HINGE[0] + x * c - y * s, HINGE[1] + x * s + y * c, z]; };
export const views = {
  whole: { says: 'A dump truck carries rocks and dirt, then tips them out.' },
  parts: {
    says: 'The hoist pushes the box up. The tailgate swings open, and the load slides out.',
    shows: [
      { name: 'Cab', hue: 'blue', of: ['cab', 'fenders', 'grille'], at: [-1.35, 1.45, 1.04], tells: 'It is where the driver sits.' },
      { name: 'Box', hue: 'orange', of: ['box'], at: inBox(-1.9, 0.8, 1.2), tells: 'It holds the rocks and dirt.' },
      { name: 'Tailgate', hue: 'pink', of: ['tailgate'], at: [4.62, 1.5, 1.18], tells: 'It swings open to let rocks out.' },
      { name: 'Hoist', hue: 'purple', of: ['hoist'], at: [0.42, 3.05, 0.1], put: [30, 28], tells: 'It pushes the box up.' },
      { name: 'Wheels', hue: 'cyan', of: ['wheels'], at: [1.75, 0.85, 1.2], tells: 'They roll the heavy truck along.' },
      { name: 'Exhaust pipe', hue: 'amber', of: ['exhaust'], at: [-0.56, 2.9, 0.92], put: [18, 38], tells: 'It lets the engine smoke out.' },
    ],
  },
  inside: {
    says: 'The engine turns a pump. The pump pushes oil into the hoist. The hoist grows longer and tips the box.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Engine', hue: 'amber', of: ['engine'], at: [-2.7, 1.5, 0.35], tells: 'It makes the power.' },
      { name: 'Gears', hue: 'blue', of: ['gears'], at: [-1.75, 1.3, 0.27], put: [34, 97], tells: 'They turn the back wheels.' },
      { name: 'Oil pump', hue: 'purple', of: ['pump'], at: [-1.15, 1.58, 0.56], tells: 'It pushes oil into the hoist.' },
      { name: 'Hose', hue: 'cyan', of: ['hose'], at: [-0.6, 1.2, 0.3], tells: 'It carries the oil.' },
      { name: 'Hoist', hue: 'orange', of: ['hoist'], at: [0.14, 2.32, 0.1], put: [30, 26], tells: 'It gets longer and lifts the box.' },
    ],
  },
};
