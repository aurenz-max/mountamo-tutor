/**
 * What makes an animal alive: it notices, it wants, it feels, and it never jumps from one pose to the next. Every joint and every
 * feature of the face is a spring that is always on its way somewhere, so a new thing to do starts from wherever the body is now.
 * One animal's own habits (what it likes, how it sits, what it does with food) are in its `mind`.
 */
import { add3, clamp, dot3, len3, mix, mix3, sub3, unit3 } from './rig.js';

const DEG = 180 / Math.PI;
export const wave = (t, k = 0) => Math.sin(t * 0.71 + k * 3.1) * 0.5 + Math.sin(t * 1.27 + k * 5.7) * 0.3 + Math.sin(t * 2.11 + k * 1.9) * 0.2;

/** Values that travel to their targets like weights on springs. */
export class Springs {
  v = {}; d = {}; to = {};
  constructor(start) { for (const k in start) { this.v[k] = this.to[k] = start[k]; this.d[k] = 0; } }
  /** `speed` is how many times a second it could get there and back; `bounce` 1 stops dead, less than 1 swings past. */
  go(k, target, speed, bounce, dt) {
    if (!(k in this.v)) { this.v[k] = target; this.d[k] = 0; } this.to[k] = target;
    const w = speed * 6.283, steps = Math.max(1, Math.ceil(dt * w * 2.5)), h = dt / steps; for (let i = 0; i < steps; i++) { this.d[k] += (w * w * (target - this.v[k]) - 2 * bounce * w * this.d[k]) * h; this.v[k] += this.d[k] * h; }
    return this.v[k];
  }
}

export class Alive {
  constructor(player, animal, { still = false, sound = () => {} } = {}) {
    Object.assign(this, { player, animal, mind: animal.mind, sound, still }); this.t = 0; this.s = new Springs({});
    this.finger = null; this.quiet = 0; this.mood = { joy: 0.35, awake: 1, trust: 0.5, wonder: 0 }; this.breathAt = 0; this.wagAt = 0; this.blinkIn = 1.4; this.blinking = 0; this.gaze = { yaw: 40, pitch: 0 }; this.wander = { at: null, left: 0 };
    this.pet = { on: 0, where: '', still: 0, long: 0 }; this.trail = []; this.food = null; this.chew = 0; this.startle = 0; this.stance = { ...this.mind.stances }; this.want = this.mind.home; this.memory = {}; this.crumbs = []; this.doing = 'waiting';
    this.step(0.001);
  }

  // What the child does.
  /** x, y run 0 to 1 over the canvas. */
  touch(x, y, down, fresh) {
    const now = this.t, was = this.finger, v = was ? Math.hypot(x - was.x, y - was.y) / Math.max(0.008, now - was.t) : 0;
    this.finger = { x, y, down, t: now, v: was ? mix(was.v, v, 0.35) : 0, from: fresh ? now : was?.from ?? now, moved: fresh ? 0 : (was?.moved ?? 0) + (was ? Math.hypot(x - was.x, y - was.y) : 0) }; this.quiet = 0;
    if (this.food?.held) { this.food.x = x; this.food.y = y; return; }
    const hit = down ? this.rig.hit(this.player.from, this.player.ray(x, y)) : null, where = hit ? this.mind.region(hit.name, hit.at, this) : '';
    if (down && hit) {
      const last = this.trail[0]?.live ? this.trail[0] : null, dir = last ? sub3(hit.at, last.at) : [0, 0, 0], far = len3(dir);
      if (last && far < 0.02) last.at = mix3(last.at, hit.at, 0.5); else { if (last) last.live = false; this.trail.unshift({ at: hit.at, dir: far > 0.004 ? unit3(dir) : [0, 0, 0], w: 0.2, live: true, r: this.mind.hand ?? 0.12 }); this.trail.length = Math.min(this.trail.length, 10); }
      if (where !== this.pet.where) this.pet.long *= 0.6; this.pet.where = where; this.pet.at = hit.at; this.pet.on = 1;
    } else if (down) this.lift();
    return where;
  }
  lift() { if (this.trail[0]) this.trail[0].live = false; this.pet.on = 0; }
  /** The finger leaves. A short touch that hardly moved was a tap. */
  release() {
    const f = this.finger; if (!f) return; this.quiet = 0;
    if (this.food?.held) { this.drop(); this.finger = { ...f, down: false }; return; }
    if (f.down && this.t - f.from < 0.32 && f.moved < 0.02) this.tap(this.pet.on ? this.pet.where : 'air');
    this.lift(); this.finger = { ...f, down: false, t: this.t };
  }
  leave() { this.lift(); if (!this.food?.held) this.finger = null; }
  tap(where) { this.mood.awake = Math.max(this.mood.awake, 0.8); this.mind.tap?.(this, where); }
  /** The child picks up something to give. `kind` is one of the animal's treats. */
  offer(kind, x, y) { this.food = { kind, held: true, x, y, at: null, v: [0, 0, 0], spin: 0, age: 0, ...this.mind.treats[kind] }; this.mood.awake = 1; this.quiet = 0; this.finger = { x, y, down: true, t: this.t, v: 0, from: this.t, moved: 1 }; }
  /** Where food held at this spot on the screen is in the animal's world: beside its mouth. */
  under(f) { const { mouth } = this.rig, p = this.player.under(f.x, f.y, add3(mouth, this.toward(mouth), this.mind.foodNear ?? 0.12)); p[1] = Math.max(f.r, p[1]); return p; }
  drop() { const f = this.food; if (!f) return; f.at ??= this.under(f); f.held = false; f.v = [clamp((this.vel?.[0] ?? 0) * 0.5, -2, 2), clamp((this.vel?.[1] ?? 0) * 0.5, -1, 2.5), 0]; }

