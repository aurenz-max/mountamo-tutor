/**
 * Parts of a person, built from living shapes (flesh.mjs). Each part takes `P`, which puts a point of the part into the
 * scene, so the same hand or foot can stand alone or sit at the end of an arm or a leg.
 */
const clamp = (t) => Math.max(0, Math.min(1, t));

/** Skin colours, from light to deep. */
export const SKIN = { light: '#c98a68', tan: '#a9694a', brown: '#7d4a30', deep: '#573020' };
export const people = (tone, more = {}) => ({ skin: { color: SKIN[tone], gloss: 0.32 }, nail: { color: { light: '#d8a08a', tan: '#c08a74', brown: '#a87862', deep: '#8f6250' }[tone], gloss: 0.7 }, ...more });

/** A right foot, 2.6 long, that points to -x and stands on y = 0. Its big toe is on the +z side. The leg goes up from [0.52, 1.1, 0]. */
export function foot(b, P = (p) => p, s = 1) {
  const T = (name, st, q) => b.tube(name, st.map(([x, y, z, r, w]) => [...P([x * s, y * s, z * s]), r * s, w * s]), { steps: 7, ...q, k: (q?.k ?? 0.12) * s });
  T('foot', [[0.86, 0.3, 0, 0.29, 0.29], [0.4, 0.33, 0, 0.28, 0.29], [-0.2, 0.32, -0.02, 0.25, 0.36], [-0.75, 0.23, 0, 0.19, 0.45], [-1.08, 0.17, -0.02, 0.14, 0.43]]);
  T('foot', [[0.52, 1.1, 0, 0.26, 0.24], [0.5, 0.82, 0, 0.29, 0.25], [0.2, 0.6, 0.02, 0.23, 0.25], [-0.35, 0.42, 0.06, 0.17, 0.28], [-0.9, 0.26, 0.05, 0.12, 0.32]], { k: 0.2 });
  T('foot', [[0.84, 1.1, 0, 0.09, 0.08], [0.92, 0.75, 0, 0.08, 0.075], [0.98, 0.4, 0, 0.12, 0.16]], { k: 0.16 }); // the cord behind the ankle
  for (const z of [0.22, -0.23]) T('foot', [[0.5, 0.86 + z * 0.1, z, 0.12, 0.09]], { k: 0.14 });
  T('foot', [[0.35, -0.02, 0.44, 0.1, 0.12], [-0.1, 0.0, 0.46, 0.17, 0.2], [-0.5, -0.02, 0.48, 0.08, 0.1]], { k: 0.16, cut: true }); // the arch
  [[0.27, -1.68, 0.135, 0.15, 0.3], [0.05, -1.64, 0.095, 0.1, 0.06], [-0.13, -1.55, 0.09, 0.092, -0.13], [-0.28, -1.43, 0.085, 0.087, -0.3], [-0.41, -1.28, 0.08, 0.085, -0.44]].forEach(([z, x, r, w, tip], i) => {
    T(`toe${i}`, [[-0.95, 0.2, z, r, w], [x * 0.5 - 0.5, 0.2 + (i ? 0.03 : 0), (z + tip) / 2, r * 0.9, w * 0.88], [x, r + 0.01, tip, r, w]], { k: 0.035 });
    (b.nails ??= []).push({ at: P([(x + 0.0) * s, 0, tip * s]), y: P([0, (r + 0.01) * s, 0])[1], a: r * 0.8 * s, c: w * 0.66 * s });
  });
}
/** Says which spots of a foot are nails. */
export const footPaint = (name, p, body) => (/^toe/.test(name) && body.nails.some((q) => p[1] > q.y && Math.hypot((p[0] - q.at[0]) / q.a, (p[2] - q.at[2]) / q.c) < 1) ? 'nail' : null);

