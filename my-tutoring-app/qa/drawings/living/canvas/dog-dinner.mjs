/**
 * The dog's dinner, for the canvas `biscuits-for-the-dog`: the living dog waits by a bowl, with biscuits on a mat and a brass bell beside it.
 * The canvas decides everything that counts (which biscuit is where, when the bell rings, when one is eaten); this shows it.
 */
import { add3, mix3 } from '../../../../public/live-animals/rig.js';
import { lathe, put } from '../../../../public/live-animals/alive.js';
import * as dog from '../../../../public/live-animals/dog.js';
import { live } from '../../../../public/live-animals/live.js';

export const file = '/live-animals/dog.bin';
const BOWL = [-1.24, 0, 0.42], BELL = [0.42, 0, 1.3], MAT = [-0.5, 0, 1.42], TURN = 0.45;
const IN_BOWL = [[-0.2, -0.13], [0.17, -0.17], [-0.17, 0.17], [0.2, 0.13], [0, 0], [0.02, 0.02]];
const spot = { mat: (k) => { const u = ((k % 3) - 1) * 0.42, v = k < 3 ? -0.17 : 0.17; return [MAT[0] + u * Math.cos(TURN) - v * Math.sin(TURN), 0.02, MAT[2] + u * Math.sin(TURN) + v * Math.cos(TURN)]; }, bowl: (k) => [BOWL[0] + IN_BOWL[k][0], k > 3 ? 0.1 + (k - 4) * 0.055 : 0.05, BOWL[2] + IN_BOWL[k][1]] };
const dish = () => lathe([[0, 0], [0.8, 0], [1, 0.16], [1.03, 0.19], [1.0, 0.2], [0.82, 0.09], [0, 0.09]], 56);
/** A biscuit shaped like a bone: a bar with two round knobs at each end. */
const reach = (q) => { const c = Math.abs(Math.cos(q)), d = Math.abs(Math.sin(q)), bar = Math.min(0.8 / Math.max(c, 1e-3), 0.27 / Math.max(d, 1e-3)), x = 0.74, y = 0.27, R = 0.27, b = c * x + d * y, k = b * b - x * x - y * y + R * R; return Math.max(bar, k > 0 ? b + Math.sqrt(k) : 0); };
const bone = () => {
  const line = [[0, 0], [0.92, 0], [1, 0.25], [1, 0.62], [0.95, 0.86], [0.84, 1], [0, 1.02]], up = [-1, -0.8, 0, 0.12, 0.6, 1, 1], n = 96, m = lathe(line, n, reach);
  // Facing: across the outline at the side, straight up on top.
  for (let i = 0; i < line.length; i++) for (let j = 0; j <= n; j++) { const q = (j / n) * Math.PI * 2, r0 = reach(q), d = (reach(q + 0.01) - reach(q - 0.01)) / 0.02, x = r0 * Math.cos(q) + d * Math.sin(q), z = r0 * Math.sin(q) - d * Math.cos(q), l = Math.hypot(x, z) || 1, f = Math.sqrt(1 - up[i] ** 2); m.nor.splice((i * (n + 1) + j) * 3, 3, (x / l) * f, up[i], (z / l) * f); }
  return m;
};
const dome = () => lathe([[1.12, 0], [1.12, 0.1], [1, 0.14], [0.97, 0.4], [0.82, 0.68], [0.52, 0.88], [0.14, 0.95], [0, 0.95]], 36), knob = () => lathe([[0.1, 0], [0.1, 0.12], [0.2, 0.17], [0.23, 0.26], [0.16, 0.36], [0, 0.39]], 20);
const mat = () => { const w = 0.66, d = 0.37, h = 0.012, p = [[-w, h, -d], [w, h, -d], [w, h, d], [-w, h, d]], q = [[-w, 0, d], [w, 0, d], [w, h, d], [-w, h, d]]; return { pos: [...p.flat(), ...q.flat()], nor: [...p.flatMap(() => [0, 1, 0]), ...q.flatMap(() => [0, 0, 1])], tri: [0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7] }; };

