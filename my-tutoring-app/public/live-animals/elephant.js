/** An African elephant. Its trunk goes wherever it wants: to a finger, to an apple, to its mouth, to a bucket. Drawn at half life size. */
import { lathe, put, wave } from './alive.js';
import { Rig, add3, axes, clamp, cross3, ease, len3, mix, mix3, place, reach3, spin, sub3, unit3 } from './rig.js';

export const STANCES = { stand: { cy: 0, hp: 0, open: 43, fx: -0.47, hx: 0.55 }, proud: { cy: 0.012, hp: 13, open: 58, fx: -0.47, hx: 0.55 }, rest: { cy: -0.025, hp: -13, open: 33, fx: -0.47, hx: 0.55 } };
export const REST = { stance: { stand: 1 }, jaw: 24, earOpen: 66, tip: [-1.62, 0.175, 0], tipDir: [-0.54, -0.84, 0], straight: 1 };
export const TRUNK = 1.13;

/** A curve of one fixed length from the face to the tip. What is left over sags to one side, forward and down, as a real trunk does. */
function trunkLine(a, da, b, db, n, sag) {
  const chord = sub3(b, a), c = len3(chord), u = unit3(chord), k = sag[0] * u[0] + sag[1] * u[1] + sag[2] * u[2], side = unit3(add3(add3(sag, u, -k), sag, 0.02));
  const at = (h, w, t) => { const s = 1 - t, p1 = add3(add3(a, da, h), side, w), p2 = add3(add3(b, db, -h * 0.8), side, w); return [0, 1, 2].map(i => s * s * s * a[i] + 3 * s * s * t * p1[i] + 3 * s * t * t * p2[i] + t * t * t * b[i]); };
  const long = (h, w) => { let l = 0, p = a; for (let i = 1; i <= 14; i++) { const q = at(h, w, i / 14); l += len3(sub3(q, p)); p = q; } return l; }, half = (f, lo, hi) => { for (let i = 0; i < 13; i++) { const m = (lo + hi) / 2; if (f(m) < TRUNK) lo = m; else hi = m; } return lo; };
  let h = 0.42 * mix(0.75, 1, clamp(c / TRUNK)), w = 0; if (long(h, 0) > TRUNK) h = half(m => long(m, 0), 0.02, h); else w = half(m => long(h, m), 0, 1.4);
  const fine = Array.from({ length: 41 }, (_, i) => at(h, w, i / 40)), sum = [0]; for (let i = 1; i < 41; i++) sum.push(sum[i - 1] + len3(sub3(fine[i], fine[i - 1]))); const out = []; for (let k = 0, j = 0; k < n; k++) { const w = (k / (n - 1)) * sum[40]; while (j < 39 && sum[j + 1] < w) j++; out.push(mix3(fine[j], fine[j + 1], clamp((w - sum[j]) / (sum[j + 1] - sum[j] || 1)))); } return out;
}

