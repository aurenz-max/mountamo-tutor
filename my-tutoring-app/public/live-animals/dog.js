/** A yellow Labrador that can stand, sit, lie down, bow, walk and lift a paw, with a face that shows how it feels. Drawn at twice life size. */
import { put, wave } from './alive.js';
import { legs } from './body.js';
import { Rig, add3, axes, clamp, ease, mix, mix3, place, spin, unit3 } from './rig.js';

const PLAN = {
  paw: 1.02, fore: { blade: [-0.31, 1.1], point: [-0.52, 0.86], bones: [0.265, 0.425], meta: 0.19, z: 0.108, wide: 0.125, flesh: 1, bone: 1 },
  hind: { hip: [0.46, 0.95], bones: [0.335, 0.36], meta: 0.24, z: 0.112, wide: 0.09, flesh: 1, bone: 1.06 },
};

/** Where the body is in each way of standing. The animal is always a mixture of these. */
export const STANCES = {
  stand: { cx: -0.3, cy: 0.93, cp: 0, px: 0.42, py: 0.97, pp: 0, np: 47, hp: -10, fx: -0.42, ff: 86, hx: 0.5, hf: 80, tail: 22, splay: 0 },
  sit: { cx: -0.25, cy: 0.85, cp: 25, px: 0.24, py: 0.37, pp: 50, np: 60, hp: -8, fx: -0.41, ff: 84, hx: 0.02, hf: 7, tail: -4, splay: 1 },
  lie: { cx: -0.3, cy: 0.34, cp: 4, px: 0.4, py: 0.31, pp: 2, np: 52, hp: -8, fx: -0.96, ff: 4, hx: 0.06, hf: 5, tail: -10, splay: 1.15 },
  bow: { cx: -0.34, cy: 0.52, cp: -24, px: 0.4, py: 0.96, pp: -14, np: 42, hp: 4, fx: -0.8, ff: 24, hx: 0.5, hf: 78, tail: 58, splay: 0 },
};
export const REST = { stance: { stand: 1 }, jaw: 25, earOut: 62, far: 1 };