  // What the animal does about it.
  tick(dt) { dt = Math.min(dt, 0.05); this.step(dt); this.show(); }
  spring(k, target, speed = 1.6, bounce = 1) { return this.s.go(k, target, this.still ? speed * 0.7 : speed, this.still ? 1 : bounce, this.dt); }
  val(k, or = 0) { return this.s.v[k] ?? or; }

  step(dt) {
    this.dt = dt; this.t += dt; this.quiet += dt; const { mood, pet, mind, t } = this, f = this.finger;
    // Being stroked.
    const moving = f?.down && f.v > 0.05; if (f) f.v *= Math.exp(-dt * 5);
    if (pet.on) { pet.still = moving ? 0 : pet.still + dt; pet.long = Math.min(6, pet.long + dt * (moving ? 1 : 0.35)); mood.joy = Math.min(1, mood.joy + dt * (moving ? 0.22 : 0.05)); mood.trust = Math.min(1, mood.trust + dt * 0.05); this.quiet = 0; } else pet.long = Math.max(0, pet.long - dt * 1.2);
    pet.feel = this.spring('petFeel', pet.on ? 1 : pet.long > 0.8 ? 0.45 : 0, 1.1);
    this.trail.forEach(q => { q.w = q.live ? Math.min(1, q.w + dt * 7) : q.w - dt * 0.75; }); this.trail = this.trail.filter(q => q.w > 0);
    mood.joy += (0.3 - mood.joy) * dt * 0.035; mood.wonder = Math.max(0, mood.wonder - dt * 0.35); this.startle = Math.max(0, this.startle - dt * 1.8);
    if (this.quiet > (mind.dozeAfter ?? 26)) mood.awake = Math.max(0, mood.awake - dt * 0.09); else mood.awake = Math.min(1, mood.awake + dt * (this.quiet < 1 ? 0.9 : 0.03));
    // Gravity on food, and the reach for it.
    const mouth = this.rig?.mouth ?? [-1, 1.2, 0], out = this.toward(mouth); this.moveFood(dt, mouth, out);
    // Where to look: food first, then the finger, then whatever crosses its mind.
    const eye = this.rig?.brow ?? [-0.9, 1.4, 0]; let at;
    if (this.food && this.food.at && !this.food.gone) at = this.food.at; else if (f && (this.quiet < 3.5) && !(pet.on && pet.feel > 0.6)) at = this.player.under(f.x, f.y, add3(eye, out, mind.near ?? 0.75));
    else { this.wander.left -= dt; if (this.wander.left <= 0 || !this.wander.at) { this.wander.left = 1.6 + Math.random() * 3.2; const child = Math.random() < 0.6; this.wander.at = child ? add3(this.player.from, [0, -0.3, 0]) : add3(eye, [-2 - Math.random(), (Math.random() - 0.45) * 1.4, Math.random() * 2.6 - 0.2]); } at = this.wander.at; }
    this.at = at; const d = sub3(at, eye), yaw = Math.atan2(d[2], -d[0]) * DEG, pitch = Math.atan2(d[1], Math.hypot(d[0], d[2])) * DEG, lim = mind.turn ?? { yaw: [-30, 100], pitch: [-38, 42] };
    const g = { yaw: clamp(yaw, lim.yaw[0] - 25, lim.yaw[1] + 20), pitch: clamp(pitch, lim.pitch[0] - 12, lim.pitch[1] + 12) }; if (Math.abs(g.yaw - this.gaze.yaw) > 28 && this.blinkIn > 0.3 && Math.random() < 0.5) this.blinkIn = 0; this.gaze = g;
    // Blinks: often when awake, long and slow when content.
    this.blinkIn -= dt; if (this.blinkIn <= 0) { this.blinking = 0.17 + (pet.feel > 0.5 ? 0.25 : 0); this.blinkLong = this.blinking; this.blinkIn = 1.8 + Math.random() * 4.2; if (Math.random() < 0.16) this.blinkIn = 0.32; }
    this.blinking = Math.max(0, this.blinking - dt); const b = this.blinking ? Math.sin((1 - this.blinking / this.blinkLong) * Math.PI) ** 0.6 : 0;
    const P = { lim, blink: b }; mind.act(this, P, dt);
    // The body takes its stance a little at a time, and lifts its feet as they slide.
    let sum = 0; for (const k in this.stance) { this.stance[k] = clamp(this.spring(`stance ${k}`, k === this.want ? 1 : 0, mind.pace ?? 0.62, 1), 0, 1); sum += this.stance[k]; } for (const k in this.stance) this.stance[k] /= sum || 1;
    const rate = P.breathRate ?? mix(0.22, 0.4, mood.awake); this.breathAt += dt * rate * 6.283; P.breath = (P.breathDeep ?? 1) * (Math.sin(this.breathAt) * 0.8 + 0.2 * Math.sin(this.breathAt * 2 - 0.6)); P.stance = this.stance;
    this.pose = P; this.rig = this.animal.pose(P);
  }
  /** Turns the head toward `yaw`, `pitch`. The eyes get there first and the head follows, as in life. */
  face(P, { speed = 1.25, share = 0.86, pitchBy = 0, yawBy = 0 } = {}) {
    const { yaw, pitch } = this.gaze, L = P.lim, hp = this.mind.level?.(this) ?? -8;
    P.yaw = this.spring('yaw', clamp(yaw * share + yawBy + (1 - share) * 40, ...L.yaw), speed, 0.92); P.pitch = this.spring('pitch', clamp(pitch * share, ...L.pitch) - hp + pitchBy, speed, 0.95);
    P.lookYaw = this.spring('lookYaw', clamp(yaw - P.yaw + yawBy, -30, 30), 6, 1); P.lookPitch = this.spring('lookPitch', clamp(pitch - (P.pitch + hp), -20, 22), 6, 1);
  }
  toward(p) { return unit3(sub3(this.player.from, p)); }