/** A right hand, about 2 long, open, with its palm to +z and its fingers to +y. The wrist is at the origin. `curl` bends the fingers forward. */
export function hand(b, P = (p) => p, { s = 1, curl = 0.12, axis = [1, 0, 0] } = {}) {
  const T = (name, st, q) => b.tube(name, st.map(([x, y, z, r, w]) => [...P([x * s, y * s, z * s]), r * s, w * s]), { axis, steps: 7, ...q, k: (q?.k ?? 0.1) * s });
  T('palm', [[0, -0.75, 0, 0.17, 0.235], [0, -0.3, 0, 0.155, 0.225], [0, 0.0, 0, 0.16, 0.25], [0.0, 0.25, 0, 0.17, 0.37], [0, 0.6, 0, 0.155, 0.43], [0, 0.92, 0, 0.12, 0.42]]);
  T('palm', [[-0.27, 0.2, 0.07, 0.13, 0.13], [-0.3, 0.55, 0.07, 0.1, 0.11]], { k: 0.12 });
  // Four fingers, each with three bones.
  [[-0.33, 0.9, 0.66, 0.088, -0.17], [-0.115, 0.97, 0.86, 0.1, -0.045], [0.115, 0.98, 0.93, 0.103, 0.035], [0.335, 0.93, 0.83, 0.1, 0.13]].forEach(([x, y, l, r, lean], i) => {
    const at = (t) => { const c = curl * t * t * l; return [x + lean * t * l * 1.4, y + l * t - c * 0.2, 0.02 + c]; };
    T(`finger${i}`, [[...at(-0.12), r, r * 1.02], [...at(0.18), r * 0.98, r], [...at(0.4), r * 0.88, r * 0.97], [...at(0.56), r * 0.94, r * 0.94], [...at(0.72), r * 0.82, r * 0.9], [...at(0.88), r * 0.86, r * 0.88], [...at(1), r * 0.7, r * 0.76]], { k: 0.03 });
  });
  T('thumb', [[0.2, 0.18, 0.1, 0.17, 0.17], [0.42, 0.4, 0.14, 0.15, 0.15], [0.6, 0.62, 0.15, 0.115, 0.12], [0.76, 0.84, 0.15, 0.11, 0.115], [0.87, 1.05, 0.13, 0.08, 0.088]], { k: 0.1 });
}
/** How light the palm side is at (x, y) of the hand: the lines of the palm and of the finger joints are darker. */
export function palmLines(x, y) {
  const near = (px, py, w) => Math.exp(-((Math.hypot(px, py) / w) ** 2)), lines = [[[-0.4, 0.72], [-0.1, 0.71], [0.12, 0.8], [0.22, 0.93]], [[0.4, 0.66], [0.15, 0.62], [-0.12, 0.5], [-0.32, 0.36]], [[0.4, 0.62], [0.2, 0.52], [0.08, 0.34], [0.05, 0.08]]];
  let d = 9; for (const l of lines) for (let i = 0; i + 1 < l.length; i++) { const [a, c] = [l[i], l[i + 1]], v = [c[0] - a[0], c[1] - a[1]], t = clamp(((x - a[0]) * v[0] + (y - a[1]) * v[1]) / (v[0] ** 2 + v[1] ** 2)); d = Math.min(d, Math.hypot(x - a[0] - v[0] * t, y - a[1] - v[1] * t)); }
  return 1 - 0.38 * near(d, 0, 0.017);
}

/** A rolled cloth cuff round a wrist, an ankle or a thigh, closed at the far end. `ring(a, out, up)` gives a point of it. */
export function cuff(b, name, ring, { low = 0, high = 0.5, thick = 0.07 } = {}) {
  const line = [[-0.02, low + 0.03], [thick * 0.6, low], [thick, low + 0.05], [thick, low + (high - low) * 0.5], [thick, high - 0.05], [thick * 0.6, high], [-0.06, high + 0.01], [-0.16, high + 0.01]];
  const rings = line.map(([o, y]) => Array.from({ length: 48 }, (_, j) => ring((j / 48) * 2 * Math.PI, o, y))), last = rings.at(-1), mid = [0, 1, 2].map((c) => last.reduce((s, p) => s + p[c] / 48, 0));
  for (const k of [0.7, 0.4, 0.1]) rings.push(last.map((p) => p.map((v, c) => mid[c] + (v - mid[c]) * k)));
  b.loft(name, rings, { cap: true });
}