export function pose(P = {}) {
  const g = new Rig(), W = P.stance ?? { stand: 1 }, B = {}; let sum = 0; for (const k in W) sum += W[k];
  for (const k in STANCES.stand) { B[k] = 0; for (const w in W) B[k] += (STANCES[w][k] * W[w]) / (sum || 1); }
  const { yaw = 0, pitch = 0, tilt = 0, jaw = 0, tongue = 0, brow = 0, smile = 0, sniff = 0, earOut = 2, neck = 0, reach = 0, earBack = 0, earSwing = 0, wag = 0, wagTip = 0, tailUp = 0, breath = 0, blink = 0, squint = 0, lookYaw = 0, lookPitch = 0, lean = 0, dip = 0, nudge = 0, twist = 0, roll = 0, sway = 0, far = 0 } = P;
  const C = place([B.cx - nudge * 0.6, B.cy - dip * 0.6, lean], axes(twist, B.cp, roll)), Q = place([B.px - nudge * 0.25, B.py - dip * 0.15, lean * 0.35 + sway], axes(-sway * 60, B.pp, roll * 0.5));
  const c = (x, y, z = 0) => C(-0.3 - x, y - 0.93, z), q = (x, y, z = 0) => Q(0.42 - x, y - 0.97, z);
  const trunk = (x, y, z = 0) => mix3(c(x, y, z), q(x, y, z), ease((x + 0.24) / 0.6));
  const air = 1 + 0.028 * breath, s0 = C.A.s, s1 = Q.A.s;
  g.tube('trunk', [[-0.56, 0.93, 0.13, 0.1], [-0.46, 0.92, 0.215, 0.16], [-0.3, 0.9, 0.275 * air, 0.198 * air], [-0.07, 0.93, 0.262 * air, 0.208 * air], [0.17, 0.975, 0.215 * (1 + 0.02 * breath), 0.182], [0.4, 0.99, 0.2, 0.168], [0.55, 0.98, 0.165, 0.14], [0.62, 0.97, 0.1, 0.09]].map(([x, y, r, w]) => [...trunk(x, y), r, w]), { k: 0.05, steps: 10, axis: [-0.57, -0.47, -0.3, -0.07, 0.17, 0.4, 0.55, 0.62].map(x => unit3(mix3(s0, s1, ease((x + 0.24) / 0.6)))) });

  // The neck starts in the shoulders and ends in the back of the head; half the turn of the head happens along it.
  const H0 = axes(yaw, B.hp + pitch, tilt), nA = axes(yaw * 0.55 + twist * 0.45, B.np + neck + pitch * 0.32 - dip * 60), base = c(-0.4, 1.03), o = add3(base, nA.f, 0.475 + reach), H = place(o, H0), side = (t) => unit3(mix3(s0, H0.s, t));
  const back = add3(o, H0.f, -0.03);
  g.tube('neck', [[...c(-0.33, 0.98), 0.23, 0.155], [...mix3(base, back, 0.12), 0.212, 0.156], [...add3(mix3(base, back, 0.42), H0.u, 0.004), 0.182, 0.142], [...add3(mix3(base, back, 0.72), H0.u, 0.004), 0.158, 0.134], [...back, 0.132, 0.124]], { k: 0.07, steps: 8, axis: [side(0), side(0.15), side(0.45), side(0.75), side(1)] });

  const E = 1.1, T = (name, st, o) => g.tube(name, st.map(([f, u, z, r, w]) => [...H(f * E, u * E, z * E), r * E, w * E]), { k: 0.03, axis: H0.s, fwd: st.length === 1 ? H0.f : null, ...o }), wr = 0.006 * sniff;
  T('head', [[-0.02, 0.0, 0, 0.112, 0.12], [0.065, 0.016, 0, 0.112, 0.131], [0.135, 0.012, 0, 0.097, 0.118], [0.185, -0.004, 0, 0.074, 0.088]], { steps: 7 });
  T('muzzle', [[0.17, -0.05, 0, 0.078, 0.088], [0.25, -0.06 + wr, 0, 0.068, 0.077], [0.33, -0.063 + wr, 0, 0.063, 0.072], [0.375, -0.062 + wr * 1.6, 0, 0.052, 0.06]], { k: 0.03, steps: 7 });
  T('nose', [[0.396, -0.022 + wr * 2, 0, 0.028, 0.041], [0.426, -0.031 + wr * 2, 0, 0.023, 0.033]], { k: 0.008 });
  // The lower jaw hangs on its own hinge. The skin is made with the mouth open, so there is a real mouth inside.
  const J = place(H(0.055 * E, -0.088 * E), spin(H0, 's', jaw)), JT = (name, st, o) => g.tube(name, st.map(([f, u, z, r, w]) => [...J(f * E, u * E, z * E), r * E, w * E]), { k: 0.018, axis: J.A.s, ...o });
  JT('jaw', [[0.02, -0.022, 0, 0.058, 0.078], [0.12, -0.042, 0, 0.034, 0.06], [0.22, -0.042, 0, 0.026, 0.044], [0.3, -0.036, 0, 0.02, 0.03]], { steps: 7 });
  const lol = clamp(tongue), curl = 0.095 * lol;
  JT('tongue', [[0.09, -0.012, 0, 0.013, 0.038], [0.18, -0.006, 0, 0.013, 0.041], [0.25 + 0.035 * lol, -0.006 + 0.012 * lol, 0.003 * lol, 0.013, 0.041], [0.272 + 0.075 * lol, -0.008 - curl * 0.5, 0.006 * lol, 0.013, 0.039], [0.286 + 0.09 * lol, -0.012 - curl, 0.009 * lol, 0.012, 0.028], [0.291 + 0.092 * lol, -0.014 - curl * 1.18, 0.01 * lol, 0.008, 0.012]], { k: 0.003, steps: 6 });
  for (const s of [1, -1]) {
    const S = s > 0 ? 'L' : 'R', n = (x) => `${x} ${S}`;
    T(n('nostril'), [[0.445, -0.03 + wr * 2, s * 0.021, 0.0095, 0.0095]], { k: 0.004, cut: true });
    T(n('flews'), [[0.165, -0.098 + 0.012 * smile, s * 0.075, 0.037, 0.022], [0.255, -0.103 + wr, s * 0.061, 0.037, 0.023], [0.345, -0.09 + wr * 1.5, s * 0.04, 0.031, 0.026]], { k: 0.025 });
    T(n('corner'), [[0.125 - 0.028 * smile, -0.1 + 0.022 * smile, s * (0.087 + 0.007 * smile), 0.028, 0.022]], { k: 0.03 });
    T(n('cheek'), [[0.075, -0.05 + 0.012 * smile, s * 0.08, 0.068, 0.046]], { k: 0.05 });
    const up = brow * 0.013, inner = brow < 0 ? 0 : brow * 0.004;
    T(n('brow'), [[0.142, 0.063 + up, s * 0.05, 0.024, 0.026], [0.108, 0.068 + up * 0.7 + inner, s * 0.086, 0.022, 0.022]], { k: 0.03 });
    T(n('undereye'), [[0.165, -0.022 + 0.008 * squint, s * 0.084, 0.02, 0.014]], { k: 0.03 });
    // Eyes and lids. A dog looks with its eyes first.
    const E0 = spin(H0, 'u', s * 25), e = H(0.17 * E, 0.022 * E, s * 0.068 * E), ly = clamp(lookYaw, -32, 32), lp = clamp(lookPitch, -22, 24), shut = clamp(blink), half = clamp(squint);
    T(n('socket'), [[0.186, 0.022, s * 0.076, 0.032, 0.032]], { k: 0.012, cut: true });
    g.part('eye', place(e, spin(spin(E0, 'u', ly), 's', -lp)), 0.0345);
    const lidUp = mix(mix(43, 20, half) + brow * 5 + lp * 0.5, -14, shut), lidLow = mix(mix(-40, -14, half) + lp * 0.35, -13, shut);
    g.part('lid', place(e, spin(E0, 's', -lidUp)), 0.0378); g.part('lidLow', place(e, spin(E0, 's', -lidLow)), 0.0374);
    // Ears: a soft flap that swings from its root.
    const open = earOut + earSwing * (s > 0 ? 1 : 0.9), R = spin(spin(H0, 'f', s * open), 'u', s * earBack), r0 = H((-0.005 - earBack * 0.0006) * E, 0.07 * E, s * 0.085 * E), ear = place(r0, R);
    g.tube(n('ear'), [[0.0, -0.002, 0.0, 0.021, 0.056], [0.008, 0.012, 0.032, 0.019, 0.074], [0.022, -0.026, 0.057, 0.017, 0.088], [0.036, -0.096, 0.064, 0.016, 0.086], [0.048, -0.16, 0.058, 0.015, 0.066], [0.056, -0.208, 0.048, 0.012, 0.032]].map(([f, u, z, r, w], i) => { const soft = (earSwing * i * i) / 90; return [...ear(f, u, s * (z + soft * 0.05)), r, w]; }), { k: 0.016, steps: 6, axis: R.f });
  }

  legs(g, P, B, PLAN, c, q);

  // The tail: a thick root, straight out. The wag runs down it.
  const tail = [[...q(0.55, 1.07), 0.06, 0.056]]; let p = tail[0].slice(0, 3), ang = B.tail + tailUp;
  for (let i = 1; i <= 6; i++) {
    const w = i / 6, y = wag * (0.45 + 0.75 * w) + wagTip * w * w, A = axes(180 - y, (ang + 14 * w)); p = add3(p, A.f, 0.105); const r = mix(0.053, 0.012, w ** 1.3); if (p[1] < r + 0.012) p[1] = r + 0.012;
    tail.push([...p, r, r * 0.94]);
  }
  g.tube('tail', tail, { k: 0.05, steps: 6 });
  g.head = H; g.chest = C; g.mouth = H(0.38, -0.13); g.bite = J(0.27, 0.075); g.nose = H(0.48, -0.035); g.brow = H(0.17, 0.03); g.base = base;
  return g;
}
const lerpc = (a, b, t) => a.map((v, i) => mix(v, b[i], clamp(t)));
const COAT = [0.735, 0.545, 0.315], PALE = [0.80, 0.65, 0.44], EAR = [0.60, 0.415, 0.225], DARK = [0.055, 0.045, 0.045], PINK = [0.72, 0.32, 0.32], GUM = [0.22, 0.09, 0.09];
/** Colour (sRGB, 0 to 1), length of the fur, how glossy it is, and which way the fur lies. `at` is the spot in the head's own axes. */
export function paint({ name, p, n, u, head }) {
  const part = name.replace(/^(LF|RF|LH|RH) | (L|R)$/g, ''), z = Math.abs(p[2]);
  let rgb = COAT, fur = 0.02, gloss = 0.25, flow = [0.9, -0.42, 0];
  if (part === 'trunk') { rgb = lerpc(COAT, PALE, (0.84 - p[1]) / 0.16); fur = mix(0.02, 0.027, clamp((0.95 - p[1]) / 0.3)); }
  if (part === 'neck') { fur = 0.026; flow = [0.55, -0.83, 0]; rgb = lerpc(COAT, PALE, (-0.46 - p[0]) / 0.2 * (1.2 - p[1]) / 0.3); }
  if (/shoulder|arm|triceps/.test(part)) { fur = 0.019; flow = [0.35, -0.94, 0]; }
  if (/thigh|ham/.test(part)) { fur = part === 'ham' ? 0.032 : 0.021; flow = [0.35, -0.94, 0]; rgb = part === 'ham' ? lerpc(COAT, PALE, 0.45) : COAT; }
  if (/forearm|wrist|gaskin|heel|hock/.test(part)) { fur = 0.011; flow = [0.15, -1, 0]; rgb = lerpc(COAT, PALE, (0.6 - p[1]) / 0.5 * 0.6); }
  if (/paw|toe/.test(part)) { fur = 0.007; flow = [-0.8, -0.5, 0]; rgb = lerpc(COAT, PALE, 0.45); if (n[1] < -0.55) { rgb = DARK; fur = 0; } }
  if (part === 'claw') return { rgb: [0.1, 0.075, 0.06], fur: 0, gloss: 0.6, flow };
  if (part === 'tail') { rgb = lerpc(COAT, PALE, -n[1] * 0.8); fur = 0.03; flow = [0.95, -0.1, 0]; }
  if (part === 'ear') { rgb = EAR; fur = mix(0.012, 0.01, u); flow = [0.05, -1, 0]; if (-(n[1] * 0.88 + Math.sign(p[2]) * n[2] * 0.47) > 0.3) { rgb = [0.64, 0.45, 0.33]; fur = 0.004; } }
  if (head) {
    const [f, up, s] = head.map(v => v / 1.1), a = Math.abs(s);
    if (/head|cheek|brow|undereye|corner|muzzle|flews|jaw/.test(part)) {
      fur = mix(0.014, 0.0045, clamp((f - 0.02) / 0.2)); flow = [1, up > 0 ? 0.15 : -0.35, Math.sign(s) * 0.3];
      rgb = lerpc(COAT, PALE, clamp((f - 0.16) / 0.1) * 0.4 + clamp((-0.03 - up) / 0.08) * 0.5);
      const eye = Math.hypot(f - 0.176, up - 0.024, a - 0.075); rgb = lerpc(rgb, [0.2, 0.13, 0.09], 1 - (eye - 0.029) / 0.016); if (eye < 0.045) fur = 0.002;
      rgb = lerpc(rgb, EAR, clamp(1 - Math.hypot(f - 0.24, up - 0.0, s) / 0.09) * 0.25);
    }
    if (/muzzle|flews|corner/.test(part)) { // black lips, and the roof of the mouth
      const roof = n[1] < -0.35 && a < 0.062 && f > 0.1 && f < 0.36 && up < -0.095, lip = clamp(((f > 0.33 ? -0.134 : -0.119) - up) / 0.01);
      rgb = lerpc(rgb, DARK, lip); if (lip > 0.4) { fur = 0.001; gloss = 0.5; }
      if (roof && (a < 0.045 || part === 'muzzle')) return { rgb: GUM, fur: 0, gloss: 0.5, flow };
    }
  }
  if (part === 'jaw') { const inside = n[1] > 0.25; if (inside) return { rgb: GUM, fur: 0, gloss: 0.5, flow }; if (n[1] > -0.15 && u > 0.3) { rgb = DARK; fur = 0.001; gloss = 0.5; } }
  if (part === 'tongue') return { rgb: PINK, fur: 0, gloss: 0.55, flow };
  if (part === 'nose') return { rgb: DARK, fur: 0, gloss: 0.62, flow, bumps: 0.35 };
  return { rgb, fur, gloss, flow };
}
export const look = { view: { from: [-5.7, 2.1, 8.2], to: [-0.06, 0.8, 0], fov: 11.5 }, eye: { grey: 0, iris: [0.23, 0.125, 0.045], ring: [0.05, 0.025, 0.012], pupil: 0.42, slit: 0, white: 0.05, iris_r: 0.8 }, lid: [0.5, 0.36, 0.2], grain: 13, cell: 0.0098, detail: (name) => (/trunk|neck|shoulder|thigh|ham|arm$|triceps/.test(name) ? 0.034 : /tail|ear|gaskin|forearm|wrist|hock|heel/.test(name) ? 0.023 : /cheek|head|paw|jaw/.test(name) ? 0.017 : 0.0125) };

