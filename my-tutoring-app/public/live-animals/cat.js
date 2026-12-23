/** A grey tabby cat that sits, lies, arches its back, bats with a paw and purrs. Drawn at about four and a half times life size. */
import { lathe, put, wave } from './alive.js';
import { legs } from './body.js';
import { Rig, add3, axes, clamp, ease, mix, mix3, place, spin, unit3 } from './rig.js';

const PLAN = {
  paw: 0.92, fore: { blade: [-0.34, 1.02], point: [-0.5, 0.8], bones: [0.245, 0.36], meta: 0.17, z: 0.078, wide: 0.1, flesh: 0.82, bone: 0.82 },
  hind: { hip: [0.48, 0.86], bones: [0.31, 0.34], meta: 0.22, z: 0.088, wide: 0.08, flesh: 0.95, bone: 0.86 },
};
export const STANCES = {
  stand: { cx: -0.3, cy: 0.86, cp: 0, px: 0.42, py: 0.87, pp: 0, bend: 0, np: 38, hp: -6, fx: -0.42, ff: 86, hx: 0.5, hf: 78, tail: 52, curl: 60, splay: 0, wrap: 0 },
  sit: { cx: -0.2, cy: 0.79, cp: 34, px: 0.2, py: 0.31, pp: 56, bend: 0.05, np: 64, hp: -8, fx: -0.36, ff: 86, hx: -0.02, hf: 7, tail: -10, curl: 0, splay: 1, wrap: 1 },
  lie: { cx: -0.3, cy: 0.27, cp: 6, px: 0.34, py: 0.225, pp: -4, bend: 0.07, np: 46, hp: -8, fx: -0.84, ff: 4, hx: 0.0, hf: 5, tail: -8, curl: 0, splay: 1.1, wrap: 1 },
  arch: { cx: -0.27, cy: 0.88, cp: -12, px: 0.34, py: 0.92, pp: 14, bend: 0.13, np: 34, hp: 2, fx: -0.38, ff: 90, hx: 0.42, hf: 84, tail: 80, curl: 24, splay: 0, wrap: 0 },
};
export const REST = { stance: { stand: 1 }, jaw: 26, earOut: 0, straight: 1 };

