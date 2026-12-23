/** The parts that dogs and cats share: four legs on paws, each foot put where it stands and the bones above it following. */
import { add3, axes, cross3, mix, mix3, place, reach3, unit3 } from './rig.js';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const leg = (g, n, name, by, st, k) => g.tube(`${n} ${name}`, st.map(p => [p[0], p[1], p[2], p[3] * by, p[4] * by]), { k, steps: 6 });
/** `P.feet` moves a foot from its place: x, y, z, `tilt` (toes down), `fold` (degrees at the wrist or hock). `c` and `q` say where a spot of the chest and the hips is now. */
export function legs(g, P, B, plan, c, q) {
  const { fore: F0, hind: H0 } = plan;
  for (const [n, s] of [['LF', 1], ['RF', -1]]) {
    const F = P.feet?.[n] ?? {}, x = B.fx + (F.x ?? 0), y = F.y ?? 0, z = s * F0.z + (F.z ?? 0) + 0, t = F.tilt ?? 0, phi = B.ff + t * 0.75 + (F.fold ?? 0), foot = place([x, y, z], axes(0, -t + (F.up ?? 0)));
    const k = F0.flesh, l = F0.bone, root = foot(-0.058 * plan.paw, 0.082 * plan.paw), a = (phi * Math.PI) / 180, knee = [root[0] + F0.meta * Math.cos(a), root[1] + F0.meta * Math.sin(a), root[2]];
    const blade = c(...F0.blade, s * F0.wide * 0.84), point = c(...F0.point, s * F0.wide), { mid: elbow } = reach3(point, knee, ...F0.bones, [1, -0.35, s * 0.1]);
    leg(g, n, 'shoulder', k, [[...blade, 0.078, 0.045], [...mix3(blade, point, 0.5), 0.105, 0.054], [...mix3(point, elbow, 0.1), 0.085, 0.06]], 0.07);
    leg(g, n, 'arm', k, [[...point, 0.075, 0.058], [...mix3(point, elbow, 0.85), 0.085, 0.06]], 0.06);
    leg(g, n, 'triceps', k, [[...mix3(blade, elbow, 0.42), 0.075, 0.042], [...add3(elbow, [0.02, 0.03, 0]), 0.062, 0.046]], 0.06);
    leg(g, n, 'forearm', l, [[...elbow, 0.082, 0.066], [...mix3(elbow, knee, 0.3), 0.074, 0.061], [...mix3(elbow, knee, 0.72), 0.055, 0.05], [...knee, 0.051, 0.049]], 0.035);
    leg(g, n, 'wrist', l, [[...knee, 0.051, 0.049], [...mix3(knee, root, 0.5), 0.044, 0.044], [...root, 0.047, 0.05]], 0.02);
    paw(g, n, foot, plan.paw);
  }
  for (const [n, s] of [['LH', 1], ['RH', -1]]) {
    const F = P.feet?.[n] ?? {}, x = B.hx + (F.x ?? 0), z = s * mix(H0.z, H0.z + 0.058, B.splay), t = F.tilt ?? 0, foot = place([x, F.y ?? 0, z], axes(s * 8 * B.splay, -t));
    const k = H0.flesh, l = H0.bone, root = foot(-0.056 * plan.paw, 0.075 * plan.paw), a = ((B.hf + t * 0.6 + (F.fold ?? 0)) * Math.PI) / 180, hock = [root[0] + H0.meta * Math.cos(a), root[1] + H0.meta * Math.sin(a), root[2]];
    const hip = q(...H0.hip, s * H0.wide), { mid: stifle } = reach3(hip, hock, ...H0.bones, [-1, mix(0.12, 0.7, B.splay), s * mix(0.06, 0.3, B.splay)]), out = (p, k) => [p[0], p[1], p[2] + s * k];
    leg(g, n, 'thigh', k, [[...out(hip, 0.012), 0.165, 0.085], [...out(mix3(hip, stifle, 0.55), 0.024), 0.142, 0.078], [...out(mix3(hip, stifle, 0.96), 0.01), 0.105, 0.072]], 0.08);
    leg(g, n, 'ham', k, [[...q(H0.hip[0] + 0.15, H0.hip[1] + 0.02, s * H0.wide * 0.8), 0.09, 0.07], [...mix3(q(H0.hip[0] + 0.14, H0.hip[1] - 0.02, s * H0.wide), hock, 0.36), 0.085, 0.058], [...add3(mix3(stifle, hock, 0.5), unit3(sub(hock, hip)), 0.02), 0.05, 0.042]], 0.07);
    leg(g, n, 'gaskin', l, [[...stifle, 0.083, 0.062], [...mix3(stifle, hock, 0.35), 0.069, 0.051], [...mix3(stifle, hock, 0.75), 0.043, 0.036], [...hock, 0.041, 0.037]], 0.04);
    const u = unit3(sub(hock, root)), r = unit3(cross3([0, 0, 1], u)), heel = add3(add3(hock, u, 0.03), r, -0.028);
    leg(g, n, 'heel', l, [[...mix3(mix3(stifle, hock, 0.6), heel, 0.3), 0.022, 0.018], [...heel, 0.023, 0.021]], 0.03);
    leg(g, n, 'hock', l, [[...hock, 0.043, 0.039], [...mix3(hock, root, 0.55), 0.033, 0.032], [...root, 0.039, 0.041]], 0.022);
    paw(g, n, foot, plan.paw * 0.95);
  }
}
function paw(g, n, F, e) {
  const t = (name, st, k) => g.tube(`${n} ${name}`, st.map(([f, u, s, r, w]) => [...F(f * e, u * e, s * e), r * e, w * e]), { k, steps: 4, axis: F.A.s, fwd: st.length === 1 ? F.A.f : null });
  t('paw', [[-0.06, 0.07, 0, 0.042, 0.044], [-0.025, 0.05, 0, 0.045, 0.054], [0.025, 0.04, 0, 0.037, 0.056]], 0.022);
  for (const [s, f] of [[-0.041, 0.034], [-0.0145, 0.052], [0.0145, 0.052], [0.041, 0.034]]) {
    t('toe', [[f - 0.025, 0.036, s * 0.95, 0.029, 0.0195], [f + 0.014, 0.027, s, 0.025, 0.0185]], 0.007);
    t('claw', [[f + 0.036, 0.021, s, 0.0075, 0.0065], [f + 0.052, 0.012, s, 0.004, 0.004]], 0.002);
  }
}

