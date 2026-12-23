/**
 * The dog in the kitchen, for the canvas `biscuits-for-the-dog`: a room, a dog that waits, watches, eats, asks for more or turns
 * away, a bowl that slides and six biscuits. All of it is drawn ahead of time, so this only
 * lays pictures over each other. The canvas decides everything that counts; this shows it.
 */
export const file = '/live-scenes/dog-kitchen.bin';
const W = 680, H = 440, NEAR = [223.5, 361.2], FAR = [225.6, 314.9, 0.919];
/** Where the biscuits lie: six on the tray, six places in the bowl, measured from the bowl's middle. */
const TRAY = [[415.5, 345.3], [483.2, 345.3], [550.9, 345.3], [420.7, 383.6], [493, 383.6], [565.4, 383.6]];
const IN = [[0, -8], [-33, 11], [34, -26], [32, 11], [-33, -26], [62, -8]];
const CLIP = { wait: 6, watch: 3, more: 4, full: 4, happy: 8, down: 4, chew: 4 }, LOOP = { wait: 7, happy: 11, chew: 9 };

export async function mount(canvas, bytes) {
  const size = new DataView(bytes).getUint32(0, true), list = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, size))), pic = {};
  await Promise.all(list.map(async ({ name, at, n, type, x, y, w, h }) => { pic[name] = { x, y, w, h, img: await createImageBitmap(new Blob([new Uint8Array(bytes, 4 + size + at, n)], { type })) }; }));
  canvas.width = W * 2; canvas.height = H * 2;
  const g = canvas.getContext('2d'), at = {}; g.imageSmoothingQuality = 'high';
  let items = [], push = 0, pushTo = 0, want = 'wait', clip = 'wait', k = 0, next = 0, blink = 3000, dirty = true, on = true, last = 0, raf = 0;
  const bowl = () => { const t = push * push * (3 - 2 * push); return { x: NEAR[0] + (FAR[0] - NEAR[0]) * t, y: NEAR[1] + (FAR[1] - NEAR[1]) * t, s: 1 + (FAR[2] - 1) * t }; };
  const goal = (i) => { if (i.place === 'held') return [i.x * W, i.y * H, 1.14]; if (i.place === 'tray') return [...TRAY[i.slot], 1]; const b = bowl(), [x, y] = IN[i.slot]; return [b.x + x * b.s, b.y + y * b.s, b.s]; };
  /** Draws a picture where it was rendered, moved by (dx, dy) and scaled about (cx, cy). */
  const lay = (name, dx = 0, dy = 0, s = 1, cx = 0, cy = 0) => { const p = pic[name]; g.drawImage(p.img, cx + dx + (p.x - cx) * s, cy + dy + (p.y - cy) * s, p.w * s, p.h * s); };
  function draw() {
    g.setTransform(2, 0, 0, 2, 0, 0); lay('room');
    const eating = clip === 'down' || clip === 'chew', dog = () => lay(blink < 0 && clip === 'wait' ? (blink > -90 || blink < -180 ? 'blink0' : 'blink1') : clip + k), b = bowl();
    const biscuit = (i) => {
      const p = at[i.id], [x, y] = TRAY[i.id], held = i.place === 'held';
      if (held) { g.globalAlpha = 0.22; g.fillStyle = '#3a2413'; g.beginPath(); g.ellipse(p[0] + 7, p[1] + 20, 27, 7, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
      lay((held ? 'clean' : 'biscuit') + i.id, p[0] - x, p[1] - y, p[2], x, y);
    };
    const seen = items.filter(i => i.place !== 'gone' && at[i.id]), low = seen.filter(i => i.place !== 'held').sort((p, q) => at[p.id][1] - at[q.id][1]);
    if (!eating) dog();
    lay('bowl', b.x - NEAR[0], b.y - NEAR[1], b.s, ...NEAR); low.forEach(biscuit); if (eating) dog(); seen.filter(i => i.place === 'held').forEach(biscuit);
  }
  /** Steps the dog's picture: it finishes what it is doing before it starts what is wanted, so it never jumps. */
  function step() {
    const loops = LOOP[clip], end = CLIP[clip] - 1;
    if (clip === want || (want === 'eat' && (clip === 'down' || clip === 'chew'))) {
      if (want === 'eat' && clip === 'down') { if (k < end) k++; else { clip = 'chew'; k = 0; } } else if (loops) k = (k + 1) % (end + 1); else if (k < end) k++; else return;
    } else if (clip === 'wait' || clip === 'happy') { clip = want === 'eat' ? 'down' : want; k = 0; } else if (clip === 'chew') { clip = 'down'; k = CLIP.down - 1; } else if (k > 0) k--; else { clip = 'wait'; k = 0; }
    dirty = true;
  }
  function tick(now) {
    raf = 0; if (!on) return; const dt = Math.min(60, now - (last || now)); last = now;
    if (push !== pushTo) { push = pushTo > push ? Math.min(pushTo, push + dt / 520) : Math.max(pushTo, push - dt / 520); dirty = true; }
    for (const i of items) {
      if (i.place === 'gone') continue; const to = goal(i), p = at[i.id]; if (!p) { at[i.id] = to; dirty = true; continue; }
      const f = i.place === 'held' || (i.place === 'bowl' && push > 0) ? 1 : 1 - Math.exp(-dt / 65);
      if (Math.abs(to[0] - p[0]) + Math.abs(to[1] - p[1]) + Math.abs(to[2] - p[2]) > 0.05) { at[i.id] = p.map((v, q) => v + (to[q] - v) * f); dirty = true; }
    }
    const was = blink; blink -= dt; if (blink < -270) blink = 2600 + Math.random() * 2600; if (blink < 0 || was < 0) dirty = true;
    next -= dt; if (next <= 0) { step(); next = 1000 / (LOOP[clip] ?? 14); }
    if (dirty) { dirty = false; draw(); }
    raf = requestAnimationFrame(tick);
  }
  const wake = () => { on = true; if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
  draw(); wake();
  return {
    spots: () => ({ tray: TRAY.map(([x, y]) => ({ x: x / W, y: y / H })), inBowl: IN.map(([x, y]) => ({ x: (NEAR[0] + x) / W, y: (NEAR[1] + y) / H })) }),
    set: (list) => { items = list; dirty = true; }, slide: (back) => { pushTo = back ? 0 : 1; }, act: (what) => { if (what !== want) { want = what; next = 0; } },
    reset: () => { push = pushTo = 0; want = clip = 'wait'; k = 0; items = []; for (const q in at) delete at[q]; dirty = true; wake(); }, pause: () => { on = false; }, stop: () => { on = false; for (const q in pic) pic[q].img.close(); },
  };
}