/** A dog biscuit in the shape of a bone, 1 unit long, lying flat. */
function biscuit() {
  const n = 44, edge = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), lobe = 0.2 * Math.exp(-(((Math.abs(c) - 0.86) / 0.2) ** 2)) * Math.min(1, Math.abs(s) * 2.4); return [Math.sign(c) * Math.abs(c) ** 0.7 * (0.43 + 0.06 * Math.min(1, Math.abs(s) * 2)), Math.sign(s) * (0.135 * Math.min(1, Math.abs(s) * 2.6) + lobe * 0.62)]; }), pos = [], nor = [], tri = [];
  const rows = [[0, -0.075, 0, -1], [0.86, -0.075, 0.2, -1], [1, -0.045, 1, -0.4], [1, 0.045, 1, 0.4], [0.86, 0.075, 0.2, 1], [0, 0.075, 0, 1]];
  rows.forEach(([k, y, out, up]) => edge.forEach(([x, z]) => { pos.push(x * k, y, z * k); const l = Math.hypot(x, z) || 1, q = Math.hypot(out, up); nor.push((x / l) * out / q, up / q, (z / l) * out / q); }));
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + ((j + 1) % n); tri.push(a, a + n, b, b, a + n, b + n); }
  return { pos, nor, tri };
}
export const shapes = { biscuit };

