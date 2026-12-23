/**
 * Bedtime at the farm, for the canvas `bedtime-farm`: a corner of the living farm at night, the animals still up, and one blanket.
 * The page asks for a corner and who stands where; the child walks round it and tucks one animal in.
 *   const night = await mount(canvas, bytes, { place: 'hay', who: [{ id, kind, at: 'behind', ... }] }); night.onFrame = (marks) => {}; night.walk(1); night.tuck('dog-1');
 */
import { clamp, mix, unzip } from './engine.js';
import { startFarm } from './farm.js';

const COOP = [-9, 12.5, 0.5], PILE = [9.86, 15.05], BALE = [2.4, 15.4];
const coop = (x, z) => [COOP[0] + x * Math.cos(COOP[2]) + z * Math.sin(COOP[2]), COOP[1] - x * Math.sin(COOP[2]) + z * Math.cos(COOP[2])];
/** front: which way the child starts, as an angle about the middle. ends: how far round to each side. spots: x, z, height, facing. walls: what hides an animal: x, z, turn, half sizes, bottom, top. */
const PLACES = {
  barn: { mid: [0, 7.2], look: 1.0, far: 7.6, up: 1.9, front: Math.PI / 2, ends: 0.62, walls: [[-3.2, 7.5, 0, 1.45, 0.1, 0, 5], [3.2, 7.5, 0, 1.45, 0.1, 0, 5]],
    spots: { in: [-0.55, 4.6, 0, 2.5], beside: [2.55, 9.1, null, 0.6], front: [-2.7, 10.4, null, 2.2] } },
  bale: { mid: BALE, look: 0.75, far: 4.7, up: 1.9, front: Math.PI / 2, ends: 1.1, walls: [[...BALE, 0.12, 0.68, 0.6, 0, 1.34]],
    spots: { on: [BALE[0] + 0.05, BALE[1], 1.3, 0.5], beside: [BALE[0] - 1.75, BALE[1] + 0.35, null, 2.4], front: [BALE[0] + 1.6, BALE[1] + 0.9, null, 0.7] } },
  pile: { mid: PILE, look: 0.9, far: 5.1, up: 2.0, front: Math.PI / 2, ends: 9, walls: [[...PILE, 0.12, 1.3, 0.6, 0, 1.34], [PILE[0], PILE[1], 0.12, 0.66, 0.6, 1.1, 2.45]],
    spots: { behind: [PILE[0] + 0.1, PILE[1] - 1.35, null, 0.35], front: [PILE[0] - 0.5, PILE[1] + 1.6, null, 2.5], beside: [PILE[0] - 2.2, PILE[1] + 0.1, null, 1.2] } },
  under: { mid: [COOP[0], COOP[1]], look: 0.4, far: 4.0, up: 1.05, front: Math.PI / 2 - COOP[2], ends: 1.1, walls: [],
    spots: { under: [...coop(0.72, 0.05), null, COOP[2] + 0.35], beside: [...coop(-1.6, 0.55), null, COOP[2] + 2.7] } },
  coop: { mid: [COOP[0], COOP[1]], look: 0.8, far: 5.2, up: 1.6, front: Math.PI / 2 - COOP[2], ends: 9, walls: [[...COOP, 1.14, 0.76, 0.52, 2.4]],
    spots: { beside: [...coop(2.0, 0.5), null, COOP[2] + 2.6], behind: [...coop(-0.1, -1.75), null, COOP[2] + 0.2], front: [...coop(-1.15, 1.95), null, COOP[2] + 2.7] } },
};
/** How big each animal is here (as on the farm), and where its blanket lies along its back. */
const KIND = { pig: [0.72, [-0.62, 0.86]], goat: [0.68, [-0.4, 0.74]], cat: [0.33, [-0.36, 0.62]], dog: [0.56, [-0.34, 0.66]], sheep: [0.56, [-0.45, 0.7]] };

/** Does a wall stand between the eye and a spot? */
function hidden(eye, p, walls) {
  return walls.some(([x, z, turn, a, b, y0, y1]) => {
    const c = Math.cos(turn), q = Math.sin(turn), own = ([X, Y, Z]) => [(X - x) * c - (Z - z) * q, Y, (X - x) * q + (Z - z) * c], e = own(eye), t = own(p), lo = [-a, y0, -b], hi = [a, y1, b]; let n = 0, f = 0.98;
    for (let i = 0; i < 3; i++) { const d = t[i] - e[i]; if (Math.abs(d) < 1e-6) { if (e[i] < lo[i] || e[i] > hi[i]) return false; continue; } const u = (lo[i] - e[i]) / d, v = (hi[i] - e[i]) / d; n = Math.max(n, Math.min(u, v)); f = Math.min(f, Math.max(u, v)); }
    return n < f;
  });
}