export function pose(P = {}) {
  const g = new Rig(), W = P.stance ?? { stand: 1 }, B = {}; let sum = 0; for (const k in W) sum += W[k];
  for (const k in STANCES.stand) { B[k] = 0; for (const w in W) B[k] += (STANCES[w][k] * W[w]) / (sum || 1); }
  const { yaw = 0, pitch = 0, tilt = 0, neck = 0, reach = 0, jaw = 0, tongue = 0, brow = 0, smile = 0, sniff = 0, earBack = 0, earTurn = 0, earFlat = 0, whisk = 0, wag = 0, wagTip = 0, tailUp = 0, breath = 0, blink = 0, squint = 0, lookYaw = 0, lookPitch = 0, lean = 0, dip = 0, nudge = 0, twist = 0, roll = 0, sway = 0, straight = 0, hump = 0 } = P;
  const C = place([B.cx - nudge * 0.6, B.cy - dip * 0.6, lean], axes(twist, B.cp, roll)), Q = place([B.px - nudge * 0.25, B.py - dip * 0.1, lean * 0.35 + sway], axes(-sway * 60, B.pp, roll * 0.5));
  const c = (x, y, z = 0) => C(-0.3 - x, y - 0.86, z), q = (x, y, z = 0) => Q(0.42 - x, y - 0.87, z), arch = B.bend + hump;
  const trunk = (x, y, z = 0) => { const t = ease((x + 0.26) / 0.64), p = mix3(c(x, y, z), q(x, y, z), t); return add3(p, unit3(mix3(C.A.u, Q.A.u, t)), arch * 4 * t * (1 - t)); };
  const air = 1 + 0.035 * breath, s0 = C.A.s, s1 = Q.A.s;
  g.tube('trunk', [[-0.54, 0.87, 0.12, 0.092], [-0.43, 0.865, 0.19, 0.135], [-0.25, 0.86, 0.215 * air, 0.16 * air], [-0.02, 0.855, 0.22 * air, 0.178 * air], [0.22, 0.875, 0.21 * air, 0.172], [0.44, 0.9, 0.195, 0.152], [0.58, 0.89, 0.155, 0.122], [0.65, 0.88, 0.09, 0.078]].map(([x, y, r, w]) => [...trunk(x, y), r, w]), { k: 0.05, steps: 10, axis: [-0.54, -0.43, -0.25, -0.02, 0.22, 0.44, 0.58, 0.65].map(x => unit3(mix3(s0, s1, ease((x + 0.26) / 0.64)))) });

  const H0 = axes(yaw, B.hp + pitch, tilt), nA = axes(yaw * 0.5 + twist * 0.5, B.np + neck + pitch * 0.3 - dip * 60), base = c(-0.42, 0.95), o = add3(base, nA.f, 0.37 + reach), H = place(o, H0), side = (t) => unit3(mix3(s0, H0.s, t)), back = add3(o, H0.f, -0.05);
  g.tube('neck', [[...c(-0.34, 0.92), 0.19, 0.135], [...mix3(base, back, 0.12), 0.172, 0.13], [...mix3(base, back, 0.45), 0.146, 0.122], [...mix3(base, back, 0.75), 0.132, 0.12], [...back, 0.128, 0.125]], { k: 0.07, steps: 8, axis: [side(0), side(0.15), side(0.45), side(0.75), side(1)] });

  // A cat's head is a ball with a short face; the eyes look nearly straight ahead.
  const T = (name, st, o) => g.tube(name, st.map(([f, u, z, r, w]) => [...H(f, u, z), r, w]), { k: 0.03, axis: H0.s, fwd: st.length === 1 ? H0.f : null, ...o }), wr = 0.004 * sniff;
  T('head', [[-0.03, 0.0, 0, 0.142, 0.15], [0.05, 0.008, 0, 0.142, 0.166], [0.13, -0.004, 0, 0.118, 0.142]], { steps: 7 });
  T('bridge', [[0.15, 0.0, 0, 0.075, 0.07], [0.215, -0.024, 0, 0.05, 0.045], [0.252, -0.034 + wr, 0, 0.034, 0.034]], { k: 0.045 });
  T('nose', [[0.279, -0.034 + wr * 2, 0, 0.0135, 0.024], [0.286, -0.043 + wr * 2, 0, 0.01, 0.013]], { k: 0.006 });
  const J = place(H(0.06, -0.085), spin(H0, 's', jaw)), JT = (name, st, o) => g.tube(name, st.map(([f, u, z, r, w]) => [...J(f, u, z), r, w]), { k: 0.018, axis: J.A.s, ...o });
  JT('jaw', [[0.0, -0.02, 0, 0.058, 0.085], [0.08, -0.024, 0, 0.034, 0.066], [0.145, -0.018, 0, 0.027, 0.042], [0.182, -0.013, 0, 0.021, 0.026]], { steps: 6 });
  const lol = clamp(tongue); JT('tongue', [[0.05, 0.0, 0, 0.01, 0.026], [0.12, 0.005, 0, 0.01, 0.027], [0.155 + 0.03 * lol, 0.008 + 0.01 * lol, 0, 0.01, 0.025], [0.17 + 0.06 * lol, 0.01 + 0.03 * lol, 0, 0.0085, 0.014]], { k: 0.003, steps: 5 });
  for (const s of [1, -1]) {
    const S = s > 0 ? 'L' : 'R', n = (x) => `${x} ${S}`;
    T(n('pad'), [[0.19, -0.072 + 0.006 * smile, s * (0.042 + 0.004 * smile), 0.043, 0.042], [0.242, -0.07 + wr, s * 0.028, 0.036, 0.034]], { k: 0.018 });
    T(n('cheek'), [[0.06, -0.05 + 0.01 * smile, s * 0.106, 0.078, 0.058]], { k: 0.05 });
    T(n('brow'), [[0.142, 0.078 + brow * 0.01, s * 0.05, 0.024, 0.03], [0.108, 0.074 + brow * 0.008, s * 0.094, 0.022, 0.024]], { k: 0.035 });
    T(n('nostril'), [[0.293, -0.037 + wr * 2, s * 0.013, 0.005, 0.0055]], { k: 0.003, cut: true });
    T(n('socket'), [[0.187, 0.022, s * 0.079, 0.034, 0.037]], { k: 0.012, cut: true });
    const E0 = spin(H0, 'u', s * 25), shut = clamp(blink), e = H(0.158 - 0.003 * shut, 0.02, s * 0.07), ly = clamp(lookYaw, -28, 28), lp = clamp(lookPitch, -20, 22), half = clamp(squint), slant = spin(E0, 'f', s * 9);
    g.part('eye', place(e, spin(spin(E0, 'u', ly), 's', -lp)), 0.044);
    g.part('lid', place(e, spin(slant, 's', -(mix(mix(52, 20, half) + brow * 5 + lp * 0.4, -12, shut)))), 0.0475 + 0.0025 * shut); g.part('lidLow', place(e, spin(slant, 's', -(mix(mix(-46, -13, half) + lp * 0.3, -11, shut)))), 0.0472 + 0.0022 * shut);
    g.part('whiskers', place(H(0.232, -0.068, s * 0.052), (() => { const A = spin(spin(H0, 'u', s * (70 - whisk * 22)), 's', -4 - whisk * 4); return s > 0 ? A : { f: A.f, u: A.u, s: A.s.map(v => -v) }; })()), 1);
    // Ears turn toward a sound one at a time, and fold flat when it is not pleased.
    const R = spin(spin(spin(H0, 'f', -s * (13 + earFlat * 50)), 'u', s * (24 + earBack + (s > 0 ? earTurn : -earTurn))), 's', earFlat * -18), ear = place(H(0.0 - earFlat * 0.02, 0.1, s * 0.098), R);
    g.tube(n('ear'), [[0, -0.03, 0, 0.034, 0.088], [0.0, 0.04, 0, 0.03, 0.076], [-0.004, 0.1, 0, 0.023, 0.053], [-0.01, 0.155, 0, 0.016, 0.031], [-0.015, 0.19, 0, 0.01, 0.012]].map(([f, u, z, r, w]) => [...ear(f, u, z), r, w]), { k: 0.022, steps: 6, axis: R.s });
    g.tube(n('hollow'), [[0.034, 0.0, 0, 0.026, 0.056], [0.03, 0.05, 0, 0.024, 0.053], [0.021, 0.1, 0, 0.018, 0.034], [0.01, 0.14, 0, 0.012, 0.014]].map(([f, u, z, r, w]) => [...ear(f, u, z), r, w]), { k: 0.008, steps: 5, axis: R.s, cut: true });
  }
  legs(g, P, B, PLAN, c, q);

  // The tail curls round the feet when it sits, and stands up when it is glad.
  const tail = [[...q(0.6, 0.97), 0.052, 0.05]]; let p = tail[0].slice(0, 3); const n = 9;
  for (let i = 1; i <= n; i++) {
    const w = i / n, turn = straight ? 0 : B.wrap * 200 * ease(w * 1.05), y = wag * (0.2 + 0.6 * w) + wagTip * w * w * 1.4 + turn, up = (straight ? 12 : (B.tail + tailUp + (B.curl * (1 - B.wrap)) * Math.max(0, w - 0.55) * 1.5)) * (1 - B.wrap * 0.3), A = axes(180 - y, up); p = add3(p, A.f, 0.098); const r = mix(0.046, 0.02, w ** 1.8) * (i === n ? 0.6 : 1); if (p[1] < r + 0.01) p[1] = r + 0.01; tail.push([...p, r, r]);
  }
  g.tube('tail', tail, { k: 0.045, steps: 5, axis: tail.map(() => Q.A.s) });
  g.head = H; g.chest = C; g.mouth = H(0.25, -0.1); g.brow = H(0.16, 0.02); g.base = base; g.nose = H(0.28, -0.04);
  return g;
}

