/**
 * The dog in the kitchen, for the canvas `biscuits-for-the-dog`: a dog that waits, watches, eats, asks for more or turns away,
 * a bowl that slides, a tray and six biscuits. The pictures are drawn ahead of time in Lumina's look and cut out by
 * qa/drawings/living/dog-kitchen/pack.py, so this only lays them over each other. The canvas decides everything that counts.
 */
export const file = '/live-scenes/dog-kitchen.bin';
/** The middle of the bowl's opening: by the child, and by the dog (x, y, size). */
const W = 680, H = 440, NEAR = [223, 350], FAR = [223, 306, 0.94];
/** Where the biscuits lie: six on the tray, six places in the bowl, measured from the middle of its opening. */
const TRAY = [[422, 340], [492, 340], [562, 340], [416, 380], [492, 380], [568, 380]];
const IN = [[-28, 1], [28, 1], [-28, 25], [28, 25], [-28, -23], [28, -23]];
/** The dog goes through the halfway picture on its way down to the bowl and back up. */
const LOW = ['half', 'eat', 'eat2'], FADE = 150, STAND = 318;

export async function mount(canvas, bytes) {
  const size = new DataView(bytes).getUint32(0, true), list = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, size))), pic = {};
  await Promise.all(list.map(async ({ name, at, n, type, x, y, w, h }) => { pic[name] = { x, y, w, h, img: await createImageBitmap(new Blob([new Uint8Array(bytes, 4 + size + at, n)], { type })) }; }));
  canvas.width = W * 2; canvas.height = H * 2;
  const g = canvas.getContext('2d'), at = {}; g.imageSmoothingQuality = 'high';
  let items = [], push = 0, pushTo = 0, want = 'wait', pose = 'wait', was = 'wait', fade = 1, hold = 0, blink = 3000, time = 0, dirty = true, on = true, last = 0, raf = 0;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bowl = () => { const t = push * push * (3 - 2 * push); return { x: NEAR[0] + (FAR[0] - NEAR[0]) * t, y: NEAR[1] + (FAR[1] - NEAR[1]) * t, s: 1 + (FAR[2] - 1) * t }; };
  const goal = (i) => { if (i.place === 'held') return [i.x * W, i.y * H, 1.14]; if (i.place === 'tray') return [...TRAY[i.slot], 1]; const b = bowl(), [x, y] = IN[i.slot]; return [b.x + x * b.s, b.y + y * b.s, b.s * 0.85]; };
  /** Draws a picture where it stands, moved by (dx, dy) and scaled about (cx, cy). */
  const lay = (name, dx = 0, dy = 0, s = 1, cx = 0, cy = 0, tall = s) => { const p = pic[name]; g.drawImage(p.img, cx + dx + (p.x - cx) * s, cy + dy + (p.y - cy) * tall, p.w * s, p.h * tall); };
  const shade = (x, y, rx, ry, dark) => { const f = g.createRadialGradient(0, 0, 0, 0, 0, 1); f.addColorStop(0, `rgba(2,6,18,${dark})`); f.addColorStop(0.7, `rgba(2,6,18,${dark * 0.8})`); f.addColorStop(1, 'rgba(2,6,18,0)'); g.save(); g.translate(x, y); g.scale(rx, ry); g.fillStyle = f; g.fillRect(-1, -1, 2, 2); g.restore(); };
  function draw() {
    const b = bowl(), breath = calm ? 1 : 1 + 0.004 * Math.sin(time / 620), chew = LOW.indexOf(pose) > 0 && !calm ? 2.2 * Math.sin(time / 95) : 0;
    const dog = (name) => { lay(name, 0, 0, 1, 223, STAND, breath); };
    const biscuit = (i) => { const p = at[i.id]; if (i.place === 'held') shade(p[0] + 4, p[1] + 20, 34, 10, 0.6); lay('biscuit', p[0] - 100, p[1] - 100, p[2], 100, 100); };
    const seen = items.filter(i => i.place !== 'gone' && at[i.id]), low = seen.filter(i => i.place !== 'held').sort((p, q) => at[p.id][1] - at[q.id][1]);
    g.setTransform(2, 0, 0, 2, 0, 0); lay('room'); shade(215, 296, 190, 34, 0.75); shade(492, 408, 164, 20, 0.7);
    if (fade < 1) { dog(was); g.globalAlpha = fade; } dog(pose); g.globalAlpha = 1;
    lay('tray'); shade(b.x, b.y + 66 * b.s, 118 * b.s, 22, 0.7); lay('bowl', b.x - NEAR[0], b.y - NEAR[1], b.s, ...NEAR); low.forEach(biscuit);
    for (const [name, a] of [[was, fade < 1 ? 1 - fade : 0], [pose, fade]]) if (name.startsWith('eat') && a) { g.globalAlpha = a; lay('head' + name.slice(3), 0, chew); g.globalAlpha = 1; }
    seen.filter(i => i.place === 'held').forEach(biscuit);
  }
  /** Shows the next picture of the dog on its way to what is wanted. */
  function step() {
    const down = LOW.includes(pose), go = want === 'eat' ? (pose === 'half' ? 'eat' : pose === 'eat' ? 'eat2' : pose === 'eat2' ? 'eat' : 'half') : down && pose !== 'half' ? 'half' : blink < 0 && want === 'wait' ? 'blink' : want;
    if (go === pose) return;
    was = pose; pose = go; fade = 0; hold = go === 'half' ? 170 : go.startsWith('eat') ? 420 : go === 'blink' ? 150 : 200;
  }
  function tick(now) {
    raf = 0; if (!on) return; const dt = Math.min(60, now - (last || now)); last = now; time += dt;
    if (push !== pushTo) { push = pushTo > push ? Math.min(pushTo, push + dt / 520) : Math.max(pushTo, push - dt / 520); dirty = true; }
    for (const i of items) {
      if (i.place === 'gone') continue; const to = goal(i), p = at[i.id]; if (!p) { at[i.id] = to; dirty = true; continue; }
      const f = i.place === 'held' || (i.place === 'bowl' && push > 0) ? 1 : 1 - Math.exp(-dt / 65);
      if (Math.abs(to[0] - p[0]) + Math.abs(to[1] - p[1]) + Math.abs(to[2] - p[2]) > 0.05) { at[i.id] = p.map((v, q) => v + (to[q] - v) * f); dirty = true; }
    }
    blink -= dt; if (blink < -120) blink = 2600 + Math.random() * 2600;
    if (fade < 1) { fade = Math.min(1, fade + dt / (pose === 'blink' || was === 'blink' ? 60 : FADE)); dirty = true; }
    hold -= dt; if (hold <= 0 && fade === 1) step();
    if (dirty || !calm) { dirty = false; draw(); }
    raf = requestAnimationFrame(tick);
  }
  const wake = () => { on = true; if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
  draw(); wake();
  return {
    spots: () => ({ tray: TRAY.map(([x, y]) => ({ x: x / W, y: y / H })), inBowl: IN.map(([x, y]) => ({ x: (NEAR[0] + x) / W, y: (NEAR[1] + y) / H })) }),
    set: (list) => { items = list; dirty = true; }, slide: (back) => { pushTo = back ? 0 : 1; }, act: (what) => { if (what !== want) { want = what; hold = 0; } },
    reset: () => { push = pushTo = 0; want = pose = was = 'wait'; fade = 1; items = []; for (const q in at) delete at[q]; dirty = true; wake(); }, pause: () => { on = false; }, stop: () => { on = false; for (const q in pic) pic[q].img.close(); },
  };
}