export async function mount(canvas, bytes, options = {}) {
  const farm = await startFarm(canvas, await unzip(bytes), { lesson: true }), { s, stage } = farm, gl = stage.gl, info = gl.getExtension('WEBGL_debug_renderer_info'), slowest = /swiftshader|llvmpipe|software|basic render/i.test(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '');
  let calm = 0, place, actors = [], angle = 0, want = 0, running = false, timer = 0, last = 0, times = [];
  if (slowest) { stage.quality = 0.25; farm.sharp = 0.5; }
  const eyeAt = (a) => { const q = place.front - a, wide = canvas.clientWidth / Math.max(1, canvas.clientHeight), far = place.far * (wide < 1.1 ? 1.15 : 1), x = place.mid[0] + far * Math.cos(q), z = place.mid[1] + far * Math.sin(q); return { eye: [x, farm.height(x, z) + place.up, z], to: [place.mid[0], farm.height(...place.mid) + place.look, place.mid[1]], fov: wide > 1.2 ? 0.82 : 1.05 }; };
  const night = {
    onFrame: null, farm,
    /** A new problem: the same farm, another corner. */
    reset(o = {}) {
      place = PLACES[o.place] ?? PLACES.pile; angle = want = Math.max(-place.ends, Math.min(place.ends, (Number(o.start) || 0) * (place.ends > 3 ? Math.PI / 4 : place.ends / 2))); for (const b of actors) { farm.beasts.splice(farm.beasts.indexOf(b), 1); stage.agents.splice(stage.agents.indexOf(b), 1); }
      actors = (o.who ?? []).map(({ id, kind, at }) => { const [x, z, y, yaw] = place.spots[at], [scale, quilt] = KIND[kind]; return Object.assign(farm.add(kind, [x, z, 0], { x, z, y: y ?? farm.height(x, z), yaw, actor: true, perch: true }), { id, scale, cover: quilt, near: 40, warm: 0 }); });
      s.hour = o.hour ?? 20.75; s.flow = 0; s.weather = 'sun'; s.cloud = 0.4; s.look = eyeAt(angle); s.jump = true; for (let i = 0; i < 6; i++) farm.step(0.05); night.play();
    },
    /** Walk round: +1 is one stretch to the right. */
    walk(n) { night.play(); want = clamp(want + n * (place.ends > 3 ? Math.PI / 4 : place.ends / 2), -place.ends, place.ends); if (place.ends > 3) want = clamp(want, angle - Math.PI, angle + Math.PI); },
    /** Which ways there is still room to walk. */
    room: () => [want > -place.ends + 0.01, want < place.ends - 0.01],
    drag(share) { night.play(); want = clamp(want - share * 2.6, -place.ends, place.ends); },
    /** Where the child stands: front, a side or behind. */
    side() { const a = ((want + Math.PI * 7) % (Math.PI * 2)) - Math.PI; return Math.abs(a) < 0.8 ? 'front' : Math.abs(a) > 2.3 ? 'behind' : 'side'; },
    /** Puts the one blanket on this animal, or on none. */
    tuck(id) { for (const b of actors) b.tucked = b.id === id; night.play(); },
    marks: () => actors.map(b => { const m = stage.M[b.mesh], c = [b.x, b.y + 0.62 * b.scale, b.z], p = stage.onScreen(c); return { id: b.id, x: p?.[0] ?? -1, y: p?.[1] ?? -1, size: p ? m.r * b.scale * 1.7 / (p[2] * Math.tan(s.look.fov / 2) * 2) : 0, seen: !!p && p[0] > 0.02 && p[0] < 0.98 && !hidden(s.look.eye, c, place.walls) }; }),
    play() { calm = 0; if (running) return; running = true; last = 0; timer = requestAnimationFrame(tick); }, pause() { running = false; cancelAnimationFrame(timer); clearTimeout(timer); }, stop() { night.pause(); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
  function tick(now) {
    if (!running) return; const raw = last ? (now - last) / 1000 : 0.016; last = now; let dt = Math.min(0.6, raw); angle = Math.abs(want - angle) < 0.002 ? want : angle + (want - angle) * (1 - Math.exp(-dt / 0.35)); s.look = eyeAt(angle);
    for (const b of actors) { b.warm = clamp(b.warm + (b.tucked ? dt : -dt) / 0.7); const [a, c] = b.cover, t = b.warm; b.quilt = t > 0.01 ? [mix(c, a, t), c, 0.055] : null; }
    for (; dt > 0; dt -= 0.05) farm.step(Math.min(0.05, dt)); farm.fit(); farm.draw(); night.onFrame?.(night.marks());
    if (!slowest && raw < 0.4) { times.push(raw); if (times.length >= 40) { const mid = times.sort((a, b) => a - b)[20]; times = []; if (mid > 0.026 && stage.quality > 0.26) { stage.quality -= 0.25; farm.sharp = Math.max(0.6, farm.sharp - 0.13); } } } // a slow tablet gets a softer picture
    if (slowest && angle === want && actors.every(b => b.warm === (b.tucked ? 1 : 0)) && ++calm > 2) { running = false; return; } // with no graphics card the picture rests until the child does something
    if (slowest) timer = setTimeout(() => { timer = requestAnimationFrame(tick); }, clamp(raw * 1000, 120, 600)); else timer = requestAnimationFrame(tick);
  }
  night.reset(options); return night;
}
