/**
 * Puts a living animal on a canvas and lets a child touch it:
 *
 *   const pet = await live(canvas, 'dog', { onDoing: (words) => ... });
 *   pet.offer('biscuit', event)   the child picks up a treat (event is the pointerdown); it follows the finger and drops where it is let go
 *   pet.give('biscuit')           gives it without dragging, for a key or a switch
 *   pet.free()                    when the canvas goes away
 *
 * The picture gets simpler by itself when the device cannot keep up, stops when it is off the screen, and moves calmly when the device asks
 * for less motion.
 */
import { Alive } from './alive.js';
import { Player } from './player.js';
import { sounds } from './sounds.js';

export const ANIMALS = ['dog', 'cat', 'elephant'];
/** `base` is the folder with these files; `animal` and `file` hand them in when there is no network. */
export async function live(canvas, id, { base = new URL('./', import.meta.url), animal, file, onDoing = () => {}, onLoad = () => {}, sound = true, view } = {}) {
  if (!animal && !ANIMALS.includes(id)) throw new Error(`There is no living ${id}.`);
  const A = animal ?? await import(new URL(`${id}.js`, base).href); file ??= await get(new URL(`${id}.bin`, base), onLoad);
  const player = new Player(canvas, A, file, { ...A.look.view, ...view }), noise = sounds(), calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)'), pet = new Alive(player, A, { still: calm?.matches, sound: noise.play }); noise.mute(!sound);
  let raf = 0, last = 0, seen = true, dead = false, resting = false, said = '', slow = 0, count = 0, drag = null; const full = player.scale;
  const spot = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  const on = (t, k, f, o) => { t.addEventListener(k, f, o); undo.push(() => t.removeEventListener(k, f, o)); }, undo = [];
  on(canvas, 'pointerdown', (e) => { if (drag !== null) return; noise.wake(); try { canvas.setPointerCapture(e.pointerId); } catch { /* a pointer that is already gone */ } pet.touch(...spot(e), true, true); });
  on(canvas, 'pointermove', (e) => { if (drag !== null) return; pet.touch(...spot(e), e.buttons > 0 || e.pointerType === 'touch', false); });
  const up = (e) => { if (drag !== null) return; pet.release(); if (e.pointerType === 'touch') setTimeout(() => { if (!pet.finger?.down) pet.finger && (pet.quiet = Math.max(pet.quiet, 1.5)); }, 0); }; on(canvas, 'pointerup', up); on(canvas, 'pointercancel', () => drag === null && pet.leave()); on(canvas, 'pointerleave', () => { if (drag === null && !pet.finger?.down) pet.leave(); });
  on(window, 'pointermove', (e) => { if (e.pointerId === drag) pet.touch(...spot(e), true, false); }); for (const k of ['pointerup', 'pointercancel']) on(window, k, (e) => { if (e.pointerId === drag) { drag = null; pet.release(); } });
  const size = new ResizeObserver(() => player.resize()); size.observe(canvas); const view_ = new IntersectionObserver(([e]) => { seen = e.isIntersecting; start(); }); view_.observe(canvas); on(document, 'visibilitychange', () => start()); on(canvas, 'webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; dead = true; onDoing('lost'); });
  /** Gives up fine fur first, then sharpness, until the movement is smooth. */
  let crawl = 0;
  const ease = (gap) => { crawl = gap > 90 && gap < 2500 ? crawl + 1 : 0; if (crawl === 4) { player.shells = Math.min(player.shells, 6); player.scale = Math.min(player.scale, 0.6); player.resize(); } if (gap > 200) return; count++; if (gap > 23) slow++; if (count >= 45) { if (slow > 22) { if (player.shells > 9) player.shells -= 3; else if (player.scale > Math.max(0.75, full * 0.5)) { player.scale *= 0.85; player.resize(); } } count = slow = 0; } };
  const frame = (now) => { raf = 0; if (dead || !seen || document.hidden) { last = 0; return; } const gap = last ? now - last : 16; if (last) ease(gap); last = now; for (let left = Math.min(gap / 1000, 0.6) - 0.05; left > 0; left -= 0.05) pet.step(Math.min(left, 0.05)); pet.tick(Math.min(gap / 1000, 0.05)); if (pet.doing !== said) onDoing(said = pet.doing); // Very slow (no graphics card): leave the page as much time as the drawing takes, so touch still works.
    if (crawl > 4) { rest = setTimeout(() => { rest = 0; start(); }, Math.min(gap * 0.6, 250)); slowFrom = now; } else raf = requestAnimationFrame(frame); };
  let rest = 0, slowFrom = 0; const start = () => { if (!raf && !rest && !dead && !resting && seen && !document.hidden) { last = slowFrom; slowFrom = 0; raf = requestAnimationFrame(frame); } }; start();
  return {
    pet, player, treats: Object.keys(A.mind.treats),
    offer(kind, e) { noise.wake(); drag = e.pointerId; pet.offer(kind, ...spot(e)); },
    give(kind) { noise.wake(); const m = player.project(pet.rig.mouth); pet.offer(kind, m[0] - 0.14, m[1] - 0.05); pet.release(); },
    mute: (v) => noise.mute(v), wake: noise.wake,
    /** Stops and starts the drawing, for a canvas that leaves the page and comes back. */
    pause() { cancelAnimationFrame(raf); clearTimeout(rest); raf = rest = 0; resting = true; }, resume() { resting = false; player.resize(); start(); },
    free() { dead = true; cancelAnimationFrame(raf); clearTimeout(rest); size.disconnect(); view_.disconnect(); undo.forEach(f => f()); noise.free(); player.free(); },
  };
}
async function get(url, onLoad) {
  const r = await fetch(url); if (!r.ok) throw new Error(`${url} answered ${r.status}`); if (!r.body) return r.arrayBuffer();
  const parts = [], reader = r.body.getReader(); let n = 0; for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); n += value.length; onLoad(n); } const all = new Uint8Array(n); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; } return all.buffer;
}