const lerpc = (a, b, t) => a.map((v, i) => mix(v, b[i], clamp(t)));
const COAT = [0.56, 0.51, 0.45], PALE = [0.8, 0.76, 0.69], PINK = [0.62, 0.4, 0.37], DARK = [0.07, 0.055, 0.05], GUM = [0.5, 0.2, 0.2];
/** Stripes are drawn by the player (`look.mark`): `band` says where along the pattern a spot is, `bumps` how strong the stripe is there. */
export function paint({ name, p, n, u, head, hn }) {
  const part = name.replace(/^(LF|RF|LH|RH) | (L|R)$/g, ''); let rgb = COAT, fur = 0.026, flow = [0.92, -0.38, 0], band = 0, bumps = 0; const gloss = 0.22;
  if (/trunk|neck|shoulder|thigh|ham|arm$|triceps/.test(part)) {
    const low = clamp((0.74 - p[1]) / 0.1) * (part === 'trunk' ? 1 : 0); rgb = lerpc(COAT, PALE, low * 0.8 + (part === 'neck' ? clamp((-0.5 - p[0]) / 0.12) * clamp((1.02 - p[1]) / 0.14) : 0)); fur = part === 'neck' ? 0.036 : low > 0.4 ? 0.034 : 0.027; band = clamp((p[0] + 0.85) / 1.6); bumps = 0.95 * (1 - low) * clamp((p[1] - 0.52) / 0.18) * (part === 'neck' ? clamp((p[1] - 0.98) / 0.12) : clamp((p[0] + 0.52) / 0.1)); if (/shoulder|thigh|ham|arm$|triceps/.test(part)) flow = [0.4, -0.9, 0];
  }
  if (/forearm|wrist|gaskin|heel|hock/.test(part)) { fur = 0.015; flow = [0.15, -1, 0]; band = clamp(p[1] / 1.6); bumps = 0.75 * clamp((p[1] - 0.2) / 0.1); rgb = lerpc(COAT, PALE, 0.25); }
  if (/paw|toe/.test(part)) { fur = 0.01; flow = [-0.8, -0.5, 0]; rgb = PALE; if (n[1] < -0.55) { rgb = PINK; fur = 0; } }
  if (part === 'claw') return { rgb: PALE, fur: 0.004, gloss: 0.3, flow };
  if (part === 'tail') { fur = 0.034; flow = [1, 0, 0]; band = clamp((p[0] - 0.5) / 1.6 * 1.25); bumps = 0.9; if (u > 0.9) { bumps = 0; rgb = [0.22, 0.19, 0.17]; } }
  if (part === 'ear') { const inner = hn[0] > 0.12 && u > 0.1; if (inner) return { rgb: lerpc(PINK, COAT, clamp((u - 0.7) / 0.25)), fur: 0.004, gloss: 0.25, flow: [0, 1, 0] }; fur = 0.011; flow = [0.2, 1, 0]; rgb = lerpc(COAT, DARK, clamp((u - 0.6) / 0.5) * 0.7); }
  if (head && /head|cheek|brow|bridge|pad|jaw/.test(part)) {
    const [f, up, s] = head, a = Math.abs(s); fur = mix(0.024, 0.006, clamp((f - 0.04) / 0.13)); if (part === 'cheek') fur = mix(0.034, 0.012, clamp((f - 0.06) / 0.1)); flow = [1, up > 0 ? 0.35 : -0.35, Math.sign(s) * 0.7];
    const eye = Math.hypot(f - 0.182, (up - 0.022) * 1.05, a - 0.079); rgb = lerpc(rgb, PALE, clamp(1 - (eye - 0.05) / 0.02) * 0.75 + clamp((-0.035 - up) / 0.03) * 0.9 * clamp((f - 0.06) / 0.08)); rgb = lerpc(rgb, DARK, 1 - (eye - 0.037) / 0.01); if (eye < 0.05) fur = 0.003; if (part === 'pad' || (part === 'jaw' && f > 0.1)) { rgb = PALE; fur = 0.006; }
    band = clamp(a / 0.22); bumps = up > 0.045 && f < 0.2 ? 0.85 * clamp((up - 0.05) / 0.03) : 0; if (part === 'bridge') { rgb = lerpc(COAT, [0.6, 0.42, 0.33], clamp((f - 0.16) / 0.1) * 0.5); fur = 0.004; }
    if (part === 'cheek' || (part === 'head' && up < 0.045 && a > 0.1)) { band = clamp((up + 0.2) / 0.4); bumps = 0.7 * clamp((a - 0.1) / 0.03) * clamp((0.13 - f) / 0.05); }
    if (part === 'jaw' && hn[1] > 0.3) return { rgb: GUM, fur: 0, gloss: 0.5, flow }; if (part === 'pad' && hn[1] < -0.55 && a < 0.04) return { rgb: GUM, fur: 0, gloss: 0.4, flow };
  }
  if (part === 'tongue') return { rgb: [0.85, 0.42, 0.42], fur: 0, gloss: 0.45, flow };
  if (part === 'nose') return { rgb: PINK, fur: 0, gloss: 0.4, flow };
  return { rgb, fur, gloss, flow, band, bumps };
}
/** Five long hairs in a fan, growing forward along f. */
function whiskers() {
  const pos = [], nor = [], tri = [];
  for (let k = 0; k < 9; k++) {
    const row = k % 3, a = (k / 8 - 0.5) * 0.75, len = 0.25 - 0.035 * Math.abs(k - 4) * 0.5, base = pos.length / 3;
    for (let i = 0; i <= 8; i++) { const t = i / 8, r = 0.0021 * (1 - t * 0.8), y = (k - 4) * 0.0055 + Math.sin(a) * len * t - 0.05 * t * t, x = -0.012 + Math.cos(a) * len * t, z = (row - 1) * 0.008 + 0.02 * t * t; for (let j = 0; j < 4; j++) { const q = (j / 4) * Math.PI * 2; pos.push(x, y + r * Math.cos(q), z + r * Math.sin(q)); nor.push(0, Math.cos(q), Math.sin(q)); } }
    for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { const p = base + i * 4 + j, q = base + i * 4 + ((j + 1) % 4); tri.push(p, p + 4, q, q, p + 4, q + 4); }
  }
  return { pos, nor, tri };
}
function fish() {
  const n = 20, rows = 18, pos = [], nor = [], tri = [];
  for (let i = 0; i <= rows; i++) { const t = i / rows, tail = clamp((t - 0.72) / 0.28), h = t < 0.76 ? 0.19 * Math.sin(Math.PI * clamp(t / 0.86) ** 0.8) + 0.008 : mix(0.075, 0.2, ease(tail)), w = t < 0.76 ? h * 0.5 : mix(0.032, 0.012, tail); for (let j = 0; j < n; j++) { const q = (j / n) * Math.PI * 2; pos.push(t - 0.5 - (tail > 0.6 ? 0.07 * (1 - Math.abs(Math.cos(q))) * tail : 0), h * Math.cos(q), w * Math.sin(q)); const l = Math.hypot(Math.cos(q) * w, Math.sin(q) * h) || 1; nor.push(t < 0.1 ? -0.7 : 0.05, (Math.cos(q) * w) / l, (Math.sin(q) * h) / l); } }
  for (let i = 0; i < rows; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + ((j + 1) % n); tri.push(a, a + n, b, b, a + n, b + n); }
  return { pos, nor, tri, col: pos.map((_, i) => { const y = pos[i - (i % 3) + 1]; return [0.85, 0.95, 1][i % 3] * (y > 0.03 ? 0.6 : 1.05); }) };
}
/** A ball of yarn: ridges wound round it. */
const yarn = () => { const m = lathe(Array.from({ length: 41 }, (_, i) => { const a = (i / 40) * Math.PI; return [Math.sin(a), -Math.cos(a)]; }), 40); for (let i = 0; i < m.pos.length; i += 3) { const [x, y, z] = m.pos.slice(i, i + 3), k = 1 + 0.035 * Math.sin(x * 17 + y * 13 + 4 * Math.sin(z * 3)) + 0.02 * Math.sin(z * 25 - y * 11); m.pos[i] = x * k; m.pos[i + 1] = y * k; m.pos[i + 2] = z * k; const d = 0.5 * Math.cos(x * 17 + y * 13 + 4 * Math.sin(z * 3)); m.nor[i] -= d * 0.7; m.nor[i + 1] -= d * 0.55; } return m; };
export const shapes = { whiskers, fish, yarn };
export const look = {
  eye: { iris: [0.42, 0.52, 0.16], ring: [0.1, 0.12, 0.04], pupil: 0.46, slit: 1, white: 0.2, iris_r: 0.86 }, lid: [0.49, 0.435, 0.375], whiskers: { color: [0.92, 0.9, 0.86], gloss: 0.3 }, grain: 11, cell: 0.0092,
  detail: (name) => (/trunk|neck|shoulder|thigh|ham|arm$|triceps/.test(name) ? 0.032 : /tail|gaskin|forearm|wrist|hock|heel/.test(name) ? 0.022 : /cheek|head|paw|jaw|ear/.test(name) ? 0.015 : 0.0115),
  mark: 'void mark(vec3 p,vec3 n,vec4 h,float w,inout vec3 c){if(h.z<.02)return;float x=h.w*74.+1.3*sin(p.y*8.+p.x*5.)+.8*sin(p.y*23.+p.x*11.)+(w-.4)*2.;float s=smoothstep(.0,1.1,sin(x)-.12+.35*sin(x*.5+p.y*13.))*h.z;c=mix(c,c*vec3(.36,.31,.27),s*.92);}',
  view: { from: [-5.6, 2.0, 7.9], to: [-0.02, 0.72, 0], fov: 11 },
};