  moveFood(dt, mouth, out) {
    const f = this.food; if (!f) return; f.age += dt; if (f.wait) return; // a scene that sets the table says where the food is, and when it is bitten
    f.spin += dt * (f.held ? 0.8 : f.eaten ? 0 : 3);
    if (f.held) { const p = this.under(f), was = f.at ?? p; f.at = f.at ? mix3(f.at, p, 1 - Math.exp(-dt * 22)) : p; this.vel = sub3(f.at, was).map(v => v / Math.max(dt, 0.004)); }
    else if (!f.eaten) {
      f.v[1] -= 5.2 * dt; f.at = add3(f.at, f.v, dt); const s = this.mind.bowl; if (f.at[1] < f.r) { f.at[1] = f.r; f.v[1] = Math.abs(f.v[1]) > 0.5 ? -f.v[1] * 0.35 : 0; f.v[0] *= 0.6; f.landed = true; }
      if (s) { const k = 1 - Math.exp(-dt * (f.landed ? 3.2 : 1.2)); f.at[0] = mix(f.at[0], s[0], k); f.at[2] = mix(f.at[2], s[1], k); }
    }
  }
  /** Bends the pose so that `point(rig)` gets to `goal`. `joints` are the values it may change: name, least, most, how freely. */
  stretch(P, goal, point, joints, dt, speed = 9) {
    const m = (this.memory.reach ??= {}), at = (over) => point(this.animal.pose({ ...P, ...over })), base = {}; for (const [k] of joints) base[k] = (P[k] ?? 0) + (m[k] ?? 0);
    const now = at(base), err = sub3(goal, now), lim = Math.min(1, 0.35 / (len3(err) || 1)), e = err.map(v => v * lim), J = joints.map(([k, , , free]) => { const h = free * 0.02, q = at({ ...base, [k]: base[k] + h }); return sub3(q, now).map(v => v / h * free); });
    // One damped step toward the goal: J Jᵀ x = e.
    const A = [0, 1, 2].map(i => [0, 1, 2].map(j => J.reduce((s, c) => s + c[i] * c[j], i === j ? 0.0035 : 0))), x = solve(A, e), k = 1 - Math.exp(-dt * speed);
    joints.forEach(([n, lo, hi, free], i) => { m[n] = clamp((m[n] ?? 0) + dot3(J[i], x) * free * k, lo, hi); P[n] = (P[n] ?? 0) + m[n]; }); return len3(err);
  }
  /** Lets go of a reach: whatever was bent comes back by itself. */
  relax(P, dt, speed = 3.2) { const m = this.memory.reach; if (!m) return; for (const k in m) { m[k] *= Math.exp(-dt * speed); P[k] = (P[k] ?? 0) + m[k]; } }