export function pose(P = {}) {
  const g = new Rig(), W = P.stance ?? { stand: 1 }, B = {}; let sum = 0; for (const k in W) sum += W[k]; for (const k in STANCES.stand) { B[k] = 0; for (const w in W) B[k] += (STANCES[w][k] * W[w]) / (sum || 1); }
  const { yaw = 0, pitch = 0, tilt = 0, jaw = 0, brow = 0, smile = 0, earOpen = B.open, earWave = 0, breath = 0, blink = 0, squint = 0, lookYaw = 0, lookPitch = 0, lean = 0, nudge = 0, sway = 0, wag = 0, tip = [-1.33, 0.17, 0.02], tipDir = [-0.9, 0.35, 0], grip = 0, puff = 0, roll = 0 } = P;
  const dy = B.cy, c = place([-nudge, dy, lean], axes(-sway * 30, 0, roll)), b = (x, y, z = 0) => c(-x, y, z), air = 1 + 0.012 * breath, S0 = c.A.s;
  g.tube('trunk', [[-0.7, 1.06, 0.26, 0.2], [-0.52, 1.02, 0.39, 0.3], [-0.25, 0.96, 0.41 * air, 0.37 * air], [0.05, 0.93, 0.41 * air, 0.41 * air], [0.32, 0.96, 0.42, 0.39], [0.55, 1.0, 0.4, 0.33], [0.74, 1.0, 0.31, 0.26], [0.86, 0.97, 0.18, 0.16]].map(([x, y, r, w]) => [...b(x, y), r, w]), { k: 0.06, steps: 10, axis: S0 });
  g.tube('back', [[-0.5, 1.4, 0.09, 0.07], [-0.2, 1.33, 0.07, 0.06], [0.1, 1.33, 0.07, 0.06], [0.4, 1.385, 0.08, 0.06], [0.68, 1.29, 0.07, 0.06]].map(([x, y, r, w]) => [...b(x, y), r, w]), { k: 0.1, steps: 7, axis: S0 });

  // The head turns on a short neck, so the shoulders help.
  const H0 = axes(yaw, B.hp + pitch, tilt), Hn = axes(yaw * 0.5, (B.hp + pitch) * 0.5, tilt * 0.5), neck = b(-0.6, 1.2), o = add3(add3(neck, Hn.f, 0.12), H0.f, 0.14), H = place(add3(o, H0.u, 0.04), H0);
  g.tube('neck', [[...b(-0.5, 1.14), 0.33, 0.24], [...neck, 0.3, 0.22], [...add3(neck, Hn.f, 0.1), 0.275, 0.205]], { k: 0.09, axis: [S0, unit3(mix3(S0, H0.s, 0.4)), unit3(mix3(S0, H0.s, 0.75))] });
  const T = (name, st, q) => g.tube(name, st.map(([f, u, z, r, w]) => [...H(f, u, z), r, w]), { k: 0.06, axis: H0.s, fwd: st.length === 1 ? H0.f : null, ...q });
  T('head', [[-0.12, 0.0, 0, 0.27, 0.205], [0.02, 0.04, 0, 0.255, 0.205], [0.13, -0.03, 0, 0.2, 0.178], [0.19, -0.15, 0, 0.16, 0.145]], { steps: 8, k: 0.07 });
  T('dome', [[-0.03, 0.2, 0.07, 0.1, 0.09]], { k: 0.09 }); T('dome', [[-0.03, 0.2, -0.07, 0.1, 0.09]], { k: 0.09 });
  const J = place(H(-0.06, -0.17), spin(H0, 's', jaw)); g.tube('jaw', [[0.0, -0.05, 0, 0.12, 0.12], [0.12, -0.13, 0, 0.075, 0.078], [0.21, -0.17, 0, 0.044, 0.046], [0.26, -0.17, 0, 0.026, 0.026]].map(([f, u, z, r, w]) => [...J(f, u, z), r, w]), { k: 0.03, axis: J.A.s, steps: 6 });
  g.tube('tongue', [[0.06, -0.06, 0, 0.028, 0.05], [0.17, -0.105, 0, 0.022, 0.035]].map(([f, u, z, r, w]) => [...J(f, u, z), r, w]), { k: 0.004, axis: J.A.s });

  const root = H(0.17, -0.13), n = 15, near = 1 - clamp((len3(sub3(tip, root)) - 0.25) / 0.45), line = trunkLine(root, unit3(add3(H0.f.map(v => v * mix(0.55, 1, near)), H0.u, mix(-0.85, -0.25, near))), tip, unit3(tipDir), n, unit3(add3(H0.f, [0, -1, 0], 0.7))), ax = []; let s = H0.s;
  for (let i = 0; i < n; i++) { const d = unit3(sub3(line[Math.min(n - 1, i + 1)], line[Math.max(0, i - 1)])), k = s[0] * d[0] + s[1] * d[1] + s[2] * d[2]; s = unit3(add3(s, d, -k)); ax.push(s); }
  g.tube('nose', line.map((p, i) => { const t = i / (n - 1), r = mix(0.16, 0.04, 1 - (1 - t) ** 1.5) * (1 + puff * 0.18 * Math.exp(-(((t - 0.72) / 0.16) ** 2))); return [...p, r, r * mix(0.86, 1.06, t)]; }), { k: 0.05, steps: 4, axis: ax });
  { const d = unit3(sub3(line[n - 1], line[n - 2])), a = ax[n - 1], up = cross3(a, d), end = line[n - 1]; for (const k of [1, -1]) g.tube('finger', [[...add3(add3(end, d, 0.02), up, k * 0.022), 0.017, 0.022], [...add3(add3(end, d, 0.052), up, k * mix(0.02, 0.011, grip)), 0.01, 0.014]], { k: 0.012, axis: a }); g.tip = add3(end, d, 0.05); g.tipDir = d; }

  for (const s of [1, -1]) {
    const S = s > 0 ? 'L' : 'R', n = (x) => `${x} ${S}`;
    T(n('cheek'), [[0.06, -0.13 + smile * 0.012, s * 0.115, 0.095, 0.07]], { k: 0.06 }); T(n('tuskroot'), [[0.12, -0.18, s * 0.105, 0.08, 0.058], [0.19, -0.27, s * 0.108, 0.055, 0.05]], { k: 0.05 });
    T(n('tusk'), [[0.18, -0.26, s * 0.108, 0.036, 0.036], [0.25, -0.375, s * 0.138, 0.034, 0.034], [0.35, -0.47, s * 0.165, 0.03, 0.03], [0.47, -0.5, s * 0.17, 0.024, 0.024], [0.55, -0.482, s * 0.163, 0.018, 0.018], [0.595, -0.46, s * 0.156, 0.0125, 0.0125]], { k: 0.005, steps: 6 });
    T(n('brow'), [[0.125, 0.055 + brow * 0.012, s * 0.135, 0.032, 0.03], [0.07, 0.06 + brow * 0.006, s * 0.165, 0.028, 0.025]], { k: 0.05 }); T(n('bag'), [[0.11, -0.055 + squint * 0.007, s * 0.15, 0.024, 0.018]], { k: 0.035 }); T(n('socket'), [[0.13, 0.002, s * 0.17, 0.03, 0.036]], { k: 0.014, cut: true });
    const E0 = spin(H0, 'u', s * 52), e = H(0.11, 0.002, s * 0.146), ly = clamp(lookYaw, -28, 28), lp = clamp(lookPitch, -20, 20), shut = clamp(blink), half = clamp(squint);
    g.part('eye', place(e, spin(spin(E0, 'u', ly), 's', -lp)), 0.039); g.part('lid', place(e, spin(E0, 's', -mix(mix(34, 14, half) + brow * 5 + lp * 0.4, -13, shut))), 0.0422); g.part('lidLow', place(e, spin(E0, 's', -mix(mix(-30, -12, half) + lp * 0.3, -12, shut))), 0.0419);
    // The ear hangs from its front edge and swings like a door, its free edge a little late.
    const hinge = H(-0.03, 0.0, s * 0.19), ear = (list, name, k) => { let p = hinge, last = 0; g.tube(n(name), list.map(([back, y, half, r], i) => { const a = ((earOpen + earWave * (s > 0 ? 1 : 0.94) * (0.4 + 1.5 * back)) * Math.PI) / 180 * (1 - 0.35 * back), d = add3(H0.f.map(v => -v * Math.cos(a)), H0.s, s * Math.sin(a)); p = add3(p, d, back - last); last = back; return [...add3(p, H0.u, y), r, half]; }), { k, steps: 6, axis: H0.u }); };
    ear([[-0.01, 0.02, 0.17, 0.03], [0.09, 0.0, 0.265, 0.026], [0.21, -0.018, 0.305, 0.025], [0.34, 0.0, 0.275, 0.023], [0.45, 0.03, 0.19, 0.018], [0.52, 0.045, 0.09, 0.016]], 'ear', 0.03); ear([[0.05, -0.24, 0.07, 0.02], [0.12, -0.32, 0.12, 0.017], [0.2, -0.33, 0.1, 0.016], [0.27, -0.29, 0.05, 0.014]], 'earlobe', 0.05);
    const flap = (back, y) => { let p = hinge, last = 0, q = 0; while (last < back - 1e-6) { q = Math.min(back, last + 0.09); const a = ((earOpen + earWave * (s > 0 ? 1 : 0.94) * (0.4 + 1.5 * q)) * Math.PI) / 180 * (1 - 0.35 * q); p = add3(p, add3(H0.f.map(v => -v * Math.cos(a)), H0.s, s * Math.sin(a)), q - last); last = q; } return add3(p, H0.u, y); };
    g.tube(n('ear rim'), [[0.0, 0.165], [0.09, 0.24], [0.21, 0.262], [0.34, 0.25], [0.455, 0.205], [0.53, 0.105], [0.54, 0.0], [0.49, -0.12], [0.38, -0.225], [0.3, -0.32], [0.2, -0.415], [0.11, -0.42], [0.05, -0.32]].map(([q, y]) => [...flap(q, y), 0.0185, 0.0185]), { k: 0.03, steps: 5, axis: H0.f });
  }
  for (const [n, s] of [['LF', 1], ['RF', -1], ['LH', 1], ['RH', -1]]) pillar(g, n, s, P.feet?.[n] ?? {}, b, n[1] === 'F' ? B.fx : B.hx, n[1] === 'F');
  const tail = [[...b(0.9, 1.12), 0.045, 0.04]]; let p = tail[0].slice(0, 3); for (let i = 1; i <= 6; i++) { const w = i / 6, A = axes(180 - wag * w, -78 + 14 * w + Math.abs(wag) * 0.25 * w); p = add3(p, A.f, 0.115); tail.push([...p, mix(0.034, 0.013, w), mix(0.031, 0.013, w)]); }
  g.tube('tail', tail, { k: 0.03, steps: 4 }); const A = axes(180 - wag * 1.2, -80); g.tube('tuft', [[...add3(p, A.f, -0.02), 0.016, 0.016], [...add3(p, A.f, 0.09), 0.02, 0.018], [...add3(p, A.f, 0.17), 0.008, 0.008]], { k: 0.01 });
  g.head = H; g.mouth = H(0.12, -0.31); g.brow = H(0.13, 0.0); g.nose = g.tip; g.root = root; g.base = neck;
  return g;
}
function pillar(g, n, s, F, b, x0, fore) {
  const x = x0 + (F.x ?? 0), y = F.y ?? 0, z = s * (fore ? 0.2 : 0.19), foot = place([x, y, z], axes(0, -(F.tilt ?? 0))), top = b(fore ? -0.46 : 0.52, fore ? 0.92 : 0.94, z), ankle = foot(-0.01, 0.17), { mid: knee } = reach3(top, ankle, fore ? 0.38 : 0.4, fore ? 0.375 : 0.385, fore ? (F.y > 0.02 ? [-1, 0.2, 0] : [-1, 0, 0]) : [-1, 0, 0]);
  const L = (name, st, k = 0.05) => g.tube(`${n} ${name}`, st, { k, steps: 6 }), at = (t) => mix3(top, knee, t), low = (t) => mix3(knee, ankle, t), out = (q, k) => [q[0], q[1], q[2] + s * k];
  if (fore) { L('shoulder', [[...b(-0.44, 1.12, s * 0.23), 0.2, 0.1], [...b(-0.46, 0.92, s * 0.25), 0.2, 0.11], [...out(at(0.4), 0.03), 0.16, 0.12]], 0.09); L('leg', [[...at(-0.12), 0.17, 0.13], [...at(0.55), 0.138, 0.122], [...knee, 0.115, 0.11], [...low(0.55), 0.1, 0.099], [...ankle, 0.106, 0.105], [...foot(0, 0.11), 0.11, 0.11]]); }
  else { L('thigh', [[...b(0.56, 1.06, s * 0.2), 0.26, 0.13], [...out(b(0.52, 0.8), s * 0 + 0.215), 0.22, 0.13], [...at(0.95), 0.15, 0.12]], 0.09); L('leg', [[...at(0.88), 0.145, 0.12], [...low(0.45), 0.11, 0.102], [...low(0.8), 0.1, 0.094], [...ankle, 0.102, 0.098], [...foot(0, 0.11), 0.112, 0.102]]); }
  g.tube(`${n} foot`, [[-0.045, 0.055, 0.054, 0.104], [0.02, 0.055, 0.055, 0.122], [0.062, 0.052, 0.051, 0.108]].map(([f, u, r, w]) => [...foot(f, u, 0), r, w]), { k: 0.04, axis: foot.A.s });
  for (const q of fore ? [-0.95, -0.48, 0, 0.48, 0.95] : [-0.75, -0.25, 0.25, 0.75]) g.tube(`${n} nail`, [[...foot(0.012 + 0.106 * Math.cos(q), 0.038, 0.116 * Math.sin(q)), 0.03, 0.028]], { k: 0.004, axis: foot.A.s, fwd: foot.A.f });
}