export async function mount(canvas, bytes) {
  const s = { items: [], biting: false, look: 0, press: 0, at: {} };
  const animal = { ...dog, shapes: { ...dog.shapes, dish, bone, dome, knob, mat }, mind: { ...dog.mind, props: () => [
    { shape: 'mat', m: put(MAT, 1, { yaw: -TURN }), color: [0.62, 0.2, 0.2], gloss: 0.05 }, { shape: 'dish', m: put(BOWL, 0.47), color: [0.16, 0.42, 0.72], gloss: 0.62 },
    { shape: 'dome', m: put(BELL, 0.17), color: [0.72, 0.47, 0.13], gloss: 0.74 }, { shape: 'knob', m: put(add3(BELL, [0, 0.161 - 0.024 * s.press, 0]), 0.17), color: [0.8, 0.56, 0.2], gloss: 0.72 },
    ...s.items.filter(i => i.place !== 'gone' && s.at[i.id]).map(i => ({ shape: 'bone', m: put(s.at[i.id], [0.165, 0.045, 0.165], { yaw: 0.35 + ((i.id * 7) % 5) * 0.22 - (i.place === 'bowl' ? 0.5 : 0), pitch: i.place === 'held' ? 0.9 : 0 }), color: [0.72, 0.45, 0.2], gloss: 0.16 }))] } };
  const a = await live(canvas, 'dog', { animal, file: bytes, base: '', view: { from: [-4.6, 4.2, 9.0], to: [-0.42, 0.46, 0.42], fov: 14.6 } }), { pet, player } = a, step = pet.step.bind(pet);
  const goal = (i) => i.place === 'held' ? player.under(i.x, i.y, [-1.1, 0.35, 0.8]).map((v, k) => (k === 1 ? Math.max(0.09, v) : v)) : spot[i.place]?.(i.slot);
  pet.step = (dt) => {
    s.look = Math.max(0, s.look - dt); s.press = Math.max(0, s.press - dt * 4);
    for (const i of s.items) { const to = goal(i); if (to) s.at[i.id] = s.at[i.id] ? mix3(s.at[i.id], to, 1 - Math.exp(-dt * (i.place === 'held' ? 26 : 11))) : to; }
    const held = s.items.find(i => i.place === 'held'), full = s.items.filter(i => i.place === 'bowl').sort((p, q) => q.slot - p.slot), food = (at, more) => ({ wait: true, landed: true, eaten: false, r: 0.05, v: [0, 0, 0], age: 0, at, ...more });
    if (s.biting) pet.food = full.length ? food(add3(s.at[full[0].id], [0, 0.03, 0])) : pet.chew > 0 ? pet.food : null; else pet.food = held ? food(s.at[held.id], { held: true }) : s.look > 0 ? food(add3(BOWL, [0, 0.1, 0]), { held: true }) : null;
    if (s.biting || held) pet.quiet = 0; if (!s.biting && pet.want === 'stand' && pet.quiet > 1.5 && !(pet.memory.bow > 0)) pet.want = 'sit';
    step(dt);
  };
  const place = (p) => { const [x, y] = player.project(p); return { x, y }; };
  const reset = () => { Object.assign(s, { items: [], biting: false, look: 0, at: {} }); pet.chew = 0; pet.food = null; pet.want = 'sit'; pet.mood.joy = 0.4; pet.mood.awake = 1; pet.quiet = 0; pet.finger = null; a.resume(); };
  reset();
  return {
    reset, pause: a.pause, stop: a.free, wake: a.wake,
    /** Every biscuit: { id, place: 'mat' | 'bowl' | 'held' | 'gone', slot, x, y } with x and y from 0 to 1 over the picture. */
    set(items) { if (items.filter(i => i.place === 'bowl').length > s.items.filter(i => i.place === 'bowl').length) s.look = 1.3; s.items = items; },
    /** The bell: the dog gets up and puts its nose in the bowl, or looks up when the bowl is empty. */
    ring(eats) { s.press = 1; if (eats) s.biting = true; else pet.tap('air'); },
    bite() { pet.chew = 0.9; pet.bits(pet.rig.mouth, [0.72, 0.48, 0.24], 5, 0.25); pet.sound('crunch'); },
    done() { s.biting = false; pet.mood.joy = 1; pet.memory.lick = 1.3; },
    /** Where things are in the picture, 0 to 1. */
    spots: () => ({ bowl: place(add3(BOWL, [0, 0.08, 0])), bell: place(add3(BELL, [0, 0.1, 0])), mat: Array.from({ length: 6 }, (_, k) => place(spot.mat(k))), inBowl: Array.from({ length: 6 }, (_, k) => place(spot.bowl(k))) }),
  };
}