  /** Where the front feet stand in the stance it has now. */
  fx() { let x = 0; for (const k in this.stance) x += this.stance[k] * this.animal.STANCES[k].fx; return x; }
  bits(at, color, n = 6, up = 0.6, size = 0.011) { for (let i = 0; i < n; i++) this.crumbs.push({ at: [...at], v: [(Math.random() - 0.5) * 0.7, Math.random() * up, (Math.random() - 0.3) * 0.7], color, size: size * (0.6 + Math.random() * 0.8), a: 1, life: 1 + Math.random() * 0.5 }); }
  show() {
    const p = this.player; p.touches = this.trail.map(q => ({ ...q, w: clamp(q.w) })); p.pupil = this.spring('pupil', this.pose.pupil ?? 1, 1.4);
    this.crumbs.forEach(c => { c.v[1] -= 4.5 * this.dt; c.at = add3(c.at, c.v, this.dt); if (c.at[1] < 0.01) { c.at[1] = 0.01; c.v = c.v.map((v, i) => (i === 1 ? -v * 0.25 : v * 0.5)); } c.life -= this.dt; c.a = clamp(c.life * 2.5); }); this.crumbs = this.crumbs.filter(c => c.life > 0); p.dots = this.crumbs;
    p.props = this.mind.props?.(this) ?? []; p.draw(this.rig);
  }
}
function solve(A, b) {
  const d = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]), D = d(A);
  return [0, 1, 2].map(i => d(A.map((r, j) => r.map((v, k) => (k === i ? b[j] : v)))) / D);
}
/** Turns a place, a turn and a size into the matrix a prop is drawn with. */
export function put(at, size, { yaw = 0, pitch = 0, roll = 0 } = {}) {
  const c = Math.cos, s = Math.sin, [sx, sy, sz] = Array.isArray(size) ? size : [size, size, size], cy = c(yaw), sy1 = s(yaw), cp = c(pitch), sp = s(pitch), cr = c(roll), sr = s(roll);
  const X = [cy * cr + sy1 * sp * sr, cp * sr, -sy1 * cr + cy * sp * sr], Y = [-cy * sr + sy1 * sp * cr, cp * cr, sy1 * sr + cy * sp * cr], Z = [sy1 * cp, -sp, cy * cp];
  return new Float32Array([...X.map(v => v * sx), 0, ...Y.map(v => v * sy), 0, ...Z.map(v => v * sz), 0, ...at, 1]);
}
/** A shape turned on a lathe, for bowls, fruit and balls. `line` is [radius, height] from the bottom to the top. */
export function lathe(line, n = 28, bump = null) {
  const pos = [], nor = [], tri = [], m = line.length;
  for (let i = 0; i < m; i++) { const a = line[Math.max(0, i - 1)], b = line[Math.min(m - 1, i + 1)], t = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...t) || 1; for (let j = 0; j <= n; j++) { const q = (j / n) * Math.PI * 2, k = bump ? bump(q, i / (m - 1)) : 1; pos.push(line[i][0] * Math.cos(q) * k, line[i][1], line[i][0] * Math.sin(q) * k); nor.push((t[1] / l) * Math.cos(q), -t[0] / l, (t[1] / l) * Math.sin(q)); } }
  for (let i = 0; i < m - 1; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; tri.push(a, b, a + 1, a + 1, b, b + 1); }
  return { pos, nor, tri };
}