const HIDE = [0.47, 0.435, 0.405], DUST = [0.5, 0.42, 0.34], IVORY = [0.86, 0.8, 0.67], NAIL = [0.66, 0.59, 0.5], PINK = [0.7, 0.36, 0.34];
/** `bumps` says how deep the wrinkles are. The rings round the trunk and the legs are worked out in `look.skin`, from the place on the skin. */
export function paint({ name, p, n, u, up, head, hn }) {
  const part = name.replace(/^(LF|RF|LH|RH) | (L|R)$/g, ''), flow = [0.3, -0.9, 0]; let rgb = HIDE.map((v, i) => mix(v, DUST[i], clamp(1 - p[1] / 0.4) * 0.6)), bumps = 0.5;
  if (part === 'tusk') return { rgb: IVORY, fur: 0, gloss: 0.5, flow }; if (part === 'nail') return { rgb: NAIL, fur: 0, gloss: 0.3, flow, bumps: 0.1 }; if (part === 'tongue') return { rgb: PINK, fur: 0, gloss: 0.5, flow }; if (part === 'tuft') return { rgb: [0.09, 0.075, 0.07], fur: 0.045, gloss: 0.3, flow: [0, -1, 0] };
  if (part === 'nose') { bumps = 0.95; if (u > 0.96) rgb = [0.56, 0.44, 0.4]; } if (part === 'finger') rgb = [0.6, 0.45, 0.41]; if (/leg/.test(part)) bumps = 0.7;
  if (/ear/.test(part)) { bumps = 0.3; rgb = HIDE.map((v, i) => mix(v, [0.62, 0.47, 0.42][i], clamp(u - 0.35) * 0.7)); }
  if (part === 'jaw' && hn[1] > 0.35) return { rgb: PINK, fur: 0, gloss: 0.5, flow };
  if (/head|cheek|brow|bag/.test(part)) { const e = Math.hypot(head[0] - 0.125, head[1], Math.abs(head[2]) - 0.165); rgb = rgb.map(v => v * mix(0.62, 1, clamp((e - 0.036) / 0.05))); }
  return { rgb, fur: 0, gloss: 0.2, flow, bumps };
}
export const look = {
  eye: { iris: [0.27, 0.165, 0.075], ring: [0.06, 0.03, 0.015], pupil: 0.4, slit: 0, white: 0.05, iris_r: 0.76 }, lid: [0.4, 0.36, 0.33], wrinkle: 0.3, grain: 9, cell: 0.0115,
  detail: (name) => (/trunk|back|neck|shoulder|thigh/.test(name) ? 0.045 : /leg|ear|head|dome/.test(name) ? 0.03 : /nose|foot|cheek|jaw/.test(name) ? 0.021 : 0.014),
  // Wrinkles: rings round the trunk and legs, a net of fine folds everywhere else.
  skin: `float al=(-(vRest.x+1.03)*.54-(vRest.y-1.11)*.84)*.8,tk=smoothstep(.02,.13,al)*smoothstep(1.02,1.12,-vRest.x),lg=(1.-smoothstep(.58,.8,vRest.y))*(1.-tk),rk=max(tk,lg),ring=rk*pow(.5+.5*sin(mix(vRest.y*161.,al*190.,step(1.05,-vRest.x))+2.2*(texture(uHair,vRest*.5).r-.4)+1.2*sin(vRest.z*25.)),3.);vec3 q=vRest+.05*(texture(uHair,vRest*.42).rgb-.4);float f1=1.-abs(2.*texture(uHair,q*1.15).r-.62),f2=1.-abs(2.*texture(uHair,q*2.9+.4).r-.62),peb=texture(uHair,vRest*6.).r;
   float net=pow(clamp(f1,0.,1.),7.)*.9+pow(clamp(f2,0.,1.),5.)*.6,hh=-(net*.0045*(1.-rk*.6)+ring*.0055)*vHair.z+peb*.0011;vec3 sx=dFdx(vPos),sy=dFdy(vPos),r1=cross(sy,n),r2=cross(n,sx);float dt=dot(sx,r1);vec3 gr=sign(dt)*(dFdx(hh)*r1+dFdy(hh)*r2);if(vHair.y<.4&&vHair.z>.05){n=normalize(abs(dt)*n-gr*.85);c*=1.-.34*clamp(net*.8+ring,0.,1.)*vHair.z;c*=.86+.28*texture(uHair,vRest*.8).g*.5+.1*peb;}`,
  view: { from: [-6.6, 2.0, 8.6], to: [-0.3, 0.92, 0], fov: 14 },
};
const bucket = () => { const o = lathe([[0, 0], [0.7, 0], [0.74, 0.03], [0.98, 1.5], [1.04, 1.52], [1.05, 1.58], [1.0, 1.6], [0.95, 1.55], [0.71, 0.1], [0, 0.1]], 36); return o; };
const pond = () => lathe([[1, 0], [0.7, 0.015], [0, 0.02]], 30);
const apple = () => lathe([[0, -0.82], [0.3, -0.92], [0.55, -0.88], [0.86, -0.5], [1.0, 0.05], [0.95, 0.5], [0.72, 0.8], [0.42, 0.88], [0.16, 0.76], [0, 0.62]], 30, (q, t) => 1 + 0.035 * Math.cos(q * 5) * (1 - t));
const stem = () => lathe([[0.05, 0], [0.045, 0.3], [0.07, 0.55], [0, 0.56]], 8);
export const shapes = { bucket, pond, apple, stem };