export const mind = {
  stances: { stand: 0, sit: 1, lie: 0, arch: 0 }, home: 'sit', dozeAfter: 20, near: 0.7, foodNear: 0.06, bowl: [-1.0, 0.1], hand: 0.12, pace: 0.7,
  turn: { yaw: [-30, 100], pitch: [-40, 38] }, treats: { fish: { r: 0.04, shape: 'fish' }, yarn: { r: 0.13, shape: 'yarn', toy: true } },
  level: (a) => { let h = 0; for (const k in a.stance) h += STANCES[k].hp * a.stance[k]; return h; },
  region(name) {
    const n = name.replace(/^(LF|RF|LH|RH) | (L|R)$/g, ''); if (/nose|bridge|pad|tongue/.test(n)) return 'nose'; if (n === 'jaw') return 'chin'; if (/head|brow/.test(n)) return 'head'; if (/ear|cheek/.test(n)) return 'ear'; if (n === 'neck') return 'neck';
    if (/^(LF|RF)/.test(name) && /paw|toe|claw|wrist|forearm/.test(n)) return name.startsWith('LF') ? 'pawL' : 'pawR'; if (/ham|thigh|gaskin/.test(n)) return 'rump'; if (n === 'tail') return 'tail'; return /shoulder|arm|triceps/.test(n) ? 'side' : 'back';
  },
  tap(a, where) { const m = a.memory; if (where === 'nose') { m.boop = 1; a.blinkIn = 0; m.lick = 1; } else if (where === 'tail') { a.startle = 1; m.swish = 2.5; } else if (/paw/.test(where)) m.bat = { n: where === 'pawL' ? 'LF' : 'RF', left: 0.8 }; else if (where === 'air') a.mood.wonder = 1; else { a.startle = 0.4; a.mood.wonder = 0.6; } },
  act(a, P, dt) {
    const { mood, pet, t } = a, m = a.memory, f = a.food, dec = (k) => (m[k] = Math.max(0, (m[k] ?? 0) - dt)), sleepy = clamp((0.55 - mood.awake) / 0.5), joy = mood.joy, petted = pet.feel, where = pet.where, lick = dec('lick'), swish = dec('swish'), boop = (m.boop = Math.max(0, (m.boop ?? 0) - dt * 2.4));
    const wants = f && !f.eaten && !f.toy, toy = f?.toy, ground = wants && !f.held && f.landed, bliss = petted * (/head|ear|chin|neck/.test(where) ? 1 : 0.75) * clamp(pet.long / 1.1);
    if (ground) a.want = 'stand'; else if (petted > 0.5 && /back|rump|tail/.test(where) && pet.long > 0.5) a.want = 'arch'; else if (wants && f.held) a.want = f.age > 1.2 && len(f.at, a.rig.mouth) > 0.6 ? 'stand' : 'sit'; else if (toy) a.want = 'sit'; else if (mood.awake < 0.72) a.want = 'lie'; else if (a.want === 'lie' && a.quiet > 1) a.want = 'lie'; else if (a.want === 'arch' && pet.long > 0.3) a.want = 'arch'; else a.want = 'sit';
    const wide = a.startle + (wants || toy ? 0.5 : 0) + mood.wonder * 0.3;
    a.face(P, { speed: mix(1.5, 0.5, sleepy) * (toy ? 1.9 : wants ? 1.4 : 1), share: 0.9, pitchBy: bliss * (where === 'chin' || where === 'neck' ? 24 : where === 'head' ? 11 : 4) + boop * 16 - sleepy * 24 * a.stance.lie, yawBy: bliss * (where === 'ear' ? 12 : 5 * Math.sin(t * 2.1)) });
    P.neck = a.spring('neck', -sleepy * a.stance.lie * 62 + boop * 12 + bliss * (where === 'chin' ? 8 : 0), 0.6); P.nudge = a.spring('nudge', -boop * 0.05 + bliss * (where === 'head' ? 0.05 : where === 'ear' ? 0.03 : 0), 1.6); P.tilt = a.spring('tilt', bliss * (where === 'ear' ? 22 : where === 'chin' ? -8 : 7 * Math.sin(t * 1.9)) + (mood.wonder > 0.4 ? 9 : 0) + wave(t * 0.4, 3) * 3, 1.3, 0.9);
    // Slow blinks and half shut eyes are a cat's smile. Its pupils open wide for a toy.
    P.squint = a.spring('squint', clamp(bliss * 1.1 + sleepy * 0.9 + (joy - 0.5) * 0.5 - wide * 0.9, -0.3, 1), 1.4); P.blink = Math.max(P.blink, a.spring('shut', sleepy > 0.65 || (bliss > 0.8 && pet.long > 1.8) ? 1 : 0, 1)); P.pupil = toy ? 1.75 : wants ? 1.5 : mix(0.55, 1.25, clamp(a.startle + mood.wonder * 0.5)) + sleepy * 0.2;
    P.brow = a.spring('brow', wide - bliss * 0.5, 2); P.smile = a.spring('smile', bliss + (joy - 0.4) * 0.8, 1.2); P.whisk = a.spring('whisk', toy || wants ? 1 : mood.wonder * 0.6 - bliss * 0.3, 2); P.sniff = a.spring('sniff', (wants ? 0.6 : boop * 0.6) * (0.5 + 0.5 * Math.sin(t * 24)), 9);
    m.earIn = (m.earIn ?? 2) - dt; if (m.earIn < 0) { m.earIn = 1.5 + Math.random() * 4; m.earTo = (Math.random() - 0.5) * 60; } P.earTurn = a.spring('earTurn', toy || wants ? 0 : (m.earTo ?? 0) * (1 - bliss), 1.8, 0.7); P.earFlat = a.spring('earFlat', boop * 0.7 + (swish > 0 ? 0.5 : 0) + bliss * 0.28, 2.4); P.earBack = a.spring('earBack', bliss * 20 - (toy ? 14 : 0), 2);
    // Purring shakes the whole cat a little.
    const purr = a.spring('purr', bliss > 0.35 ? 1 : 0, 0.8); a.sound('purr', purr); if (purr > 0.05) { P.breathRate = 0.55; } P.dip = Math.sin(t * 150) * 0.0012 * purr;
    let jaw = 0, tongue = 0; if (a.chew > 0) { a.chew -= dt; jaw = 7 + 7 * Math.sin(t * 13); if (jaw > 13 && !m.bit) { m.bit = true; a.sound('munch'); } if (jaw < 3) m.bit = false; if (a.chew <= 0) { m.lick = 2; a.food = null; mood.joy = Math.min(1, joy + 0.3); } } else if (lick > 0) { jaw = 10; tongue = 0.5 + 0.5 * Math.sin(lick * 8); }
    if (wants) {
      const d = len(f.at, a.rig.mouth), can = f.held ? d < 0.5 : f.landed || d < 0.6; jaw = can ? clamp(1 - d / 0.3) * 24 : 0;
      if (can) { const off = a.stretch(P, f.at, (g) => g.mouth, [['neck', -100, 40, 60], ['pitch', -50, 45, 40], ['yaw', -60, 60, 50], ['nudge', -0.05, 0.2, 0.2], ['dip', 0, 0.04 + 0.3 * a.stance.stand, 0.2], ['reach', 0, 0.09, 0.05]], dt, 5); if (off < 0.08) { f.eaten = true; f.held = false; a.chew = 2.3; } } else a.relax(P, dt);
    } else a.relax(P, dt, 2.6);
    P.jaw = a.spring('jaw', jaw, 7, 0.9); P.tongue = a.spring('tongue', tongue, 6);
    // Batting: the near paw goes for the toy.
    const feet = {}, slide = Math.min(1, Math.abs(a.s.d['stance stand'] ?? 0) + Math.abs(a.s.d['stance sit'] ?? 0)) * 0.5, beat = Math.sin(t * 10); feet.LH = { y: slide * 0.05 * Math.max(0, beat) }; feet.RH = { y: slide * 0.05 * Math.max(0, -beat) };
    let fx = STANCES.sit.fx, goal = null; if (toy && f.at) { const home = [fx, 0.1, 0.08], d = sub(f.at, [-0.42, 0.78, 0.1]), l = Math.hypot(...d); if (l < 1.05 && !f.gone) { const hit = Math.sin(t * 8.5) > -0.2 ? 1 : 0.55, k = Math.min(1, 0.62 / l) * hit; goal = [Math.min(-0.7, -0.42 + d[0] * k + 0.06), clamp(0.78 + d[1] * k - 0.06, 0, 0.62), 0.1 + d[2] * k * 0.8]; if (hit === 1 && l < 0.72 && !m.hit) { m.hit = true; a.sound('pat'); f.spin += 1.2; if (!f.held) { f.v = [-0.7 - Math.random() * 0.4, 0.9 + Math.random() * 0.6, 0.35]; f.landed = false; } mood.joy = Math.min(1, mood.joy + 0.05); } if (hit < 1) m.hit = false; } if (!f.held && f.landed && f.age > 14) { a.food = null; } }
    if (m.bat) { m.bat.left -= dt; if (m.bat.left > 0) goal = [-0.72, 0.42 + 0.1 * Math.sin(t * 16), 0.16]; else m.bat = null; } const up = a.spring('up', goal ? 1 : 0, 3.2, 0.8), G = goal ?? [m.gx ?? -0.6, m.gy ?? 0.2, m.gz ?? 0.1]; if (goal) [m.gx, m.gy, m.gz] = goal; const gx = a.spring('gx', G[0], 4.5, 0.75), gy = a.spring('gy', G[1], 4.5, 0.75), gz = a.spring('gz', G[2], 4.5, 0.75);
    if (up > 0.01) { const n = m.bat?.n ?? 'LF'; feet[n] = { x: (gx - a.fx()) * up, y: Math.max(0, gy * up), z: (gz - 0.078) * up * (n === 'LF' ? 1 : -1), tilt: -10 * up, fold: -62 * up }; } P.feet = feet;
    // Tail: up for a friend, lashing at a toy, still in sleep.
    const lash = clamp((toy ? 0.8 : 0) + (swish > 0 ? 1 : 0) + 0.18 * (1 - sleepy)); a.wagAt += dt * mix(1.6, 6.5, lash); P.wag = a.spring('wag', Math.sin(a.wagAt) * 22 * lash, 3); P.wagTip = Math.sin(a.wagAt * 1.7 - 1) * (10 + 40 * lash) * (1 - sleepy * 0.9); P.tailUp = a.spring('tailUp', petted * 14, 1);
    P.hump = a.spring('hump', petted * (where === 'back' ? 0.035 : 0), 1.2); P.lean = a.spring('lean', petted * 0.05 * (where === 'head' ? 0.6 : 1) + wave(t * 0.3, 5) * 0.004, 0.9); P.roll = a.spring('roll', petted * (/side|back/.test(where) ? -6 : 0), 0.9); P.twist = a.spring('twist', (P.yaw - 20) * 0.14 * (a.stance.sit + a.stance.stand * 0.6), 0.8); P.sway = wave(t * 0.3, 2) * 0.005;
    a.doing = sleepy > 0.8 ? 'asleep' : a.chew > 0 ? 'eating' : toy ? 'playing' : wants ? 'wants it' : purr > 0.4 ? 'purring' : swish > 0 ? 'cross about its tail' : boop > 0.2 ? 'surprised' : mood.wonder > 0.3 ? 'curious' : joy > 0.65 ? 'happy' : a.quiet < 3 ? 'watching you' : sleepy > 0.2 ? 'getting sleepy' : 'waiting';
  },
  props(a) { const f = a.food; if (!f?.at || f.eaten) return []; return [f.toy ? { shape: 'yarn', m: put(f.at, f.r, { yaw: f.spin, pitch: f.spin * 0.7, roll: f.spin * 0.4 }), color: [0.78, 0.2, 0.3], gloss: 0.1 } : { shape: 'fish', m: put(f.at, 0.3, { yaw: 0.6, roll: f.landed ? 0 : 0.25 * Math.sin(f.age * 7), pitch: f.landed ? -1.4 : 0 }), color: [0.62, 0.7, 0.78], gloss: 0.6 }]; },
};
const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), sub = (a, b) => a.map((v, i) => v - b[i]);
