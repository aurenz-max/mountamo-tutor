/** A corn-coloured rat snake sliding to the left. The bends run back along its body as it goes. One unit is about 45 cm. */
import { Body, frame } from '../../kit/flesh.mjs';
import { TAU, clamp, ease } from '../../kit/legs.mjs';

const N = 72, BENDS = 1.9;
export function build(t = 0) {
  const b = new Body(), at = (u) => { const amp = 0.34 * ease(clamp(u / 0.2)) * (1 - 0.35 * u); return [-0.95 + 1.95 * u, amp * Math.sin(TAU * (BENDS * u - t) + 0.6)]; }, pts = [];
  const thick = (u) => 0.036 + 0.05 * ease(clamp((u - 0.03) / 0.22)) - 0.082 * ease(clamp((u - 0.5) / 0.5)) ** 1.1;
  for (let i = 0; i <= N; i++) { const u = i / N, [x, z] = at(u), r = Math.max(0.004, thick(u)), rise = 0.13 * (1 - ease(clamp(u / 0.17))); pts.push([x, r * 0.93 + rise, z, r, r]); }
  b.tube('body', pts, { k: 0.01, steps: 2 });
  const [x0, z0] = at(0), H = frame([x0, pts[0][1] + 0.005, z0], -7, { yaw: 0 }), T = (name, st, q) => b.tube(name, st.map(([f, u, z, r, w]) => [...H(f, u, z), r, w]), { k: 0.02, ...q });
  T('head', [[-0.05, 0.0, 0, 0.036, 0.042], [0.02, 0.004, 0, 0.044, 0.062], [0.09, 0.0, 0, 0.038, 0.05], [0.15, -0.008, 0, 0.024, 0.031]], { steps: 7 });
  for (const s of [1, -1]) {
    b.eye('eye', b.outside(H(0.09, 0.015, s * 0.03), [-0.3, 0.3, s * 0.9], -0.006), 0.0145);
    T('mouth', [[0.0, -0.012, s * 0.062, 0.002, 0.01], [0.09, -0.012, s * 0.05, 0.002, 0.01], [0.175, -0.012, s * 0.01, 0.002, 0.01]], { k: 0.003, cut: true });
  }
  const out = Math.max(0, Math.sin(TAU * (t * 2 + 0.05))), L = 0.03 + 0.11 * out, lick = 0.03 * Math.sin(TAU * t * 6) * out;
  if (out > 0.05) { b.lock('tongue', [H(0.16, -0.014), H(0.17 + L * 0.5, -0.016), H(0.17 + L, -0.016 + lick)], 0.0062, { flat: 0.5, root: 1, tip: 0.8, n: 8 }); for (const s of [1, -1]) b.lock('tongue', [H(0.165 + L, -0.016 + lick), H(0.19 + L, -0.014 + lick * 1.3, s * 0.012), H(0.21 + L, -0.01 + lick * 1.5, s * 0.024)], 0.0046, { flat: 0.6, root: 1, tip: 0.3, n: 6 }); }
  return b;
}

export const mats = { skin: { color: '#a5733a', gloss: 0.5 }, mark: { color: '#7a2c16', gloss: 0.5 }, edge: { color: '#1f1210', gloss: 0.5 }, pale: { color: '#c2ac84', gloss: 0.45 }, eye: { color: '#120b08', gloss: 0.97 }, tongue: { color: '#8c1f1f', gloss: 0.5 } };
export function paint(name, u, up, side, p) {
  if (name === 'eye' || name === 'tongue') return name;
  if (name === 'mouth') return ['edge', 0.8];
  if (name === 'body') up = -up; // this tube runs from head to tail
  const a = Math.atan2(side, up); // round the body from the top
  if (name === 'head') { return up < -0.35 ? 'pale' : u > 0.05 && u < 0.62 && Math.abs(Math.abs(side) - 0.45 - 0.2 * Math.sin(u * 5)) < 0.14 && up > 0.2 ? 'mark' : ['skin', 1.05]; }
  const scale = 1 + 0.13 * Math.sin(u * 900 + a * 9) * Math.sin(u * 900 - a * 9);
  if (up < -0.62) return ['pale', scale];
  const n = 26, f = u * n - Math.floor(u * n) - 0.5, saddle = Math.hypot(f / 0.36, a / 1.0), k2 = u * n + 0.5, g = k2 - Math.floor(k2) - 0.5, spot = Math.hypot(g / 0.22, (Math.abs(a) - 1.45) / 0.3);
  const m = Math.min(saddle, spot);
  return m < 0.78 ? ['mark', scale] : m < 1 ? ['edge', scale] : ['skin', scale * (1.1 - 0.12 * clamp(up))];
}
export const creature = { view: { from: [-3.4, 3.6, 5.6], to: [0.0, 0.03, 0.02], fov: 16.5, size: 1000 }, motion: { seconds: 1.8, frames: 20 }, still: 0.08, step: 0.05, fill: 0.26, build, mats, paint, base: 'skin', cell: 0.0062 };