export const mind = {
  stances: { stand: 1, proud: 0, rest: 0 }, home: 'stand', dozeAfter: 24, near: 0.7, foodNear: 0.35, bowl: [-1.5, 0.3], hand: 0.17, pace: 0.45, turn: { yaw: [-24, 62], pitch: [-20, 24] },
  treats: { apple: { r: 0.075, shape: 'apple' }, water: { r: 0.001, shape: 'bucket', water: true } }, level: (a) => { let h = 0; for (const k in a.stance) h += STANCES[k].hp * a.stance[k]; return h; },
  region(name) { const n = name.replace(/^(LF|RF|LH|RH) | (L|R)$/g, ''); if (/nose|finger/.test(n)) return 'nose'; if (/tusk$/.test(n)) return 'tusk'; if (/ear/.test(n)) return 'ear'; if (/jaw|tongue/.test(n)) return 'chin'; if (/head|dome|brow|cheek|bag/.test(n)) return 'head'; if (/leg|foot|nail/.test(n)) return name.startsWith('LF') ? 'pawL' : name.startsWith('RF') ? 'pawR' : 'rump'; if (/tail|tuft/.test(n)) return 'tail'; return n === 'thigh' ? 'rump' : n === 'shoulder' ? 'side' : 'back'; },
  tap(a, where) { const m = a.memory; if (/paw/.test(where)) m.wave = { n: where === 'pawL' ? 'LF' : 'RF', left: 2.4 }; else if (where === 'nose') { m.curl = 1.6; a.mood.joy = Math.min(1, a.mood.joy + 0.15); } else if (where === 'air') { m.call = 2.2; a.sound('trumpet'); a.mood.wonder = 0.6; } else if (where === 'ear') m.flap = 1.8; else { a.startle = 0.4; a.mood.wonder = 0.5; } },
  act(a, P, dt) {
    const { mood, pet, t } = a, m = a.memory, f = a.food, dec = (k) => (m[k] = Math.max(0, (m[k] ?? 0) - dt)), sleepy = clamp((0.55 - mood.awake) / 0.5), joy = mood.joy, petted = pet.feel, where = pet.where, bliss = petted * clamp(pet.long / 1.2), curl = dec('curl'), call = dec('call'), flap = dec('flap');
    const wants = f && !f.eaten; if (m.act && !f) m.act = null; if (wants && !m.act) m.act = { is: 'reach', at: 0 }; const act = m.act; if (act) act.at += dt; const go = (is) => { act.is = is; act.at = 0; };
    a.want = call > 0 || act?.is === 'spray' ? 'proud' : sleepy > 0.3 || bliss > 0.7 ? 'rest' : 'stand';
    a.face(P, { speed: mix(0.75, 0.35, sleepy), share: 0.62, pitchBy: (act?.is === 'spray' ? 6 : 0) + bliss * (where === 'chin' ? 10 : 2) - sleepy * 8, yawBy: 0 });
    P.tilt = a.spring('tilt', bliss * (where === 'ear' ? 9 : 4) * Math.sin(t * 1.1) + wave(t * 0.35, 2) * 2, 0.7); P.brow = a.spring('brow', (wants ? 0.8 : 0) + mood.wonder + a.startle - sleepy * 0.4, 1.5); P.squint = a.spring('squint', clamp(bliss * 1.1 + sleepy * 0.8 + (joy - 0.55) * 0.5 - a.startle), 1.2); P.blink = Math.max(P.blink, a.spring('shut', sleepy > 0.65 || (bliss > 0.85 && pet.long > 2.4) ? 1 : 0, 0.9)); P.smile = a.spring('smile', bliss + joy * 0.6, 0.9);
    // Ears fan slowly to keep cool, and wide and fast when it is glad.
    const glad = clamp(joy * 1.2 - 0.35 + (wants ? 0.35 : 0) + (flap > 0 ? 1 : 0)) * (1 - sleepy); a.wagAt += dt * mix(1.5, 5.2, glad); P.earOpen = a.spring('earOpen', this_open(a) + glad * 14 + a.startle * 22 - bliss * 6, 0.9, 0.8); P.earWave = Math.sin(a.wagAt) * mix(5, 19, glad) + a.spring('earLag', clamp(-(a.s.d.yaw ?? 0) * 0.12, -12, 12), 1.1, 0.4); P.pupil = 1 + (wants ? 0.2 : 0);
    // The trunk. `goal` is where the tip should be, `aim` which way it points there.
    const root = a.rig?.root ?? [-1.03, 1.1, 0], fw = a.rig?.head.A.f ?? [-1, 0, 0], sd = a.rig?.head.A.s ?? [0, 0, 1], hang = add3(add3([root[0], 0, root[2]], fw, 0.24 + 0.05 * wave(t * 0.8)), sd, 0.09 * Math.sin(t * 0.9) * (1 - sleepy * 0.6)), mouth = a.rig?.mouth ?? [-1, 0.9, 0]; hang[1] = 0.16 + 0.03 * wave(t, 3) - sleepy * 0.05;
    let goal = hang, aim = add3([0, 0.35, 0], fw, 0.9), quick = 0.75, jaw = 0, grip = 0; const point = (q) => unit3(add3(sub3(q, root), [0, -1, 0], 0.25)), F = a.finger;
    if (act) {
      const held = act.is === 'carry';
      if (act.is === 'reach') { const at = f.water ? add3(f.at, [0, 0.36, 0]) : f.at; goal = at; aim = f.water ? [-0.1, -1, 0] : point(at); quick = 1.25; const d = len3(sub3(a.rig.tip, at)); if (f.held && len3(sub3(at, root)) > TRUNK * 1.15) quick = 0.9; if (!f.water && d < 0.13) { f.held = false; go('carry'); a.sound('pat'); } if (f.water && !f.held && f.landed && d < 0.16) go('sip'); }
      else if (act.is === 'carry') { grip = 1; const k = clamp(act.at / 1.1); goal = mix3(add3(root, fw, 0.75 - 0.2 * k), add3(mouth, fw, 0.06), ease(clamp(act.at * 1.1 - 0.1))); if (k < 0.5) goal[1] = mix(a.rig.tip[1], goal[1], 0.5); aim = unit3([-fw[0] * 0.35, 1, -fw[2] * 0.35]); quick = 1.15; jaw = 22 * clamp(act.at * 1.6 - 0.4); const d = len3(sub3(a.rig.tip, mouth)); if ((d < 0.15 && act.at > 0.95) || act.at > 3) { f.eaten = true; a.chew = 2.8; go('chew'); a.sound('crunch'); a.bits(mouth, [0.93, 0.88, 0.7], 5, 0.2); } }
      else if (act.is === 'chew') { a.chew -= dt; jaw = 7 + 6 * Math.sin(t * 7.5); if (a.chew < 2.2) quick = 0.7; else { goal = add3(mouth, fw, 0.08); aim = unit3([-fw[0] * 0.35, 1, -fw[2] * 0.35]); } if (Math.sin(t * 7.5) > 0.95 && !m.bit) { m.bit = true; a.sound('munch'); } if (Math.sin(t * 7.5) < 0) m.bit = false; if (a.chew <= 0) { a.food = null; m.act = null; a.quiet = 0; mood.joy = Math.min(1, joy + 0.35); } }
      else if (act.is === 'sip') { goal = add3(f.at, [0, 0.2, 0]); aim = [0.05, -1, 0]; P.puff = 0.5 + 0.5 * Math.sin(act.at * 9); if (act.at > 1.5) go('raise'); }
      else if (act.is === 'raise' || act.is === 'spray') { const w = act.is === 'spray' ? 0.09 * Math.sin(act.at * 5) : 0; goal = add3(add3([root[0], 1.95, root[2]], fw, 0.32), sd, 0.1 + w); aim = unit3([-fw[0] * 0.15 + 0.25, 1, -0.1 + w * 3]); quick = 0.95; jaw = 7; P.puff = act.is === 'raise' ? 1 : 1 - act.at / 1.8; if (act.is === 'raise' && a.rig.tip[1] > 1.72) { go('spray'); a.sound('splash'); }
        if (act.is === 'spray') { const d = a.rig.tipDir; for (let i = 0; i < 9; i++) a.crumbs.push({ at: [...a.rig.tip], v: [d[0] * 1.6 + 0.5 + (Math.random() - 0.5) * 1.5, d[1] * 1.9 + (Math.random() - 0.3) * 0.9, d[2] * 1.5 + (Math.random() - 0.4) * 1.5], color: [0.72, 0.9, 1], size: 0.007 + Math.random() * 0.011, a: 0.8, life: 1.5 }); mood.joy = Math.min(1, joy + dt * 0.4); if (act.at > 1.8) { f.eaten = true; a.food = null; m.act = null; a.quiet = 0; } } }
      if (held && f) f.at = add3(a.rig.tip, a.rig.tipDir, 0.03);
    } else if (call > 0) { goal = add3(add3([root[0], 1.78, root[2]], fw, 0.5), sd, 0.05 * Math.sin(t * 20)); aim = unit3([fw[0] * 0.5, 1, fw[2] * 0.5]); jaw = 15; quick = 1.3; }
    else if (curl > 0) { goal = add3(add3(root, fw, 0.5), [0, 0.12, 0], 1); aim = unit3([-fw[0] * 0.7, 0.8, -fw[2] * 0.7]); quick = 1.2; }
    else if (F && a.quiet < 3 && sleepy < 0.5) { // It feels for the child's finger, and sniffs it.
      const q = a.player.under(F.x, F.y, add3(root, add3(fw, a.toward(root)), 0.35)), d = sub3(q, root), l = len3(d); if (l < TRUNK * 1.25 && !(pet.on && /back|side|rump/.test(where))) { goal = add3(root, unit3(d), Math.min(l - 0.07, TRUNK * 0.93)); goal[1] = Math.max(0.09, goal[1] + 0.02 * Math.sin(t * 8)); aim = unit3(d); quick = 1.1; m.near = l; } }
    if (bliss > 0.5 && !act && /head|ear|chin/.test(where)) { goal = add3(add3(root, fw, 0.42), [0, -0.5, 0], 1); aim = unit3([-fw[0] * 0.6, 0.8, 0]); quick = 0.6; }
    { const d = sub3(goal, root), l = len3(d), k = Math.min(1, (TRUNK * 0.965) / l); goal = add3(root, d, k); } const far = clamp(1 - len3(sub3(goal, a.rig?.tip ?? goal)) / 1.2, 0.55, 1);
    P.tip = ['tx', 'ty', 'tz'].map((k, i) => a.spring(k, goal[i], quick * far, 0.88)); P.tip[1] = Math.max(0.055, P.tip[1]); const tn = sub3(P.tip, root), tl = len3(tn); if (tl > TRUNK * 0.975) P.tip = add3(root, tn, (TRUNK * 0.975) / tl); P.tipDir = unit3(['ax', 'ay', 'az'].map((k, i) => a.spring(k, aim[i], quick * 1.1, 1)).map((v, i) => v + (i === 1 ? 1e-4 : 0))); P.grip = a.spring('grip', grip, 5); P.puff = a.spring('puff', P.puff ?? 0, 3); P.jaw = a.spring('jaw', jaw, 5, 0.9);
    a.sound('rumble', a.spring('rumble', bliss > 0.4 ? 1 : 0, 0.7));
    if (m.wave) { m.wave.left -= dt; if (m.wave.left <= 0) m.wave = null; } else m.last ??= 'LF'; const up = a.spring('up', m.wave ? 1 : 0, 0.95), n = m.wave ? (m.last = m.wave.n) : m.last ?? 'LF', feet = {}; if (up > 0.005) feet[n] = { x: -0.2 * up, y: (0.24 + 0.03 * Math.sin(t * 5)) * up, tilt: 26 * up }; P.feet = feet;
    P.lean = a.spring('lean', wave(t * 0.35, 7) * 0.022 + (up > 0.1 ? (n === 'LF' ? -0.03 : 0.03) : 0) + petted * (/side|back/.test(where) ? 0.03 : 0), 0.5); P.sway = 0; P.nudge = a.spring('nudge', (wants ? 0.03 : 0) + wave(t * 0.25, 9) * 0.008, 0.5); P.wag = Math.sin(t * mix(1.3, 4.5, glad)) * mix(12, 30, glad) * (1 - sleepy * 0.7); P.roll = a.spring('roll', petted * -1.2, 0.5);
    a.doing = sleepy > 0.8 ? 'asleep' : act?.is === 'chew' ? 'eating' : act?.is === 'sip' ? 'drinking it up' : /raise|spray/.test(act?.is) ? 'spraying water' : act ? 'reaching for it' : call > 0 ? 'calling' : up > 0.3 ? 'waves a foot' : bliss > 0.4 ? 'enjoying it' : F && a.quiet < 3 ? 'feeling for your finger' : joy > 0.65 ? 'happy' : sleepy > 0.2 ? 'getting sleepy' : 'waiting';
  },
  props(a) {
    const f = a.food; if (!f?.at || f.eaten) return []; if (f.water) { const s = 0.19, at = [f.at[0], Math.max(0, f.at[1]), f.at[2]]; return [{ shape: 'bucket', m: put(at, s), color: [0.2, 0.45, 0.72], gloss: 0.5 }, { shape: 'pond', m: put(add3(at, [0, s * 1.36, 0]), s * 0.93), color: [0.35, 0.62, 0.75], gloss: 0.9 }]; }
    const q = { yaw: 0.4, roll: a.memory.act?.is === 'carry' ? 0.6 : 0.12 }; return [{ shape: 'apple', m: put(f.at, f.r, q), color: [0.74, 0.1, 0.11], gloss: 0.62 }, { shape: 'stem', m: put(add3(f.at, [-0.02 * Math.sin(q.roll), f.r * 0.62, 0]), f.r * 1.1, q), color: [0.3, 0.2, 0.1], gloss: 0.2 }];
  },
};
const this_open = (a) => { let h = 0; for (const k in a.stance) h += STANCES[k].open * a.stance[k]; return h; };