/** What this dog is like. */
export const mind = {
  stances: { stand: 1, sit: 0, lie: 0, bow: 0 }, home: 'stand', dozeAfter: 24, near: 0.8, foodNear: 0.05, bowl: [-1.12, 0.12],
  turn: { yaw: [-25, 96], pitch: [-34, 34] },
  treats: { biscuit: { r: 0.05, shape: 'biscuit' }, ball: { r: 0.085, shape: 'ball', keep: true } },
  level: (a) => { let h = 0; for (const k in a.stance) h += STANCES[k].hp * a.stance[k]; return h; },
  region(name) {
    const n = name.replace(/^(LF|RF|LH|RH) | (L|R)$/g, '');
    if (n === 'nose' || n === 'nostril') return 'nose'; if (/muzzle|flews|tongue/.test(n)) return 'nose'; if (/jaw|corner/.test(n)) return 'chin'; if (/head|brow|undereye/.test(n)) return 'head'; if (/ear|cheek/.test(n)) return 'ear'; if (n === 'neck') return 'neck';
    if (/^(LF|RF)/.test(name) && /paw|toe|claw|wrist|forearm/.test(n)) return name.startsWith('LF') ? 'pawL' : 'pawR'; if (/ham|thigh|gaskin/.test(n)) return 'rump'; if (n === 'tail') return 'tail'; return /shoulder|arm|triceps/.test(n) ? 'side' : 'back';
  },
  tap(a, where) {
    const m = a.memory;
    if (where === 'nose') { m.boop = 1; a.blinkIn = 0; a.mood.joy = Math.min(1, a.mood.joy + 0.12); m.lick = 1.1; a.doing = 'boop'; } else if (where === 'pawL' || where === 'pawR') { m.shake = { n: where === 'pawL' ? 'LF' : 'RF', left: 3.2 }; a.doing = 'gives a paw'; } else if (where === 'air') { a.mood.wonder = 1; m.tiltTo = Math.random() < 0.5 ? -1 : 1; } else { a.startle = 0.5; a.mood.wonder = 0.6; }
    if (a.want === 'lie' || a.want === 'sit') { if (where === 'air') { a.want = 'bow'; m.bow = 2.4; } } else if (where === 'air' && a.mood.joy > 0.4) { a.want = 'bow'; m.bow = 2.4; }
  },
  act(a, P, dt) {
    const { mood, pet, t } = a, m = a.memory, f = a.food, dec = (k) => { if (m[k] > 0) m[k] = Math.max(0, m[k] - dt); return m[k] ?? 0; };
    const sleepy = clamp((0.55 - mood.awake) / 0.5), petted = pet.feel, joy = mood.joy, bow = dec('bow'), lick = dec('lick'), boop = (m.boop = Math.max(0, (m.boop ?? 0) - dt * 2.4)), where = pet.where;
    const wants = f && !f.eaten, ground = wants && !f.held && f.landed;
    // Which way to stand: sit for a treat, bow to play, lie down when nothing happens.
    if (bow > 0) a.want = 'bow'; else if (wants && f.held && !f.keep) a.want = 'sit'; else if (wants && f.keep && f.held) a.want = f.age % 5 < 2.6 ? 'bow' : 'stand'; else if (ground) a.want = 'stand'; else if (m.shake?.left > 0) a.want = 'sit'; else if (mood.awake < 0.72) a.want = 'lie'; else if (a.want === 'lie' && a.quiet > 1) a.want = 'lie'; else if (petted > 0.5 && pet.long > 2.2) a.want = 'sit'; else if (a.want === 'bow' || (a.want === 'lie' && a.quiet < 1)) a.want = 'stand'; else if (a.quiet > 9 && a.want === 'stand') a.want = 'sit';
    // The face shows the feeling.
    const tense = wants ? 1 : 0, wide = a.startle + (wants ? 0.4 : 0) + mood.wonder * 0.3, bliss = petted * (/head|ear|chin|neck/.test(where) ? 1 : 0.6) * clamp(pet.long / 1.2);
    a.face(P, { speed: mix(1.35, 0.5, sleepy) * (wants ? 1.6 : 1), share: 0.88, pitchBy: bliss * (where === 'chin' || where === 'neck' ? 20 : where === 'head' ? 7 : 0) + boop * 14 - sleepy * 26 * a.stance.lie, yawBy: bliss * (where === 'ear' ? 8 : 0) });
    P.neck = a.spring('neck', -sleepy * a.stance.lie * 72 - boop * -10 - a.stance.lie * 6 * (1 - mood.awake), 0.6); P.nudge = a.spring('nudge', -boop * 0.05 + bliss * (where === 'head' ? 0.03 : 0), 2);
    P.tilt = a.spring('tilt', (mood.wonder > 0.25 ? (m.tiltTo ?? 1) * 20 : 0) + bliss * (where === 'ear' ? 17 : where === 'chin' ? -6 : 4) + wave(t * 0.5, 2) * 3, 1.3, 0.85);
    P.squint = a.spring('squint', clamp(bliss * 1.15 + sleepy * 0.8 + (joy > 0.7 ? 0.25 : 0) - wide * 0.8, -0.35, 1), 1.6); P.blink = Math.max(P.blink, a.spring('shut', clamp(sleepy * 1.7 - 0.6) > 0.5 || (bliss > 0.85 && pet.long > 2.6) ? 1 : 0, 1.2));
    P.brow = a.spring('brow', wants ? 0.9 : mood.wonder + a.startle - sleepy * 0.6 + wave(t, 4) * 0.25, 2); P.smile = a.spring('smile', clamp(joy * 1.1 - 0.25 + bliss * 0.4 - tense * 0.5), 1);
    const back = bliss * 24 + sleepy * 6 - wide * 8 - tense * 8; P.earBack = a.spring('earBack', back, 1.7, 0.8); P.earOut = a.spring('earOut', 2 + wide * 9 + tense * 7 + bliss * 5, 1.8, 0.7); P.earSwing = a.spring('earSwing', clamp(-(a.s.d.yaw ?? 0) * 0.05 - (a.s.d.pitch ?? 0) * 0.08, -22, 22), 1.9, 0.3);
    P.sniff = a.spring('sniff', wants || boop > 0 || mood.wonder > 0.5 ? 0.5 + 0.5 * Math.sin(t * 23) : 0, 9); P.pupil = 1 + (wants ? 0.28 : 0) + a.startle * 0.3 - bliss * 0.12;
    // Panting when happy, chewing, catching.
    const pant = clamp((joy - 0.55) * 3) * (wants ? 0 : 1) * (1 - sleepy) * (a.chew > 0 || bliss > 0.9 ? 0 : 1), hold = f?.eaten && f.keep; let jaw = pant * (13 + 3.2 * Math.sin(t * 17)), tongue = pant * (0.72 + 0.1 * Math.sin(t * 17 - 0.7)); if (pant > 0.4) { P.breathRate = 2.2; P.breathDeep = 0.55; }
    if (a.chew > 0) { a.chew -= dt; jaw = 7 + 7 * Math.sin(t * 15) + 2 * Math.sin(t * 7); tongue = 0; if (Math.sin(t * 15) > 0.9 && !m.bit) { m.bit = true; a.sound('crunch'); a.bits(a.rig.mouth, [0.72, 0.48, 0.24], 3, 0.2); } if (Math.sin(t * 15) < 0) m.bit = false; if (a.chew <= 0) { m.lick = 1.3; a.food = null; mood.joy = Math.min(1, mood.joy + 0.3); a.quiet = 0; } }
    if (lick > 0 && a.chew <= 0) { jaw = 9; tongue = 0.35 + 0.4 * Math.sin((lick * 9) % 6.283); }
    if (wants) {
      const reachable = f.wait ? !f.held : f.held ? len3v(f.at, a.rig.mouth) < 0.55 : f.landed || len3v(f.at, a.rig.mouth) < 0.7, near = clamp(1 - len3v(f.at, a.rig.mouth) / 0.45); jaw = f.held && !reachable ? 4 + 3 * Math.sin(t * 9) : near * 27; tongue = f.held && !reachable ? 0.12 : 0.2 * near;
      if (reachable) { const off = a.stretch(P, f.at, (g) => g.mouth, [['neck', -110, 40, 60], ['pitch', -60, 45, 40], ['yaw', -60, 60, 50], ['nudge', -0.06, 0.24, 0.2], ['dip', 0, 0.05 + 0.3 * a.stance.stand, 0.2], ['reach', 0, 0.08, 0.05]], dt, f.held ? 7 : 5); if (off < 0.1 && !f.wait) { f.eaten = true; f.held = false; m.catch = 1; if (f.keep) { mood.joy = 1; m.keep = 9; } else { a.chew = 2.1; } a.doing = f.keep ? 'has the ball' : 'eating'; } } else a.relax(P, dt);
    } else a.relax(P, dt, 2.4);
    if (hold) { jaw = 21; tongue = 0; m.keep -= dt; P.brow = a.spring('brow', 0.5, 2); if (m.keep <= 0 || (pet.on && where === 'nose')) { f.eaten = false; f.landed = false; f.keep = true; f.v = [-0.7, 0.6, 0.3]; f.at = [...a.rig.mouth]; m.gone = 1.6; } }
    if (m.gone > 0) { m.gone -= dt; if (m.gone <= 0) a.food = null; else if (f) f.gone = true; }
    P.jaw = a.spring('jaw', jaw, 7, 0.9); P.tongue = a.spring('tongue', tongue, 5);
    // The tail says it best.
    const wagging = clamp(joy * 1.25 - 0.32 + petted * 0.4 + (wants ? 0.55 : 0) + (bow > 0 ? 0.6 : 0) + (hold ? 0.5 : 0)) * (1 - sleepy); a.wagAt += dt * (7 + 11 * wagging); const amp = a.spring('wagAmp', wagging, 1.4); P.wag = Math.sin(a.wagAt) * 34 * amp; P.wagTip = Math.sin(a.wagAt - 1.1) * 30 * amp; P.tailUp = a.spring('tailUp', amp * 16 - sleepy * 12 + (petted > 0.5 && where === 'rump' ? 12 : 0), 1.2); P.sway = Math.sin(a.wagAt - 0.4) * 0.016 * amp * amp * (a.stance.stand + a.stance.bow) + wave(t * 0.35, 1) * 0.008;
    // Leaning into a hand on its side, and the spot that makes a back leg kick.
    P.lean = a.spring('lean', petted * (/side|back|neck/.test(where) ? 0.055 : 0.015) + wave(t * 0.3, 6) * 0.006, 0.8); P.roll = a.spring('roll', petted * (/side|back/.test(where) ? -5 : 0), 0.8); P.twist = a.spring('twist', (P.yaw - 20) * 0.1 * (a.stance.sit + 0.5 * a.stance.stand), 0.7); P.dip = (P.dip ?? 0) + a.spring('press', petted * (where === 'back' ? 0.035 : 0), 1.2);
    const kick = a.spring('kick', petted > 0.6 && where === 'rump' && pet.long > 1 ? 1 : 0, 1.6), slide = Math.min(1, Math.abs(a.s.d['stance stand'] ?? 0) * 0.55), beat = Math.sin(t * 9), feet = {};
    feet.LH = { y: kick * (0.09 + 0.05 * Math.sin(t * 34)) + slide * 0.045 * Math.max(0, beat), x: kick * (-0.12 + 0.05 * Math.sin(t * 34)), tilt: kick * 18 }; feet.RH = { y: slide * 0.045 * Math.max(0, -beat) };
    if (m.shake) m.shake.left -= dt; const give = a.spring('give', m.shake?.left > 0 && a.stance.sit > 0.6 ? 1 : 0, 1.3, 0.8), n = m.shake?.n ?? 'LF'; if (give > 0.01) feet[n] = { x: -0.26 * give, y: 0.42 * give + 0.02 * Math.sin(t * 6) * give, z: 0.03 * give, tilt: 12 * give, fold: -52 * give }; if (give > 0.6) a.mood.joy = Math.min(1, a.mood.joy + dt * 0.1);
    P.feet = feet;
    a.doing = sleepy > 0.8 ? 'asleep' : a.chew > 0 ? 'eating' : hold ? 'has the ball' : wants ? 'wants it' : kick > 0.4 ? 'that is the spot' : bliss > 0.4 ? 'enjoying it' : give > 0.4 ? 'gives a paw' : bow > 0 ? 'wants to play' : mood.wonder > 0.3 ? 'curious' : joy > 0.65 ? 'happy' : a.quiet < 3 ? 'watching you' : sleepy > 0.2 ? 'getting sleepy' : 'waiting';
  },
  props(a) {
    const f = a.food; if (!f?.at) return []; if (f.eaten && !f.keep) return []; const at = f.eaten ? a.rig.bite : f.at;
    return [f.shape === 'ball' ? { shape: 'ball', m: put(at, f.r, { yaw: f.spin, roll: f.spin }), color: [0.75, 0.86, 0.2], gloss: 0.15 } : { shape: 'biscuit', m: put(at, 0.24, { yaw: 0.5 + (f.held ? 0.3 * Math.sin(f.age * 2) : 0), pitch: f.landed ? 0 : 1.0 }), color: [0.74, 0.47, 0.22], gloss: 0.2 }];
  },
};
const len3v = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
